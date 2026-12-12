export const prefix = "#factory=v1.";
export const maxBytes = 256 * 1024;
export const maxFragment = 64 * 1024;

export const isShare = (hash: string) => hash.startsWith("#factory=");

// Bound the expanded stream as it arrives, before parsing any untrusted YAML.
async function transform(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
  limit: number,
) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      throw new RangeError("Factory exceeds size limit");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

export async function shareUrl(text: string, page: string) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > maxBytes) throw new RangeError("Factory exceeds size limit");
  const zipped = await transform(bytes, new CompressionStream("gzip"), maxFragment);
  let binary = "";
  for (const byte of zipped) binary += String.fromCharCode(byte);
  const payload = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  if (prefix.length + payload.length > maxFragment) throw new RangeError("URL exceeds size limit");
  const url = new URL(page);
  return url.origin + url.pathname + prefix + payload;
}

export async function readShare(hash: string) {
  if (hash.length > maxFragment || !hash.startsWith(prefix)) throw new Error("Unsupported link");
  const payload = hash.slice(prefix.length);
  if (!/^[\w-]+$/.test(payload)) throw new Error("Invalid link");
  const binary = atob(payload.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const decoded = await transform(bytes, new DecompressionStream("gzip"), maxBytes);
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(decoded);
}
