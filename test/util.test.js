const test = require('node:test'), assert = require('node:assert');
const U = require('../app/js/util.js'), T = require('../app/js/i18n.js');
test('titles lose their pictograms, not their words', () => {
  assert.equal(U.clean('HISTORY MADE! \u{1F44F} | 2026 World Grand Prix'), 'HISTORY MADE! | 2026 World Grand Prix');
  assert.equal(U.clean('TOP 5 MATCHES! 5️⃣ | Final'), 'TOP 5 MATCHES! 5 | Final');
  assert.equal(U.clean('Nine–Dart Finishes'), 'Nine–Dart Finishes');
  assert.equal(U.clean('\tElten Day 3'), 'Elten Day 3');
});
test('clock', () => { assert.equal(U.clock(65), '1:05'); assert.equal(U.clock(14454), '4:00:54'); assert.equal(U.clock(NaN), '0:00'); });
test('a video reads the same from search and from the list', () => {
  const a = { title: 'x', assetData: { duration: 9, playbackIds: [{ id: 'P' }], thumbnailToken: 't' }, accessData: { entitlements: ['pdctv'] } };
  assert.deepEqual(U.video({ id: '1', attributes: a }), U.video({ id: '1', attributes: { _source: a } }));
  assert.equal(U.video({ id: '1', attributes: a }).need, 'pdctv');
  assert.equal(U.video({ id: '2', attributes: {} }).need, 'free');
});
test('live window opens early and allows for overruns', () => {
  const e = U.event({ id: 'e', attributes: { title: 'x', startAt: '2026-12-27T12:30:00Z', finishAt: '2026-12-27T17:15:00Z', offset: '30' }, relationships: { streamline: [{ id: 's', attributes: { title: 'W | English' } }] } });
  assert.equal(e.streams[0].name, 'English');
  assert.equal(U.isLive(e, Date.parse('2026-12-27T11:59:00Z')), false);
  assert.equal(U.isLive(e, Date.parse('2026-12-27T12:01:00Z')), true);
  assert.equal(U.isLive(e, Date.parse('2026-12-27T17:40:00Z')), true, 'finals overrun');
  assert.equal(U.isLive(e, Date.parse('2026-12-27T19:00:00Z')), false);
});
test('storyboard cues', () => {
  const c = U.vtt('WEBVTT\n\n00:00:00.000 --> 00:00:10.500\nhttps://i/x.jpg?token=a#xywh=256,144,256,144\n', '');
  assert.equal(c.length, 1); assert.equal(c[0].b, 10.5); assert.equal(c[0].x, 256);
});
test('both languages have every string', () => assert.deepEqual(Object.keys(T.all.fr).sort(), Object.keys(T.all.en).sort()));
test('a search asks for every word', () => {
  assert.equal(U.query('Semi-Final  Grand OR Pri'), 'semi AND final AND grand AND or AND (pri OR pri*)');
  assert.equal(U.query(' ("*'), '');
  assert.equal(U.query('O’Shea'), "(o'shea OR o'shea*)");
  assert.equal(U.query('Krčmář'), '(krcmar OR krcmar*)');
});

test('commentary: last choice, then the language on screen, never a silent one', () => {
  const e = { streams: [{ name: 'Italian' }, { name: 'English' }, { name: 'French' }, { name: 'Spanish', idle: true }] };
  assert.equal(U.stream(e, '', 'en').name, 'English');
  assert.equal(U.stream(e, '', 'fr').name, 'French');
  assert.equal(U.stream(e, 'Italian', 'fr').name, 'Italian');
  assert.equal(U.stream(e, 'Spanish', 'en').name, 'English');
  assert.equal(U.streams({ streams: [{ name: 'English', idle: true }] }).length, 1);
});
