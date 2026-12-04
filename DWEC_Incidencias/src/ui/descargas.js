// Descarga de un archivo generado en el navegador con Blob + Object URL.
export function descargarArchivo(nombre, contenido, tipoMime) {
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  try {
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  } finally {
    // Liberamos la memoria del Blob una vez iniciada la descarga
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
}
