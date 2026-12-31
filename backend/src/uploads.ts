import { imageMeta } from 'image-meta';

export class InputError extends Error {
  constructor(
    message: string,
    public status: 400 | 413 = 400,
  ) {
    super(message);
  }
}

// Enforce the limit while reading, including requests without Content-Length.
export async function boundedBody(request: Request, limit: number) {
  if (Number(request.headers.get('content-length')) > limit)
    throw new InputError('The upload is too large.', 413);
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > limit) {
          await reader.cancel();
          throw new InputError('The upload is too large.', 413);
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

export async function inspectPhoto(file: File) {
  if (!file.size || file.size > 10_000_000)
    throw new InputError('Choose a photo up to 10 MB.', file.size ? 413 : 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const meta = imageMeta(bytes);
    const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[
      meta.type ?? ''
    ];
    if (
      !mime ||
      mime !== file.type ||
      !meta.width ||
      !meta.height ||
      meta.width * meta.height > 20_000_000 ||
      meta.animated
    )
      throw new Error();
    // Walk complete containers: reject truncation, trailing content and animation.
    const view = new DataView(bytes.buffer);
    const tag = (offset: number) =>
      String.fromCharCode(...bytes.slice(offset, offset + 4));
    if (meta.type === 'png') {
      let offset = 8;
      let ended = false;
      let data = false;
      while (offset + 12 <= bytes.length) {
        const size = view.getUint32(offset);
        const type = tag(offset + 4);
        if (offset + 12 + size > bytes.length || type === 'acTL')
          throw new Error();
        if (type === 'IDAT') data = true;
        offset += 12 + size;
        if (type === 'IEND') {
          ended = size === 0;
          break;
        }
      }
      if (!ended || !data || offset !== bytes.length) throw new Error();
    } else if (meta.type === 'webp') {
      if (view.getUint32(4, true) + 8 !== bytes.length) throw new Error();
      let offset = 12;
      let data = false;
      while (offset + 8 <= bytes.length) {
        const type = tag(offset);
        const size = view.getUint32(offset + 4, true);
        if (type === 'ANIM' || type === 'ANMF') throw new Error();
        if (type === 'VP8 ' || type === 'VP8L') data = true;
        offset += 8 + size + (size % 2);
      }
      if (!data || offset !== bytes.length) throw new Error();
    } else if (bytes.at(-2) !== 255 || bytes.at(-1) !== 217) throw new Error();
    return { bytes, mime, width: meta.width, height: meta.height };
  } catch {
    throw new InputError(
      'Choose a valid, non-animated JPEG, PNG or WebP photo up to 20 megapixels.',
    );
  }
}

export async function sha256(bytes: Uint8Array) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>),
    ),
  )
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
