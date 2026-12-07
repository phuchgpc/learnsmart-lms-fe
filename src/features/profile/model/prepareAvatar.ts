import {AVATAR_RULES, inspectAvatar, squareCrop, type AvatarProblem} from './avatarImage';

export type PreparedAvatar = {blob: Blob} | {problem: AvatarProblem};

const canvasBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));

/**
 * Turns a picked file into the avatar that is uploaded. The file is checked from its bytes
 * first (type, size in the header: see avatarImage.ts), only then decoded, and its centred
 * square is drawn again on a canvas as a small WebP (JPEG where the browser cannot write WebP).
 * Only those new pixels leave the browser: metadata (EXIF, GPS), anything appended to the file
 * and any odd bytes in it are left behind. The server checks and re-encodes it again.
 */
export async function prepareAvatar(file: File): Promise<PreparedAvatar> {
  const head = new Uint8Array(await file.slice(0, AVATAR_RULES.headBytes).arrayBuffer());
  const checked = inspectAvatar(head, file.size);
  if ('problem' in checked) return checked;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return {problem: 'unreadable'};
  }
  try {
    // The decoded size wins over the header (EXIF rotation is applied by the browser).
    const crop = squareCrop({width: bitmap.width, height: bitmap.height});
    const canvas = document.createElement('canvas');
    canvas.width = crop.outputSide;
    canvas.height = crop.outputSide;
    const ctx = canvas.getContext('2d');
    if (!ctx) return {problem: 'unreadable'};
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      bitmap,
      crop.sx,
      crop.sy,
      crop.side,
      crop.side,
      0,
      0,
      crop.outputSide,
      crop.outputSide,
    );
    const webp = await canvasBlob(canvas, 'image/webp', 0.85);
    const blob = webp?.type === 'image/webp' ? webp : await canvasBlob(canvas, 'image/jpeg', 0.88);
    if (!blob) return {problem: 'unreadable'};
    return blob.size > AVATAR_RULES.uploadMaxBytes ? {problem: 'size'} : {blob};
  } finally {
    bitmap.close();
  }
}
