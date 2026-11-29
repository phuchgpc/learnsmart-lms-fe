import {brand} from '@/shared/config/brand';

/**
 * Mock certificate: drawn on a canvas (A4 landscape, 150 dpi) and wrapped as a one-page PDF —
 * the real backend fills the course's template with ReportLab (SAD 2). Colors come from the
 * theme tokens; text uses the app's Inter font, so Vietnamese renders correctly.
 */

export interface CertificateData {
  learnerName: string;
  courseTitle: string;
  issuedAt: string;
  code: string;
}

const WIDTH = 1754;
const HEIGHT = 1240;
/** A4 landscape in PDF points. */
const PAGE = {width: 842, height: 595};
const LEFT = 170;

const font = (weight: number, size: number) =>
  `${weight} ${size}px "Inter Variable", system-ui, sans-serif`;

export async function renderCertificatePdf(data: CertificateData): Promise<Blob> {
  // Outside a browser (contract tests) there is no canvas: a placeholder file is enough.
  if (typeof document === 'undefined') {
    return new Blob(['%PDF-1.4\n% mock certificate\n'], {type: 'application/pdf'});
  }
  const jpeg = await drawCertificate(data);
  return jpegToPdf(jpeg, WIDTH, HEIGHT);
}

async function drawCertificate({learnerName, courseTitle, issuedAt, code}: CertificateData) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  // Theme tokens live on the Astryx theme element, not on :root.
  const themed = document.querySelector('[data-astryx-theme]') ?? document.documentElement;
  const css = getComputedStyle(themed);
  const accent = css.getPropertyValue('--ls-color-orange').trim() || 'darkorange';
  await Promise.all([document.fonts.load(font(800, 96)), document.fonts.load(font(400, 34))]).catch(
    () => undefined,
  );

  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 40, HEIGHT);
  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4;
  ctx.strokeRect(100, 80, WIDTH - 180, HEIGHT - 160);

  const logo = new Image();
  logo.src = brand.logo.src;
  await logo.decode().catch(() => undefined);
  if (logo.naturalWidth)
    ctx.drawImage(logo, LEFT, 150, brand.logo.width * 1.4, brand.logo.height * 1.4);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = font(700, 32);
  ctx.fillText('CHỨNG NHẬN HOÀN THÀNH', LEFT, 400);

  ctx.fillStyle = 'black';
  ctx.font = font(400, 34);
  ctx.fillText('Trao cho', LEFT, 480);
  ctx.font = font(800, fitSize(ctx, learnerName, 800, 96, WIDTH - LEFT * 2));
  ctx.fillText(learnerName, LEFT, 590);

  ctx.font = font(400, 34);
  ctx.fillText('đã hoàn thành khoá học', LEFT, 680);
  ctx.font = font(700, 52);
  wrap(ctx, courseTitle, WIDTH - LEFT * 2, 2).forEach((line, index) => {
    ctx.fillText(line, LEFT, 760 + index * 66);
  });

  const date = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(issuedAt));
  ctx.font = font(400, 28);
  ctx.fillText(`Ngày cấp: ${date}`, LEFT, 1040);
  ctx.fillText(`Mã chứng chỉ: ${code}`, LEFT, 1090);

  const signX = WIDTH - 620;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(signX, 1020);
  ctx.lineTo(signX + 440, 1020);
  ctx.stroke();
  ctx.fillText('Giám đốc đào tạo', signX, 1070);

  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  );
  if (!blob) throw new Error('canvas export failed');
  return new Uint8Array(await blob.arrayBuffer());
}

/** Largest size ≤ `size` at which the text fits `maxWidth`. */
function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  maxWidth: number,
): number {
  let current = size;
  ctx.font = font(weight, current);
  while (current > 40 && ctx.measureText(text).width > maxWidth) {
    current -= 4;
    ctx.font = font(weight, current);
  }
  return current;
}

/** Word-wraps to at most `maxLines` (the last one ends with … when cut). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1]}…`;
  return kept;
}

/** Minimal PDF: one page showing one JPEG image (DCTDecode), scaled to the page. */
function jpegToPdf(jpeg: Uint8Array, width: number, height: number): Blob {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, ...body: (string | Uint8Array)[]) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body.forEach(push);
    push('\nendobj\n');
  };

  const content = `q ${PAGE.width} 0 0 ${PAGE.height} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] ` +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',
  );
  object(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB ` +
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  );
  object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

  const xref = length;
  const entries = [1, 2, 3, 4, 5]
    .map(id => `${String(offsets[id]).padStart(10, '0')} 00000 n \n`)
    .join('');
  push(
    `xref\n0 6\n0000000000 65535 f \n${entries}` +
      `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(parts as BlobPart[], {type: 'application/pdf'});
}
