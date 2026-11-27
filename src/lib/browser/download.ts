/** Save a blob as a file (object URL + temporary link). */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Open a short-lived download URL (it forces `Content-Disposition: attachment`). */
export function openDownloadUrl(url: string): void {
  window.location.assign(url);
}
