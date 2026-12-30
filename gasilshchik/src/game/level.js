import { inflateSync } from 'fflate';
export function parseLevel(z) {
  const u = inflateSync(z), n = new DataView(u.buffer, u.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), T = { Float32Array, Uint16Array, Int8Array, Uint8Array, Uint32Array, Int16Array, Int32Array }; let buf = u.buffer, base = u.byteOffset + 4 + n; if (base % 4) { buf = u.slice(4 + n).buffer; base = 0; }
  const A = {}; for (const k in head.arrs) { const [c, o, l] = head.arrs[k]; A[k] = new T[c](buf, base + o, l); } return { ...head, ...A };
}
