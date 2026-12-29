/*
 * xADAS HUD Link v1: mã hoá và giải mã khung dữ liệu 10 byte.
 * Bản tham chiếu dùng chung cho tools/tester.html (trình duyệt) và test bằng Node.
 * Đặc tả: docs/giao-thuc.md.
 */
(function (root) {
  'use strict';

  var SERVICE_UUID = '39b30001-52bb-461f-a6fd-c2ff0f067cfe';
  var FRAME_UUID = '39b30002-52bb-461f-a6fd-c2ff0f067cfe';

  var VERSION = 1;
  var SIZE = 10;
  var NONE_8 = 0xff;
  var NONE_16 = 0xffff;

  var State = { IDLE: 0, MEASURING: 1, PAUSED_SLOW: 2, PAUSED_HOT: 3, INTERRUPTED: 4 };
  var Level = { NONE: 0, SAFE: 1, NEAR: 2, DANGER: 3, UNJUDGED: 4 };
  var Flag = { IMPERIAL: 0x01, TEST: 0x02 };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Math.round(value)));
  }

  /** frame: {seq, state, level, imperial, test, speed, distance, minimum}; null là "không có". */
  function encode(frame) {
    var b = new Uint8Array(SIZE);
    var distance = frame.distance == null ? NONE_16 : clamp(frame.distance, 0, NONE_16 - 1);
    var minimum = frame.minimum == null ? NONE_16 : clamp(frame.minimum, 0, NONE_16 - 1);
    b[0] = VERSION;
    b[1] = (frame.seq || 0) & 0xff;
    b[2] = frame.state & 0xff;
    b[3] = frame.level & 0xff;
    b[4] = (frame.imperial ? Flag.IMPERIAL : 0) | (frame.test ? Flag.TEST : 0);
    b[5] = frame.speed == null ? NONE_8 : clamp(frame.speed, 0, NONE_8 - 1);
    b[6] = distance & 0xff;
    b[7] = distance >> 8;
    b[8] = minimum & 0xff;
    b[9] = minimum >> 8;
    return b;
  }

  /** Trả về null khi khung ngắn hơn 10 byte hoặc khác phiên bản 1; byte thừa phía sau bị bỏ qua. */
  function decode(bytes) {
    if (bytes.length < SIZE || bytes[0] !== VERSION) return null;
    var speed = bytes[5];
    var distance = bytes[6] | (bytes[7] << 8);
    var minimum = bytes[8] | (bytes[9] << 8);
    return {
      seq: bytes[1],
      state: bytes[2],
      level: bytes[3],
      imperial: (bytes[4] & Flag.IMPERIAL) !== 0,
      test: (bytes[4] & Flag.TEST) !== 0,
      speed: speed === NONE_8 ? null : speed,
      distance: distance === NONE_16 ? null : distance,
      minimum: minimum === NONE_16 ? null : minimum
    };
  }

  function toHex(bytes) {
    return Array.prototype.map.call(bytes, function (x) {
      return (x < 16 ? '0' : '') + x.toString(16);
    }).join(' ');
  }

  function fromHex(text) {
    var parts = text.trim().split(/\s+/);
    var out = new Uint8Array(parts.length);
    for (var i = 0; i < parts.length; i++) out[i] = parseInt(parts[i], 16);
    return out;
  }

  var api = {
    SERVICE_UUID: SERVICE_UUID,
    FRAME_UUID: FRAME_UUID,
    VERSION: VERSION,
    SIZE: SIZE,
    State: State,
    Level: Level,
    Flag: Flag,
    encode: encode,
    decode: decode,
    toHex: toHex,
    fromHex: fromHex
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HudLinkFrame = api;
})(this);
