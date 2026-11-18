/** base64url without padding (RFC 4648 §5). Works in browsers and Node 24 (atob/btoa are global). */
export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Thrown for text that is not base64url; the message is safe to show. */
export class EncodingError extends Error {
  override name = 'EncodingError';
}

export function fromBase64Url(text: string): Uint8Array {
  const clean = text.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9_-]*$/.test(clean)) throw new EncodingError('Not base64url');
  // A length of 1 (mod 4) can't come from any byte string; atob would throw a raw DOMException.
  if (clean.length % 4 === 1) throw new EncodingError('Not base64url (truncated)');
  const b64 = clean.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  let bin: string;
  try {
    bin = atob(padded);
  } catch {
    throw new EncodingError('Not base64url');
  }
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(
  bytes: Uint8Array,
  transform: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** zlib-format deflate through the Compression Streams API (§10.7 item 3). */
export function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  return pipe(bytes, new CompressionStream('deflate'));
}

/** Thrown by `inflate` when the output would exceed `maxBytes` (a decompression bomb). */
export class InflateLimitError extends Error {
  override name = 'InflateLimitError';
  constructor(readonly maxBytes: number) {
    super(`Inflated data exceeds ${maxBytes} bytes`);
  }
}

/**
 * zlib-format inflate. With `maxBytes`, the output is read chunk by chunk and the stream is cancelled
 * as soon as it passes the cap, so a small hostile input cannot inflate to hundreds of megabytes.
 */
export async function inflate(bytes: Uint8Array, opts: { maxBytes?: number } = {}): Promise<Uint8Array> {
  const max = opts.maxBytes ?? Number.POSITIVE_INFINITY;
  const reader = new Blob([bytes as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'))
    .getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      throw new InflateLimitError(max);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.byteLength;
  }
  return out;
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A ULID (26 chars, Crockford base32): 48-bit ms timestamp + 80 random bits. Sorts by time. */
export function ulid(
  now: number = Date.now(),
  random: Uint8Array = crypto.getRandomValues(new Uint8Array(10)),
): string {
  let ts = '';
  let t = Math.floor(now);
  for (let i = 0; i < 10; i++) {
    ts = CROCKFORD[t % 32] + ts;
    t = Math.floor(t / 32);
  }
  // 80 random bits -> 16 base32 chars (5 bits each).
  let bits = 0;
  let acc = 0;
  let rnd = '';
  for (const byte of random) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      rnd += CROCKFORD[(acc >> bits) & 31];
    }
    acc &= (1 << bits) - 1;
  }
  return ts + rnd.slice(0, 16);
}

/**
 * The millisecond timestamp in a ULID's first 10 characters, or NaN when they are not Crockford
 * base32. A first character above '7' overflows 48 bits; the result is then simply a very large
 * number, which the import's "no more than 1 day in the future" check rejects (GRD-B-02).
 */
export function ulidTime(key: string): number {
  let t = 0;
  for (let i = 0; i < 10; i++) {
    const v = CROCKFORD.indexOf(key[i] ?? '');
    if (v < 0) return Number.NaN;
    t = t * 32 + v;
  }
  return t;
}
