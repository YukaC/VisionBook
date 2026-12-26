declare global {
  interface Window {
    /** Una página que incruste la demo puede reemplazar la descarga si su marco no permite `<a download>`. */
    guardarArchivo?: (blob: Blob, name: string) => Promise<void>;
  }
}

export async function saveFile(blob: Blob, name: string) {
  if (window.guardarArchivo) return window.guardarArchivo(blob, name);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
