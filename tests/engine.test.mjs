import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS, parseConfig, simulate } from '../public/js/engine.js';

test('A and B differ only on the last request and have opposite winners', () => {
  for (const [sequence, fifoMiss, lruMiss] of [['A-B-A-C-A', 4, 3], ['A-B-A-C-B', 3, 4]]) {
    const { capacity, requests } = parseConfig('2', sequence);
    const frames = simulate(capacity, requests);
    assert.deepEqual(frames[2].fifo.cache, ['A', 'B']);
    assert.deepEqual(frames[2].lru.cache, ['B', 'A']);
    assert.equal(frames[3].fifo.evicted, 'A');
    assert.equal(frames[3].lru.evicted, 'B');
    assert.equal(frames[4].fifo.misses, fifoMiss);
    assert.equal(frames[4].lru.misses, lruMiss);
    assert.equal(frames[4].fifo.hits, 5 - fifoMiss);
    assert.equal(frames[4].lru.hits, 5 - lruMiss);
  }
});

test('C repeats one path, producing exactly one initial miss per policy', () => {
  const { requests } = parseConfig(2, Array(5).fill('/index.html').join(', '));
  const frames = simulate(2, requests);
  for (const policy of ['fifo', 'lru']) {
    assert.deepEqual(frames.map(f => f[policy].hit), [false, true, true, true, true]);
    assert.equal(frames[4][policy].misses, 1);
    assert.equal(frames[4][policy].hits, 4);
    assert.ok(frames.every(f => f[policy].evicted === null));
  }
});

test('letters, digits, whitespace, commas and path-internal hyphens', () => {
  assert.deepEqual(parseConfig(' 2 ', '0 - 2, 3 A-B  C\n한글').requests, ['0', '2', '3', 'A', 'B', 'C', '한글']);
  const keys = ['/x-y/a', 'https://site.test/code-lab', '/1-2', '/1-2'];
  assert.deepEqual(parseConfig(1, keys.join(', ')).requests, keys);
  assert.deepEqual(parseConfig(1, keys.join(' ')).requests, keys);
  assert.deepEqual(simulate(1, ['0', '1', '1']).map(frame => frame.lru.evicted), [null, '0', null]);
});

test('input bounds reject empty, malformed or oversized data', () => {
  for (const n of [null, '', ' ', '0', -1, '-2', '1.5', Infinity, NaN, '2e0', '0x2', LIMITS.slots + 1]) {
    assert.throws(() => parseConfig(n, 'A'), RangeError);
  }
  for (const malformed of ['', ' ', ',', 'A,,B', 'A, ,B', '-1', 'A--B', 'A - - B', 'A-', '<img>', 'A\u0000B']) {
    assert.throws(() => parseConfig(2, malformed), TypeError);
  }
  const most = Array(LIMITS.requests).fill('A');
  assert.equal(simulate(LIMITS.slots, most).length, LIMITS.requests);
  assert.throws(() => parseConfig(2, most.concat('B').join('-')), RangeError);
  assert.throws(() => parseConfig(2, 'x'.repeat(LIMITS.key + 1)), RangeError);
  assert.throws(() => parseConfig(2, 'x'.repeat(LIMITS.input + 1)), RangeError);
  assert.throws(() => simulate(0, []), RangeError);
  assert.throws(() => simulate(2, ['A', null]), TypeError);
  assert.throws(() => simulate(2, most.concat('B')), RangeError);
});

test('no state leaks between snapshots, requests or runs', () => {
  const requests = Object.freeze(['A', 'B', 'A', 'C']);
  const first = simulate(2, requests);
  first[0].fifo.cache.push('unexpected');
  first[2].lru.cache.length = 0;
  assert.deepEqual(first[1].fifo.cache, ['A', 'B']);
  assert.deepEqual(first[3].lru.cache, ['A', 'C']);
  assert.deepEqual(simulate(2, requests)[0].fifo.cache, ['A']);
  assert.deepEqual(simulate(2, requests)[2].lru.cache, ['B', 'A']);
});

// This reference stores insertion and use timestamps, never a queue.
function reference(requests, capacity, by) {
  const resident = new Map();
  const ordered = () => [...resident.keys()].sort((a, b) => resident.get(a)[by] - resident.get(b)[by]);
  let hits = 0;
  return requests.map((key, time) => {
    const hit = resident.has(key);
    let evicted = null;
    if (hit) {
      hits++;
      resident.get(key).used = time;
    } else {
      if (resident.size === capacity) {
        evicted = ordered()[0];
        resident.delete(evicted);
      }
      resident.set(key, { inserted: time, used: time });
    }
    return { cache: ordered(), hit, evicted, hits, misses: time + 1 - hits };
  });
}

test('6,558 comparisons with an independent timestamp model, lengths 0 through 6', () => {
  let comparisons = 0;
  function visit(requests) {
    for (const capacity of [1, 2, 3]) {
      const frames = simulate(capacity, requests);
      assert.deepEqual(frames.map(f => f.fifo), reference(requests, capacity, 'inserted'));
      assert.deepEqual(frames.map(f => f.lru), reference(requests, capacity, 'used'));
      comparisons += 2;
    }
    if (requests.length < 6) {
      for (const next of ['A', 'B', 'C']) visit(requests.concat(next));
    }
  }
  visit([]);
  assert.equal(comparisons, 6558);
});
