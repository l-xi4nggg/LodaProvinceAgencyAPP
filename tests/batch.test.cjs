'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {plan,fileFor} = require('../site/batch.js');
const base = 'https://example.org/agency/?view=posters';
const MiB = 1024 * 1024;
test('download picks the original versioned asset and ignores removed or external entries', () => {
  const item = {
    file:'A01_local.jpg',code:'A01',url:'media/content/A01.jpg?v=3',
    thumbnail:'media/content/small.jpg',bytes:1234
  };
  assert.deepEqual(fileFor(item,base),{name:item.file,url:'https://example.org/agency/media/content/A01.jpg?v=3',size:1234});
  assert.equal(fileFor({...item,deleted:true},base),null);
  assert.equal(fileFor({...item,download:'https://example.net/asset'},base),null);
  assert.equal(fileFor({...item,url:'javascript:void(0)'},base),null);
  assert.equal(fileFor({...item,file:'local.jpg'},base).name,'A01_local.jpg');
});
test('caption downloads preserve original line breaks, scripts and emoji', () => {
  const text = 'LODA 📦\nសាខា\n网点';
  assert.deepEqual(fileFor({code:'CAP05',text},base),{name:'CAP05.txt',size:Buffer.byteLength(text),text});
});
test('small archives use a single download, larger ones can stream or split without dropping items', () => {
  const files = [42,18,40,33,4].map((size,i)=>({name:String(i),size:size*MiB}));
  assert.deepEqual(plan(files.slice(0,2),true),{bytes:60*MiB,stream:false,parts:[files.slice(0,2)]});
  assert.deepEqual(plan(files,true),{bytes:137*MiB,stream:true,parts:[files]});
  const split = plan(files,false);
  assert.deepEqual(split.parts.map(p=>p.length),[2,1,2]);
  assert.deepEqual(split.parts.flat(),files);
  assert.deepEqual(plan([],true).parts,[]);
  assert.equal(plan(Array(100).fill(files[0]),true).stream,false);
});
