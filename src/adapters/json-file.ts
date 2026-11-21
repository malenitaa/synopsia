// Reads a JSON file that ships with the app, compressed, or one on disk, plain. Server and
// scripts only.
import { gunzipSync, gzipSync } from 'node:zlib';

/** Null when the bytes are not JSON: the app has to work without the file. */
export function readJsonFile(bytes: Uint8Array): unknown {
  try {
    const gzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
    return JSON.parse(new TextDecoder().decode(gzip ? gunzipSync(bytes) : bytes));
  } catch {
    return null;
  }
}

/** The bytes a file ships as. The same text always gives the same bytes. */
export function shippedBytes(json: string): Uint8Array {
  return gzipSync(json, { level: 9 });
}
