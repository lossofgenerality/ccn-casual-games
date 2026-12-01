// CCN Casual Games Kit · a worker that makes a lighter copy of a VRM (kit/character-vrm.js, shrinkVRM): each picture inside it no
// larger than a given size, the rest of the file byte for byte. It runs off the page, so a page drawing a 3D figure (the Humanoid
// Laboratory) is not held up, and the page is not held up by it.
// © Computational Classnotes · CC BY-NC-SA 4.0
async function shrink(bytes, max) {
  const dv = new DataView(bytes), u8 = new Uint8Array(bytes);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('This is not a VRM file.');
  const jsonLen = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jsonLen)));
  const binAt = 20 + jsonLen, binLen = dv.getUint32(binAt, true), bin = u8.subarray(binAt + 8, binAt + 8 + binLen);
  const views = json.bufferViews || [], images = json.images || [], replaced = new Map();
  let shrunk = 0;
  for (const im of images) {
    if (im.bufferView === undefined || replaced.has(im.bufferView)) continue;
    const v = views[im.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const type = im.mimeType || 'image/png';
    let bmp; try { bmp = await createImageBitmap(new Blob([data], { type })); } catch { continue; }
    let w = bmp.width, h = bmp.height;
    if (Math.max(w, h) <= max) { bmp.close?.(); continue; }
    while (Math.max(w, h) > max) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
    const cv = new OffscreenCanvas(w, h);
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, w, h); bmp.close?.();
    const out = type === 'image/jpeg' ? { type, quality: 0.9 } : { type: 'image/png' };
    const blob = await cv.convertToBlob(out);
    replaced.set(im.bufferView, new Uint8Array(await blob.arrayBuffer())); shrunk++;
  }
  if (!shrunk) return { bytes, shrunk: 0, before: bytes.byteLength, after: bytes.byteLength };
  // the binary chunk again: every view in its old order, each picture's new bytes in place of its old ones, 4-byte aligned
  const parts = []; let at = 0;
  views.forEach((v, i) => {
    const data = replaced.get(i) || bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const pad = (4 - (at % 4)) % 4; if (pad) { parts.push(new Uint8Array(pad)); at += pad; }
    v.byteOffset = at; v.byteLength = data.byteLength; parts.push(data); at += data.byteLength;
  });
  const binPad = (4 - (at % 4)) % 4; if (binPad) { parts.push(new Uint8Array(binPad)); at += binPad; }
  json.buffers[0].byteLength = at;
  let jtext = new TextEncoder().encode(JSON.stringify(json)); const jpad = (4 - (jtext.byteLength % 4)) % 4;
  if (jpad) { const t = new Uint8Array(jtext.byteLength + jpad); t.set(jtext); t.fill(0x20, jtext.byteLength); jtext = t; }
  const total = 12 + 8 + jtext.byteLength + 8 + at, out = new Uint8Array(total), odv = new DataView(out.buffer);
  odv.setUint32(0, 0x46546c67, true); odv.setUint32(4, 2, true); odv.setUint32(8, total, true);
  odv.setUint32(12, jtext.byteLength, true); odv.setUint32(16, 0x4e4f534a, true); out.set(jtext, 20);
  let p = 20 + jtext.byteLength; odv.setUint32(p, at, true); odv.setUint32(p + 4, 0x004e4942, true); p += 8;
  for (const part of parts) { out.set(part, p); p += part.byteLength; }
  return { bytes: out.buffer, shrunk, before: bytes.byteLength, after: total };
}


self.onmessage = async ({ data: { id, bytes, max } }) => {
  try { const r = await shrink(bytes, max); self.postMessage({ id, ...r }, [r.bytes]); }
  catch (e) { self.postMessage({ id, error: String(e?.message || e) }); }
};
