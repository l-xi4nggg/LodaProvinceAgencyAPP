'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {crc32} = require('node:zlib');
const {create} = require('../site/batch-zip.js');

// Read the central directory, then use each local offset to verify file data.
async function unpack(blob) {
  const buf = Buffer.from(await blob.arrayBuffer());
  const end = buf.length - 22;
  assert.equal(buf.readUInt32LE(end), 0x06054b50);
  let pos = buf.readUInt32LE(end + 16);
  assert.equal(pos + buf.readUInt32LE(end + 12), end);
  const files = [];
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    assert.equal(buf.readUInt32LE(pos), 0x02014b50);
    const at = buf.readUInt32LE(pos + 42);
    assert.equal(buf.readUInt32LE(at), 0x04034b50);
    assert.equal(buf.readUInt16LE(at + 6), 0x0800);
    assert.equal(buf.readUInt16LE(at + 8), 0);
    const size = buf.readUInt32LE(pos + 24);
    const n = buf.readUInt16LE(pos + 28);
    const name = buf.toString('utf8', pos + 46, pos + 46 + n);
    assert.equal(name, buf.toString('utf8', at + 30, at + 30 + n));
    assert.equal(buf.readUInt32LE(at + 18), size);
    const data = buf.subarray(at + 30 + n, at + 30 + n + size);
    assert.equal(buf.readUInt32LE(pos + 16), crc32(data));
    assert.equal(buf.readUInt32LE(at + 14), crc32(data));
    files.push({name, data});
    pos += 46 + n;
  }
  assert.equal(pos, end);
  return files;
}

test('ZIP stores binary media, multilingual filenames and caption bytes in selection order', async t => {
  const media = Buffer.alloc(1024 * 1024 + 11, 137);
  const text = 'សួស្តី\n中文 • LODA 🌟';
  const entries = [{name:'ខ្មែរ.webp', url:'media/1.webp', size:media.length}, {name:'中文.txt', text}];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, entries[0].url);
    assert.equal(opts.mode, 'same-origin');
    assert.equal(opts.credentials, 'omit');
    return new Response(media, {headers:{'content-type':'image/webp'}});
  });
  const progress = [];
  const zip = await create(entries, {onProgress:(done,total) => progress.push([done,total])});
  assert.equal(zip.type, 'application/zip');
  assert.deepEqual(progress, [[1,2],[2,2]]);
  assert.deepEqual(await unpack(zip), [
    {name:entries[0].name, data:media},
    {name:entries[1].name, data:Buffer.from(text)}
  ]);
  const chunks = [];
  const writable = {write: async chunk => chunks.push(chunk)};
  assert.equal(await create(entries, {writable}), undefined);
  assert.deepEqual(await new Blob(chunks).arrayBuffer(), await zip.arrayBuffer());
});

test('ZIP keeps filenames flat, unique on Windows and bounded in UTF-8 bytes', async () => {
  const names = ['../x.txt','..\\x.txt','A.jpg','a.JPG','CON.txt','NUL','...','ក'.repeat(300)+'.png'];
  const files = await unpack(await create(names.map(name => ({name,text:'ok'}))));
  assert.deepEqual(files.slice(0,7).map(f=>f.name), ['_x.txt','_x (2).txt','A.jpg','a (2).JPG','_CON.txt','_NUL','LODA']);
  assert.ok(Buffer.byteLength(files[7].name) <= 255);
  assert.match(files[7].name, /^ក+\.png$/);
});

test('ZIP rejects invalid counts, unavailable media, HTML and truncated data without skipping files', async t => {
  await assert.rejects(create([]), RangeError);
  await assert.rejects(create(Array(65535)), RangeError);
  const entry = {url:'media/2.mp4', name:'V02.mp4'};
  const responses = [
    new Response(null,{status:404}),
    new Response(null,{status:206}),
    new Response('not media',{headers:{'content-type':'text/html'}}),
    new Response(Buffer.from('<!doctype html>')),
    new Response(Buffer.from('abc'),{headers:{'content-length':'5'}}),
    new Response(null),
    new Response(Buffer.from('abc'))
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  while (responses.length > 1) await assert.rejects(create([{text:'ok'}, entry]), /media|HTML/);
  await assert.rejects(create([{...entry,size:9}]), /Incomplete/);
});

test('ZIP propagates caller cancellation, stops prefetch and rejects write errors', async t => {
  const controller = new AbortController();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
    requests.push(signal);
    return new Response(Buffer.of(1));
  });
  const entries = [1,2,3,4].map(i => ({url:'media/'+i+'.jpg', name:i+'.jpg'}));
  const opts = {signal:controller.signal, onProgress:() => controller.abort()};
  await assert.rejects(create(entries, opts), {name:'AbortError'});
  await assert.rejects(create(entries, opts), {name:'AbortError'});
  assert.equal(requests.length, 2);
  assert.ok(requests.every(signal=>signal.aborted));
  const writable = {write:async () => {throw new Error('disk full')}};
  await assert.rejects(create(entries, {writable}), /disk full/);
});
