import type {ScormVersion} from '@/lib/scorm/runtime';

/**
 * What the backend checks in an uploaded SCORM package (SAD 1.1): a zip with
 * `imsmanifest.xml` at its root, one SCO, SCORM 1.2 or 2004. Reads the zip's central
 * directory and inflates the manifest with the platform's DecompressionStream.
 */

export interface ScormInspection {
  version: ScormVersion | null;
  error: string | null;
}

const ERRORS = {
  notZip: 'Tệp không phải gói zip hợp lệ.',
  noManifest: 'Không tìm thấy imsmanifest.xml ở thư mục gốc của gói.',
  compression: 'Không đọc được imsmanifest.xml (kiểu nén không hỗ trợ).',
  noSco: 'Gói không có SCO nào để chạy.',
  multiSco: 'Gói có nhiều SCO. Hệ thống chỉ hỗ trợ gói một SCO.',
  version: 'Không xác định được phiên bản SCORM. Hệ thống hỗ trợ SCORM 1.2 và 2004.',
} as const;

const fail = (error: string): ScormInspection => ({version: null, error});

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<string> {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

export function inspectManifest(xml: string): ScormInspection {
  const scoCount = xml.match(/scormtype\s*=\s*["']sco["']/gi)?.length ?? 0;
  if (scoCount === 0) return fail(ERRORS.noSco);
  if (scoCount > 1) return fail(ERRORS.multiSco);
  const schemaVersion = /<schemaversion>\s*([^<]*?)\s*<\/schemaversion>/i.exec(xml)?.[1] ?? '';
  if (schemaVersion === '1.2') return {version: '1.2', error: null};
  if (/2004|CAM 1\.3/i.test(schemaVersion)) return {version: '2004', error: null};
  return fail(ERRORS.version);
}

export async function inspectScormZip(file: Blob): Promise<ScormInspection> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const decoder = new TextDecoder();

  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 22 - 0xffff); at--) {
    if (view.getUint32(at, true) === END_OF_DIRECTORY) {
      end = at;
      break;
    }
  }
  if (end < 0) return fail(ERRORS.notZip);

  const entries = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  for (let index = 0; index < entries; index++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== DIRECTORY_ENTRY) {
      return fail(ERRORS.notZip);
    }
    const method = view.getUint16(at + 10, true);
    const compressedSize = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const localHeader = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));

    if (name === 'imsmanifest.xml') {
      const start =
        localHeader +
        30 +
        view.getUint16(localHeader + 26, true) +
        view.getUint16(localHeader + 28, true);
      const data = bytes.slice(start, start + compressedSize);
      if (method === 0) return inspectManifest(decoder.decode(data));
      if (method === 8) return inspectManifest(await inflate(data));
      return fail(ERRORS.compression);
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  return fail(ERRORS.noManifest);
}
