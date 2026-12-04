import { IncidenciasService } from './services/incidenciasService.js';
import { esCancelacion, describirError } from './services/api.js';
import { getToken, clearToken, getUsuario } from './services/session.js';
import { incidenciasACsv, incidenciasAJson } from './services/exportService.js';
import {
  pintarIncidencias, pintarLoading, pintarError, pintarVacio,
  reemplazarTarjeta, pintarMetricas, mostrarAviso
} from './ui/renderIncidencias.js';
import { descargarArchivo } from './ui/descargas.js';

// Sin sesión no se entra: pantalla de login simulada
if (!getToken()) {
  window.location.replace('login.html');
} else {
  iniciar();
}

function iniciar() {
  const grid = document.querySelector('#grid');
  const form = document.querySelector('#formIncidencia');
  const btnCrear = document.querySelector('#btnCrear');
  const inputBuscar = document.querySelector('#inputBuscar');
  const filtroEstado = document.querySelector('#filtroEstado');
  const filtroCategoria = document.querySelector('#filtroCategoria');
  const formatoExport = document.querySelector('#formatoExport');
  const btnExportar = document.querySelector('#btnExportar');
  const panelMetricas = document.querySelector('#metricas');
  const btnLogout = document.querySelector('#btnLogout');
  const usuario = document.querySelector('#usuario');

  usuario.textContent = getUsuario() ?? '';

  // ---------- Estado de la aplicación ----------
  const filtros = { estado: '', categoria: '', texto: '' };
  let incidencias = [];        // lo que se está mostrando ahora mismo
  let controlador = null;      // AbortController de la última búsqueda en vuelo
  const pendientes = new Set(); // ids con un PATCH en curso

  const hayFiltros = () => Boolean(filtros.estado || filtros.categoria || filtros.texto);

  // Debounce (350 ms)
  function debounce(fn, espera = 350) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), espera);
    };
  }

  // ---------- Los 4 estados de la vista ----------
  function pintarListado() {
    if (incidencias.length === 0) pintarVacio(grid, hayFiltros());       // Empty
    else pintarIncidencias(grid, incidencias);                           // Success
    btnExportar.disabled = incidencias.length === 0;
  }

  async function cargarListado() {
    controlador?.abort();                       // cancela la petición anterior si seguía en vuelo
    const miControlador = new AbortController();
    controlador = miControlador;

    pintarLoading(grid);                        // Loading
    btnExportar.disabled = true;

    try {
      const datos = await IncidenciasService.listar({ ...filtros }, miControlador.signal);
      if (controlador !== miControlador) return; // ya hay una búsqueda más reciente
      incidencias = datos;
      pintarListado();
    } catch (err) {
      if (esCancelacion(err) || controlador !== miControlador) return;
      incidencias = [];
      pintarError(grid, describirError(err));    // Error (con botón Reintentar)
    }
  }

  async function cargarMetricas() {
    const metricas = await IncidenciasService.obtenerMetricas(); // nunca rechaza (allSettled)
    pintarMetricas(panelMetricas, metricas);
  }

  const recargarTodo = () => Promise.all([cargarListado(), cargarMetricas()]);

  // ---------- Optimistic UI + rollback ----------
  async function aplicarCambio(id, cambios, textoError) {
    if (pendientes.has(id)) return;
    const idx = incidencias.findIndex((i) => String(i.id) === id);
    if (idx === -1) return;

    const previo = incidencias[idx];                 // copia para el rollback
    const optimista = { ...previo, ...cambios };

    pendientes.add(id);
    incidencias[idx] = optimista;
    reemplazarTarjeta(grid, optimista);              // 1) el DOM cambia al instante

    try {
      const confirmada = await IncidenciasService.actualizar(id, cambios); // 2) PATCH
      const actual = incidencias.findIndex((i) => String(i.id) === id);
      if (actual !== -1) incidencias[actual] = { ...optimista, ...confirmada };
      if ('estado' in cambios) cargarMetricas();
    } catch (err) {
      const actual = incidencias.findIndex((i) => String(i.id) === id);
      if (actual !== -1) {
        incidencias[actual] = previo;                // 3) rollback al estado anterior
        reemplazarTarjeta(grid, previo);
      }
      if (!esCancelacion(err)) mostrarAviso(`${textoError} Se ha revertido el cambio. (${describirError(err)})`);
    } finally {
      pendientes.delete(id);
    }
  }

  // ---------- Eventos ----------
  // 1. Alta de incidencia
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    btnCrear.disabled = true;
    btnCrear.textContent = 'Guardando...';
    try {
      await IncidenciasService.crear(new FormData(form));
      form.reset();
      mostrarAviso('Incidencia registrada.', 'ok');
      await recargarTodo();
    } catch (err) {
      mostrarAviso(`No se pudo registrar la incidencia. ${describirError(err)}`);
    } finally {
      btnCrear.disabled = false;
      btnCrear.textContent = 'Registrar';
    }
  });

  // 2. Buscador en tiempo real: debounce 350 ms + cancelación con AbortController
  const buscarConRetraso = debounce((texto) => {
    filtros.texto = texto.trim();
    cargarListado();
  }, 350);
  inputBuscar.addEventListener('input', (e) => buscarConRetraso(e.target.value));

  // 3. Filtros combinados (estado + categoría), se aplican al momento
  filtroEstado.addEventListener('change', () => {
    filtros.estado = filtroEstado.value;
    cargarListado();
  });
  filtroCategoria.addEventListener('change', () => {
    filtros.categoria = filtroCategoria.value;
    cargarListado();
  });

  // 4. Delegación de eventos en el grid (un único listener para todas las tarjetas)
  grid.addEventListener('click', async (e) => {
    const boton = e.target.closest('button[data-accion]');
    if (!boton) return;
    const { accion, id } = boton.dataset;

    if (accion === 'reintentar') {
      await recargarTodo();
    } else if (accion === 'cerrar') {
      await aplicarCambio(id, { estado: 'cerrada' }, 'No se pudo cerrar la incidencia.');
    } else if (accion === 'destacar') {
      const inc = incidencias.find((i) => String(i.id) === id);
      if (inc) await aplicarCambio(id, { destacada: !inc.destacada }, 'No se pudo cambiar el destacado.');
    } else if (accion === 'borrar') {
      try {
        await IncidenciasService.eliminar(id);
        incidencias = incidencias.filter((i) => String(i.id) !== id);
        pintarListado();
        cargarMetricas();
      } catch (err) {
        mostrarAviso(`No se pudo eliminar la incidencia. ${describirError(err)}`);
      }
    }
  });

  grid.addEventListener('change', async (e) => {
    const select = e.target.closest('select[data-accion="prioridad"]');
    if (!select) return;
    await aplicarCambio(select.dataset.id, { prioridad: select.value }, 'No se pudo cambiar la prioridad.');
  });

  // 5. Exportar informe (Blob + URL.createObjectURL + URL.revokeObjectURL)
  btnExportar.addEventListener('click', () => {
    if (incidencias.length === 0) {
      mostrarAviso('No hay incidencias que exportar.');
      return;
    }
    const fecha = new Date().toISOString().slice(0, 10);
    if (formatoExport.value === 'json') {
      descargarArchivo(`informe-incidencias-${fecha}.json`, incidenciasAJson(incidencias), 'application/json');
    } else {
      descargarArchivo(`informe-incidencias-${fecha}.csv`, incidenciasACsv(incidencias), 'text/csv;charset=utf-8');
    }
  });

  // 6. Cerrar sesión
  btnLogout.addEventListener('click', () => {
    clearToken();
    window.location.replace('login.html');
  });

  // ---------- Arranque ----------
  recargarTodo().catch((err) => console.error('Error inesperado en el arranque:', err));
}
