// Genera el contenido del informe (texto puro). Sin DOM: la descarga vive en ui/descargas.js
const COLUMNAS = ['id', 'titulo', 'categoria', 'estado', 'prioridad', 'destacada', 'adjunto'];

function celdaCsv(valor) {
  let txt = String(valor ?? '');
  if (/^[=+\-@]/.test(txt)) txt = `'${txt}`; // evita inyección de fórmulas en Excel
  return /[";\n\r]/.test(txt) ? `"${txt.replace(/"/g, '""')}"` : txt;
}

export function incidenciasACsv(lista) {
  const filas = lista.map((inc) => COLUMNAS.map((c) => celdaCsv(inc[c])).join(';'));
  return '\uFEFF' + [COLUMNAS.join(';'), ...filas].join('\r\n'); // BOM para que Excel lea las tildes
}

export function incidenciasAJson(lista) {
  return JSON.stringify(lista, null, 2);
}
