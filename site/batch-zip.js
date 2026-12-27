// Store already-compressed media as-is. A desktop file handle can take each
// entry immediately; the Blob fallback is intended for small, independent ZIPs.
(() => {
  'use strict';
  const utf8 = new TextEncoder();
  const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });

  function filename(value, used) {
    let name = String(value || '').normalize('NFC')
      .replace(/[<>:"/\\|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '_')
      .replace(/^[. ]+|[. ]+$/g, '') || 'LODA';
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) name = '_' + name;
    const ext = name.match(/\.[a-z0-9]{1,12}$/i)?.[0] || '';
    const stem = name.slice(0, name.length - ext.length);
    let base = '';
    for (const char of stem) {
      if (utf8.encode(base + char).length > 220) break;
      base += char;
    }
    let index = 1;
    name = base + ext;
    while (used.has(name.toLowerCase())) name = base + ' (' + (++index) + ')' + ext;
    used.add(name.toLowerCase());
    return utf8.encode(name);
  }

  async function load(entry, signal) {
    if (typeof entry.text === 'string') return new Blob([entry.text]);
    if (!entry.url) throw new Error('Missing media URL');
    if (entry.mirror && typeof ImageHost !== 'undefined') {
      const blob = await ImageHost.preferred(entry.mirror, signal);
      if (blob && (!entry.size || blob.size === entry.size)) return blob;
    }
    if (typeof ImageHost !== 'undefined' && ImageHost.isHosted(entry.url)) {
      const blob = await ImageHost.load(entry.url, signal, entry.videoRevision);
      if (entry.size > 0 && entry.size !== blob.size) throw new Error('Incomplete media');
      return blob;
    }
    const response = await fetch(entry.url, {mode: 'same-origin', credentials: 'omit', signal});
    const type = response.headers.get('content-type') || '';
    if (response.status !== 200 || (type && !/^(image\/|video\/|application\/octet-stream)/i.test(type))) {
      throw new Error('Invalid media response: ' + response.status);
    }
    const blob = await response.blob();
    const length = !response.headers.get('content-encoding') && response.headers.get('content-length');
    if (!blob.size || (entry.size > 0 && entry.size !== blob.size) || (length && Number(length) !== blob.size)) {
      throw new Error('Incomplete media');
    }
    if (/^\s*<(?:!doctype|html|head|body)/i.test(await blob.slice(0, 256).text())) {
      throw new Error('Media returned an HTML page');
    }
    return blob;
  }

  function check(signal) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  }

  async function checksum(blob, signal) {
    let crc = -1;
    const block = 1024 * 1024;
    for (let start = 0; start < blob.size; start += block) {
      const bytes = new Uint8Array(await blob.slice(start, start + block).arrayBuffer());
      check(signal);
      for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    }
    return (crc ^ -1) >>> 0;
  }

  function header(name, size, crc, offset, central) {
    const length = central ? 46 : 30;
    const bytes = new Uint8Array(length + name.length);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
    if (central) {
      view.setUint16(4, 20, true);
      view.setUint32(42, offset, true);
    }
    const start = central ? 6 : 4;
    view.setUint16(start, 20, true);
    view.setUint16(start + 2, 0x0800, true); // UTF-8 names
    view.setUint16(start + 8, 33, true); // DOS epoch (1980-01-01)
    view.setUint32(start + 10, crc, true);
    view.setUint32(start + 14, size, true);
    view.setUint32(start + 18, size, true);
    view.setUint16(start + 22, name.length, true);
    bytes.set(name, length);
    return bytes;
  }

  function endRecord(count, size, offset) {
    const view = new DataView(new ArrayBuffer(22));
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(8, count, true);
    view.setUint16(10, count, true);
    view.setUint32(12, size, true);
    view.setUint32(16, offset, true);
    return new Uint8Array(view.buffer);
  }

  // The caller owns writable.close()/abort(). Reject any missing or incomplete
  // entry so a partial selection is never reported as a successful download.
  async function create(entries, {signal, onProgress, writable} = {}) {
    if (!entries.length || entries.length >= 0xffff) throw new RangeError('Invalid ZIP entry count');
    const controller = new AbortController();
    const stop = () => controller.abort();
    if (signal) check(signal);
    signal?.addEventListener('abort', stop, {once: true});
    const active = controller.signal;
    const parts = [], directory = [], pending = [], used = new Set();
    let offset = 0, directorySize = 0;
    async function write(chunk) {
      check(active);
      if (writable) await writable.write(chunk);
      else parts.push(chunk);
      check(active);
    }
    try {
      for (let i = 0; i < entries.length; i++) {
        // Keep at most two media requests in flight, preserving selection order.
        while (pending.length < 2 && i + pending.length < entries.length) {
          pending.push(load(entries[i + pending.length], active).catch(error => ({error})));
        }
        const blob = await pending.shift();
        check(active);
        if (blob.error) throw blob.error;
        const name = filename(entries[i].name, used);
        directorySize += 46 + name.length;
        const next = offset + 30 + name.length + blob.size;
        if (next + directorySize + 22 >= 0xffffffff) throw new RangeError('ZIP32 size exceeded');
        const crc = await checksum(blob, active);
        await write(header(name, blob.size, crc, offset, false));
        await write(blob);
        directory.push(header(name, blob.size, crc, offset, true));
        offset = next;
        onProgress?.(i + 1, entries.length);
        check(active);
      }
      await write(new Blob([...directory, endRecord(entries.length, directorySize, offset)]));
      if (!writable) return new Blob(parts, {type: 'application/zip'});
    } finally {
      signal?.removeEventListener('abort', stop);
      stop();
    }
  }

  const api = {create};
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.LodaZip = api;
})();
