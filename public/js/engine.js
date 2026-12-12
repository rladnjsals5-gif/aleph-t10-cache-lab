// The limits belong to the interactive exercise, not the published NASA data.
export const LIMITS = Object.freeze({ slots: 8, requests: 100, key: 80, input: 4096 });

function checkCapacity(value) {
  if (!Number.isInteger(value) || value < 1 || value > LIMITS.slots) {
    throw new RangeError(`캐시 크기는 1~${LIMITS.slots} 사이의 정수로 입력해 주세요.`);
  }
}

function checkKeys(keys) {
  if (!Array.isArray(keys) || keys.length > LIMITS.requests) {
    throw new RangeError(`요청은 최대 ${LIMITS.requests}개까지 입력할 수 있어요.`);
  }
  for (const key of keys) {
    if (typeof key !== 'string' || !key || /[\s,\p{Cc}\p{Cf}<>]/u.test(key)) {
      throw new TypeError('빈 요청이나 사용할 수 없는 문자가 있어요. A-B-A 또는 /a, /b처럼 입력해 주세요.');
    }
    if (key.length > LIMITS.key) {
      throw new RangeError(`요청 이름은 하나당 ${LIMITS.key}자 이내로 입력해 주세요.`);
    }
  }
}

export function parseConfig(slotInput, sequence) {
  const size = String(slotInput).trim();
  const capacity = /^[0-9]+$/.test(size) ? Number(size) : NaN;
  checkCapacity(capacity);

  if (typeof sequence !== 'string' || !sequence.trim()) {
    throw new TypeError('요청 순서를 입력하거나 예제를 선택해 주세요.');
  }
  if (sequence.length > LIMITS.input) {
    throw new RangeError(`전체 입력은 ${LIMITS.input}자 이내로 줄여 주세요.`);
  }

  // Commas and spaces always separate keys. In paths like /images/blue-star,
  // a hyphen belongs to the path. A standalone " - " works as a separator.
  const requests = sequence.trim().replace(/\s+-\s+/gu, ',').split(/\s*,\s*|\s+/u)
    .flatMap(key => key.includes('/') ? [key] : key.split('-'));
  checkKeys(requests);
  return { capacity, requests };
}

// Both orders run from the next eviction candidate to the newest entry.
function access(state, key, capacity, refreshOnHit) {
  const cache = state.cache;
  const index = cache.indexOf(key);
  const hit = index !== -1;
  let evicted = null;
  if (hit) {
    state.hits++;
    if (refreshOnHit) {
      cache.splice(index, 1);
      cache.push(key);
    }
  } else {
    state.misses++;
    if (cache.length === capacity) evicted = cache.shift();
    cache.push(key);
  }
  // Copy so that subsequent accesses never rewrite a previous frame.
  return { cache: cache.slice(), hit, evicted, hits: state.hits, misses: state.misses };
}

export function simulate(capacity, requests) {
  checkCapacity(capacity);
  checkKeys(requests);
  const fifo = { cache: [], hits: 0, misses: 0 };
  const lru = { cache: [], hits: 0, misses: 0 };
  return requests.map((request, i) => ({
    step: i + 1,
    request,
    fifo: access(fifo, request, capacity, false),
    lru: access(lru, request, capacity, true)
  }));
}
