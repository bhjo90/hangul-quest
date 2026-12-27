const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const merge = runInNewContext(readFileSync(require.resolve('../apps-script/history.js'), 'utf8') + '\nmergeStudyHistory');

function player() {
  return {
    dev: 'test', days: { '2020-01-02': { s: 90 } }, hg: 1, sn: 6, syn: {},
    w: { a: [1, 6, 2] }, ch: { '2020-01-02': 30 }, best: { match: 10, combo: 7 }
  };
}
const history = {
  id: 'test-move', target: 'test', since: '2020-01-02', minSeconds: { '2020-01-02': 120 },
  days: { '2020-01-01': { s: 75, nw: 2, rv: 3, ok: 2, sp: 1, c: {} } },
  hg: 3, sn: 3, w: { a: [2, 4, 1], b: [1, 3, 0] }, ch: { '2020-01-01': 40 }, best: { match: 9 }
};

test('merge once, keeping both days and the later review date', () => {
  const g = player();
  assert.equal(merge(g, history), true);
  assert.deepEqual([...g.w.a], [2, 6, 3]);
  assert.deepEqual([...g.w.b], [1, 3, 0]);
  assert.deepEqual([g.hg, g.sn, g.best.match, g.best.combo], [3, 6, 9, 7]);
  assert.equal(g.days[history.since].s, 120);
  assert.equal(g.syn['2020-01-01'], '1|2|3|1');
  assert.deepEqual(g.ch, { '2020-01-01': 40, '2020-01-02': 30 });
  const once = JSON.stringify(g);
  assert.equal(merge(g, history), false);
  assert.equal(JSON.stringify(g), once);
});

test('keep newer progress and reject unrelated or overlapping history without mutation', () => {
  const g = player();
  g.days[history.since].s = 185;
  const before = JSON.stringify(g);
  for (const h of [null, { ...history, target: 'other' }, { ...history, days: g.days }]) {
    assert.equal(merge(g, h), false);
    assert.equal(JSON.stringify(g), before);
  }
  merge(g, history);
  assert.equal(g.days[history.since].s, 185);
});
