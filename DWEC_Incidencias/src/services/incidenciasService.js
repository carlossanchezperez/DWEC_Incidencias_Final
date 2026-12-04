// Capa de red de incidencias (solo Axios, cero DOM).
import { api } from './api.js';

const RECURSO = '/incidencias';

// json-server 0.17 busca con ?q=  ·  json-server 1.x ya no tiene ?q=
// Se detecta una vez qué versión hay para que la búsqueda funcione en ambas.
let modoBusqueda = null;

async function detectarModoBusqueda() {
  if (modoBusqueda) return modoBusqueda;
  // En la v1 "id:ne" es un operador válido (devuelve todo); en la v0 es un campo inexistente (devuelve []).
  const { data } = await api.get(RECURSO, { params: { 'id:ne': '__ninguno__' } });
  if (data.length === 0) return 'v0'; // BD vacía: no se guarda, se reintenta en la siguiente búsqueda
  modoBusqueda = 'v1';
  return modoBusqueda;
}

const normalizar = (txt) =>
  String(txt ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const IncidenciasService = {
  // GET con filtros combinados (estado + categoría) y búsqueda de texto, cancelable
  async listar({ estado = '', categoria = '', texto = '' } = {}, signal) {
    const params = {};
    if (estado) params.estado = estado;
    if (categoria) params.categoria = categoria;

    let buscarEnCliente = false;
    if (texto) {
      const modo = await detectarModoBusqueda();
      if (modo === 'v0') params.q = texto;
      else buscarEnCliente = true;
    }

    const { data } = await api.get(RECURSO, { params, signal });
    if (!buscarEnCliente) return data;

    const aguja = normalizar(texto);
    return data.filter((inc) => normalizar(`${inc.titulo} ${inc.categoria}`).includes(aguja));
  },

  // POST (los adjuntos se simulan guardando solo el nombre del archivo)
  async crear(formData) {
    const datos = {
      titulo: formData.get('titulo'),
      categoria: formData.get('categoria'),
      estado: 'abierta',
      prioridad: 'Media',
      destacada: false,
      adjunto: formData.get('archivo')?.name || null
    };
    const { data } = await api.post(RECURSO, datos);
    return data;
  },

  // PATCH: actualización parcial (estado, prioridad, destacada…)
  async actualizar(id, cambios) {
    const { data } = await api.patch(`${RECURSO}/${encodeURIComponent(id)}`, cambios);
    return data;
  },

  async eliminar(id) {
    await api.delete(`${RECURSO}/${encodeURIComponent(id)}`);
    return true;
  },

  // Métricas en paralelo. allSettled: si un endpoint falla, el resto sigue funcionando.
  // Nunca rechaza: devuelve null en la métrica que haya fallado.
  async obtenerMetricas() {
    const [total, abiertas, cerradas, avisos] = await Promise.allSettled([
      api.get(RECURSO),
      api.get(RECURSO, { params: { estado: 'abierta' } }),
      api.get(RECURSO, { params: { estado: 'cerrada' } }),
      api.get('/avisos') // segundo endpoint opcional
    ]);
    const cuenta = (r) => (r.status === 'fulfilled' ? r.value.data.length : null);
    return {
      total: cuenta(total),
      abiertas: cuenta(abiertas),
      cerradas: cuenta(cerradas),
      avisos: cuenta(avisos)
    };
  }
};
