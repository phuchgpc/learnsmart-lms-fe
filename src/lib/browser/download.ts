/** Save a blob as a file (object URL + temporary link). */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  openDownloadUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Start a download from a URL without leaving the page. Short-lived storage URLs force
 * `Content-Disposition: attachment`; same-origin URLs use `download`.
 */
export function openDownloadUrl(url: string, filename = ''): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
}
