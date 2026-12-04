// Capa de vista: solo HTML/DOM, cero red.
const PRIORIDADES = ['Baja', 'Media', 'Alta'];

const escapar = (valor) =>
  String(valor ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

// ---------- Estado LOADING (skeletons) ----------
export function pintarLoading(contenedor) {
  contenedor.innerHTML = Array.from({ length: 6 }, () => `
    <div class="card skeleton" aria-hidden="true">
      <div class="sk-linea corta"></div>
      <div class="sk-linea"></div>
      <div class="sk-linea media"></div>
      <div class="sk-linea corta"></div>
    </div>`).join('');
}

// ---------- Estado ERROR (con reintento) ----------
export function pintarError(contenedor, mensaje) {
  contenedor.innerHTML = `
    <div class="estado-msg error" role="alert">
      ❌ ${escapar(mensaje)}<br><br>
      <button data-accion="reintentar">🔄 Reintentar</button>
    </div>`;
}

// ---------- Estado EMPTY ----------
export function pintarVacio(contenedor, hayFiltros) {
  contenedor.innerHTML = `
    <div class="estado-msg">
      ${hayFiltros
        ? '🔎 Ninguna incidencia coincide con los filtros o la búsqueda.'
        : '📭 Sin incidencias registradas.'}
    </div>`;
}

// ---------- Estado SUCCESS ----------
function htmlTarjeta(inc) {
  const prioridad = PRIORIDADES.includes(inc.prioridad) ? inc.prioridad : 'Media';
  const cerrada = inc.estado === 'cerrada';
  const id = escapar(inc.id);
  return `
    <article class="card ${cerrada ? 'cerrada' : ''} ${inc.destacada ? 'destacada' : ''}" data-id="${id}">
      <div class="card-cabecera">
        <span class="badge">${escapar(inc.categoria)}</span>
        <button class="btn-estrella" data-accion="destacar" data-id="${id}"
                aria-pressed="${inc.destacada ? 'true' : 'false'}"
                title="${inc.destacada ? 'Quitar destacado' : 'Destacar'}">${inc.destacada ? '★' : '☆'}</button>
      </div>
      <h4>${escapar(inc.titulo)}</h4>
      <p><small>Estado: <strong>${escapar(String(inc.estado).toUpperCase())}</strong></small></p>
      <label class="prioridad prioridad-${prioridad.toLowerCase()}">
        <small>Prioridad</small>
        <select data-accion="prioridad" data-id="${id}">
          ${PRIORIDADES.map((p) => `<option value="${p}" ${p === prioridad ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </label>
      ${inc.adjunto ? `<p><small>📎 Adjunto: ${escapar(inc.adjunto)}</small></p>` : ''}
      <div class="acciones">
        ${!cerrada ? `<button class="btn-cerrar" data-accion="cerrar" data-id="${id}">✔ Cerrar</button>` : ''}
        <button class="btn-borrar" data-accion="borrar" data-id="${id}" title="Eliminar">🗑️</button>
      </div>
    </article>`;
}

export function pintarIncidencias(contenedor, lista) {
  contenedor.innerHTML = lista.map(htmlTarjeta).join('');
}

// Repinta UNA sola tarjeta (Optimistic UI y rollback no recargan toda la lista)
export function reemplazarTarjeta(contenedor, inc) {
  const actual = [...contenedor.querySelectorAll('article.card')].find(
    (el) => el.dataset.id === String(inc.id)
  );
  if (actual) actual.outerHTML = htmlTarjeta(inc);
}

// ---------- Métricas de la cabecera ----------
export function pintarMetricas(panel, m) {
  const poner = (clave, texto) => {
    const el = panel.querySelector(`[data-metrica="${clave}"]`);
    if (el) el.textContent = texto;
  };
  const num = (v) => (v === null ? 'N/D' : String(v));
  poner('total', num(m.total));
  poner('abiertas', num(m.abiertas));
  poner('cerradas', num(m.cerradas));
  poner('avisos', m.avisos === null ? '⚠️ No disponible' : `✅ OK (${m.avisos})`);
}

// ---------- Avisos tipo toast ----------
export function mostrarAviso(mensaje, tipo = 'error') {
  const zona = document.querySelector('#avisos');
  const aviso = document.createElement('div');
  aviso.className = `aviso ${tipo}`;
  aviso.textContent = mensaje;
  zona.appendChild(aviso);
  setTimeout(() => aviso.remove(), 4500);
}
