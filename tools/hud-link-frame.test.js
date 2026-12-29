// Kiểm bộ mã hoá tham chiếu với spec/vectors.json: node tools/hud-link-frame.test.js
'use strict';

const assert = require('assert');
const path = require('path');
const F = require('./hud-link-frame.js');
const vectors = require(path.join(__dirname, '..', 'spec', 'vectors.json'));

assert.strictEqual(vectors.serviceUuid, F.SERVICE_UUID);
assert.strictEqual(vectors.frameUuid, F.FRAME_UUID);

const byName = {};
for (const v of vectors.frames) {
  byName[v.name] = v;
  assert.strictEqual(F.toHex(F.encode(v.fields)), v.hex, 'mã hoá ' + v.name);
  assert.deepStrictEqual(F.decode(F.fromHex(v.hex)), v.fields, 'giải mã ' + v.name);
}
for (const v of vectors.longer) {
  assert.deepStrictEqual(F.decode(F.fromHex(v.hex)), byName[v.sameAs].fields, v.name);
}
for (const v of vectors.invalid) {
  assert.strictEqual(F.decode(F.fromHex(v.hex)), null, v.name);
}

console.log('OK: ' + vectors.frames.length + ' khung, ' + vectors.longer.length + ' khung dài, ' + vectors.invalid.length + ' khung hỏng');
