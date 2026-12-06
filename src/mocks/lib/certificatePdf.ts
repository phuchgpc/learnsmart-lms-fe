import {formatCertificateDate} from '@/features/admin-certificates/model/certificateDate';
import {
  PAGE_POINTS,
  type CertificateField,
  type CertificateFields,
  type PageOrientation,
} from '@/features/admin-certificates/model/types';
import {brand} from '@/shared/config/brand';

/**
 * Mock certificates, drawn on a canvas (A4 at 150 dpi) and wrapped as a one-page PDF. The real
 * backend fills the course's template with ReportLab (SAD 2): the background image, then the
 * learner's name, employee code (if any) and the completion date where the template puts them. Colors come from the
 * theme tokens; text uses the app's Inter font, so Vietnamese renders correctly.
 */

export interface CertificateTemplateData {
  background_url: string;
  orientation: PageOrientation;
  fields: CertificateFields;
}

export interface CertificateData {
  template: CertificateTemplateData;
  learnerName: string;
  /** Printed only when the template shows the code and the learner has one. */
  employeeCode: string | null;
  issuedAt: string;
}

/** A4 at 150 dpi. */
const PIXELS: Record<PageOrientation, {width: number; height: number}> = {
  landscape: {width: 1754, height: 1240},
  portrait: {width: 1240, height: 1754},
};
const LEFT = 170;
/** A long name shrinks down to this share of its size, then is cut. */
const MIN_NAME_SCALE = 0.6;
/** Margin kept free on each side of the page when fitting the name. */
const MARGIN = 0.05;

const font = (weight: number, size: number) =>
  `${weight} ${size}px "Inter Variable", system-ui, sans-serif`;

const hasCanvas = () => typeof document !== 'undefined';

/** The LS-orange token (Astryx theme element, not :root). */
function accentColor(): string {
  const themed = document.querySelector('[data-astryx-theme]') ?? document.documentElement;
  return getComputedStyle(themed).getPropertyValue('--ls-color-orange').trim() || 'darkorange';
}

function newCanvas(orientation: PageOrientation) {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS[orientation].width;
  canvas.height = PIXELS[orientation].height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  return {canvas, ctx};
}

const canvasBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('export failed'))),
      type,
      quality,
    ),
  );

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/**
 * The system's default background for a course (landscape): frame, logo, wording and the
 * course title, with room for the name and the date (see DEFAULT_CERTIFICATE_FIELDS).
 */
export async function renderDefaultBackground(courseTitle: string): Promise<Blob> {
  if (!hasCanvas()) return new Blob(['mock background'], {type: 'image/png'});
  const {canvas, ctx} = newCanvas('landscape');
  const {width, height} = PIXELS.landscape;
  const accent = accentColor();
  await Promise.all([document.fonts.load(font(700, 52)), document.fonts.load(font(400, 34))]).catch(
    () => undefined,
  );

  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 40, height);
  ctx.strokeStyle = 'black';
  ctx.lineWidth = 4;
  ctx.strokeRect(100, 80, width - 180, height - 160);

  const logo = await loadImage(brand.logo.src);
  if (logo) ctx.drawImage(logo, LEFT, 150, brand.logo.width * 1.4, brand.logo.height * 1.4);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = font(700, 32);
  ctx.fillText('CHỨNG NHẬN HOÀN THÀNH', LEFT, 400);

  ctx.fillStyle = 'black';
  ctx.font = font(400, 34);
  ctx.fillText('Trao cho', LEFT, 480);
  // The employee code line sits between the name and this one.
  ctx.fillText('đã hoàn thành khoá học', LEFT, 705);
  ctx.font = font(700, 52);
  wrap(ctx, courseTitle, width - LEFT * 2, 2).forEach((line, index) => {
    ctx.fillText(line, LEFT, 785 + index * 66);
  });

  ctx.font = font(400, 24);
  ctx.fillText('Ngày hoàn thành', LEFT, 1095);
  const signX = width - 620;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(signX, 1020);
  ctx.lineTo(signX + 440, 1020);
  ctx.stroke();
  ctx.font = font(400, 28);
  ctx.fillText('Giám đốc đào tạo', signX, 1070);

  return canvasBlob(canvas, 'image/png');
}

/** Room for a line anchored at `x` with this alignment, inside the page margins. */
function roomFor(field: CertificateField, pageWidth: number): number {
  const free = {
    left: 1 - MARGIN - field.x,
    right: field.x - MARGIN,
    center: 2 * Math.min(field.x - MARGIN, 1 - MARGIN - field.x),
  }[field.align];
  return Math.max(0, free) * pageWidth;
}

function drawField(
  ctx: CanvasRenderingContext2D,
  field: CertificateField,
  text: string,
  {scale, accent, canShrink}: {scale: number; accent: string; canShrink: boolean},
) {
  const {width, height} = ctx.canvas;
  const weight = field.is_bold ? 700 : 400;
  const size = field.font_size * scale;
  ctx.font = font(
    weight,
    canShrink
      ? fitSize(ctx, text, weight, size, roomFor(field, width), size * MIN_NAME_SCALE)
      : size,
  );
  ctx.textAlign = field.align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = {dark: 'black', light: 'white', brand: accent}[field.color];
  ctx.fillText(text, field.x * width, field.y * height);
}

export async function renderCertificatePdf({
  template,
  learnerName,
  employeeCode,
  issuedAt,
}: CertificateData): Promise<Blob> {
  // Outside a browser (contract tests) there is no canvas: a placeholder file is enough.
  if (!hasCanvas()) {
    return new Blob(['%PDF-1.4\n% mock certificate\n'], {type: 'application/pdf'});
  }
  const {canvas, ctx} = newCanvas(template.orientation);
  const accent = accentColor();
  await Promise.all([document.fonts.load(font(700, 96)), document.fonts.load(font(400, 34))]).catch(
    () => undefined,
  );

  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const background = await loadImage(template.background_url);
  if (background) ctx.drawImage(background, 0, 0, canvas.width, canvas.height);

  const scale = canvas.width / PAGE_POINTS[template.orientation].width;
  const {learner_name: name, employee_code: code, completion_date: date} = template.fields;
  drawField(ctx, name, learnerName, {scale, accent, canShrink: true});
  if (code.is_shown && employeeCode) {
    drawField(ctx, code, `${code.prefix}${employeeCode}`, {scale, accent, canShrink: false});
  }
  drawField(ctx, date, formatCertificateDate(issuedAt, date.format), {
    scale,
    accent,
    canShrink: false,
  });

  const jpeg = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
  return jpegToPdf(jpeg, canvas.width, canvas.height, template.orientation);
}

/** Largest size ≤ `size` (and ≥ `min`) at which the text fits `maxWidth`. */
function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  maxWidth: number,
  min: number,
): number {
  let current = size;
  ctx.font = font(weight, current);
  while (current > min && ctx.measureText(text).width > maxWidth) {
    current = Math.max(min, current - 2);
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
function jpegToPdf(
  jpeg: Uint8Array,
  width: number,
  height: number,
  orientation: PageOrientation,
): Blob {
  const page = PAGE_POINTS[orientation];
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

  const content = `q ${page.width} 0 0 ${page.height} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] ` +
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
