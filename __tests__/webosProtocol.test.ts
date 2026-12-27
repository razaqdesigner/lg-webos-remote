import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBridgedUrl,
  buildRegisterMessage,
  buildRequestMessage,
  buildWebOSUrl,
  encodePointerButton,
  encodePointerClick,
  encodePointerMove,
  encodePointerScroll,
  extractYouTubeVideoId,
  isValidIPv4,
  normalizeVolumePayload,
  parseSSAPMessage,
  SSAP_URIS,
} from '../src/services/webosProtocol.ts';

test('buildWebOSUrl formats ws and wss URLs with default ports', () => {
  assert.equal(
    buildWebOSUrl({ ip: '192.168.1.50', port: 3000, secure: false }),
    'ws://192.168.1.50:3000'
  );
  assert.equal(
    buildWebOSUrl({ ip: ' 10.0.0.15 ', port: 3001, secure: true }),
    'wss://10.0.0.15:3001'
  );
});

test('buildBridgedUrl wraps target URL through local bridge when configured', () => {
  assert.equal(
    buildBridgedUrl('wss://192.168.1.88:3001'),
    'wss://192.168.1.88:3001'
  );
  assert.equal(
    buildBridgedUrl('wss://192.168.1.88:3001', '192.168.1.148:3030'),
    'ws://192.168.1.148:3030/?target=wss%3A%2F%2F192.168.1.88%3A3001'
  );
});

test('buildRegisterMessage includes manifest permissions and optional client-key', () => {
  const firstPair = buildRegisterMessage('reg_1');
  assert.equal(firstPair.type, 'register');
  assert.equal(firstPair.id, 'reg_1');
  assert.equal(firstPair.payload?.pairingType, 'PROMPT');
  assert.equal('client-key' in (firstPair.payload ?? {}), false);

  const reconnect = buildRegisterMessage('reg_2', 'abc123key');
  assert.equal(reconnect.payload?.['client-key'], 'abc123key');
});

test('buildRequestMessage constructs SSAP request frames', () => {
  const frame = buildRequestMessage('cmd_5', SSAP_URIS.SET_MUTE, { mute: true });
  assert.deepEqual(frame, {
    id: 'cmd_5',
    type: 'request',
    uri: 'ssap://audio/setMute',
    payload: { mute: true },
  });
});

test('pointer socket encoders produce valid LG WebOS text frames', () => {
  assert.equal(encodePointerButton('HOME'), 'type:button\nname:HOME\n\n');
  assert.equal(encodePointerMove(12.6, -4.2), 'type:move\ndx:13\ndy:-4\ndown:0\n\n');
  assert.equal(encodePointerClick(), 'type:click\n\n');
  assert.equal(encodePointerScroll(0, 120), 'type:scroll\ndx:0\ndy:120\n\n');
});

test('parseSSAPMessage parses valid JSON and rejects malformed payloads', () => {
  const msg = parseSSAPMessage(
    JSON.stringify({ type: 'registered', id: 'reg_1', payload: { 'client-key': 'k1' } })
  );
  assert.equal(msg?.type, 'registered');
  assert.equal(msg?.payload?.['client-key'], 'k1');
  assert.equal(parseSSAPMessage('not-json'), null);
  assert.equal(parseSSAPMessage('{}'), null);
});

test('isValidIPv4 validates local IPv4 addresses', () => {
  assert.equal(isValidIPv4('192.168.1.50'), true);
  assert.equal(isValidIPv4('10.0.0.1'), true);
  assert.equal(isValidIPv4('256.0.0.1'), false);
  assert.equal(isValidIPv4('192.168.1'), false);
  assert.equal(isValidIPv4('tv.local'), false);
});

test('extractYouTubeVideoId parses watch, short, shorts, live URLs and raw IDs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?si=abc'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('not a youtube link'), null);
});

test('normalizeVolumePayload handles modern volumeStatus and legacy volume formats', () => {
  assert.deepEqual(
    normalizeVolumePayload({ volumeStatus: { volume: 59, muteStatus: false } }),
    { volume: 59, muted: false }
  );
  assert.deepEqual(
    normalizeVolumePayload({ volumeStatus: { volume: 0, muteStatus: true } }),
    { volume: 0, muted: true }
  );
  assert.deepEqual(normalizeVolumePayload({ volume: 32, muted: false }), {
    volume: 32,
    muted: false,
  });
  assert.equal(normalizeVolumePayload({}), null);
});
