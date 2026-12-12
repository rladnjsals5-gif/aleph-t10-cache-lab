import { LIMITS, parseConfig, simulate } from './engine.js';

const examples = {
  A: 'A-B-A-C-A',
  B: 'A-B-A-C-B',
  C: Array(5).fill('/index.html').join(', ')
};
const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', maximumFractionDigits: 1 });
const icons = {
  step: '<path d="M5 5v14l11-7zM19 5v14"/>',
  run: '<path d="M3 5v14l9-7zM12 5v14l9-7z"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  compare: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;
}

function policyPanel(id, name, koreanName, rule, order) {
  return `<section class="lab-policy" id="${id}" aria-labelledby="${id}Name">
    <div class="lab-heading">
      <h2 id="${id}Name">${koreanName} <small>${name}</small></h2>
      <span class="lab-badge" data-result></span>
    </div>
    <p class="lab-rule">${rule}</p>
    <div class="lab-order"><span>먼저 교체</span><i aria-hidden="true"></i><span>${order}</span></div>
    <ol class="lab-slots" aria-label="캐시 상태, 왼쪽부터 교체" data-slots></ol>
    <p class="lab-action" data-action></p>
    <div class="lab-metrics">
      <dl>
        <div><dt>적중</dt><dd data-hits></dd></div>
        <div><dt>미스</dt><dd data-misses></dd></div>
        <div><dt>적중률</dt><dd data-hit-rate></dd></div>
        <div><dt>미스율</dt><dd data-miss-rate></dd></div>
      </dl>
      <progress data-share aria-label="${name} 적중률" max="1" value="0"></progress>
    </div>
  </section>`;
}

// All template strings are static. User-supplied keys only enter text nodes.
const template = `<div class="lab">
  <form class="lab-setup" novalidate>
    <div class="lab-fields">
      <div class="lab-size">
        <label for="labCapacity">저장 칸 수</label>
        <div class="lab-adjust">
          <button type="button" id="labLess" aria-label="한 칸 줄이기">−</button>
          <input id="labCapacity" type="text" inputmode="numeric" autocomplete="off"
            aria-describedby="labHint labError" value="2" required>
          <button type="button" id="labMore" aria-label="한 칸 늘리기">+</button>
        </div>
      </div>
      <div class="lab-sequence">
        <label for="labRequests">요청 순서</label>
        <input id="labRequests" type="text" required autocomplete="off" autocapitalize="off" spellcheck="false"
          aria-describedby="labHint labError" placeholder="A-B-A-C-A">
      </div>
      <div class="lab-presets" role="group" aria-label="예제 불러오기">
        <span>예제 불러오기</span>
        <div>
          <button type="button" data-example="A" title="A-B-A-C-A">예제 A</button>
          <button type="button" data-example="B" title="A-B-A-C-B">예제 B</button>
          <button type="button" data-example="C" title="같은 경로 5회 반복">예제 C</button>
        </div>
      </div>
    </div>
    <p id="labHint">캐시 1~${LIMITS.slots}칸 · 요청 최대 ${LIMITS.requests}개. 같은 이름은 같은 자료를 뜻합니다. 요청은 붙임표(-), 쉼표 또는 공백으로 구분하세요.
      웹 경로 안의 붙임표는 그대로 유지됩니다.</p>
    <p id="labError" role="alert" hidden></p>
    <div class="lab-track">
      <div class="lab-counter"><span>처리한 요청</span><b id="labCount"></b></div>
      <ol id="labQueue" aria-label="전체 요청 순서" tabindex="0"></ol>
    </div>
    <div class="lab-controls">
      <button type="submit" id="labStep">${icon('step')}한 단계 실행</button>
      <button type="button" id="labRun">${icon('run')}전체 실행</button>
      <button type="button" id="labReset">${icon('reset')}초기화</button>
      <span id="labNext"></span>
    </div>
  </form>
  <p class="lab-guide"><strong>적중</strong>은 요청한 자료가 캐시에 있는 경우, <strong>미스</strong>는 없는 경우입니다. 적중률과 미스율은 지금까지 처리한 요청 중 각각의 비율입니다.</p>
  <div class="lab-pair">
    ${policyPanel('labFifo', 'FIFO', '선입선출', '먼저 넣은 자료부터 비웁니다. 다시 사용해도 순서는 그대로입니다.', '최근 저장')}
    ${policyPanel('labLru', 'LRU', '최근 사용 기준', '사용한 지 가장 오래된 자료부터 비웁니다. 다시 사용한 자료는 맨 뒤로 갑니다.', '최근 사용')}
  </div>
  <div class="lab-verdict" role="status" aria-atomic="true">
    ${icon('compare')}
    <div><strong id="labSummary"></strong><p id="labDetail"></p></div>
  </div>
  <section class="lab-log" aria-labelledby="labLogTitle">
    <div class="lab-heading">
      <h2 id="labLogTitle">단계별 기록</h2>
      <span>왼쪽 항목부터 교체</span>
    </div>
    <p id="labEmpty">요청을 실행하면 각 단계의 결과가 표시됩니다.</p>
    <div class="lab-scroll" tabindex="0" role="region" aria-label="단계별 캐시 기록" hidden>
      <table>
        <thead><tr>
          <th scope="col">단계</th><th scope="col">요청</th>
          <th scope="col">FIFO 결과</th><th scope="col">저장 순서</th><th scope="col">제거</th>
          <th scope="col">LRU 결과</th><th scope="col">사용 순서</th><th scope="col">제거</th>
        </tr></thead>
        <tbody id="labHistory"></tbody>
      </table>
    </div>
  </section>
</div>`;

function makeNode(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function describeAction(frame, policy) {
  if (!frame) return '캐시가 비어 있습니다.';
  const { hit, evicted } = frame[policy];
  const key = frame.request;
  if (hit && policy === 'fifo') return `‘${key}’ 적중 · 저장 순서를 유지합니다.`;
  if (hit) return `‘${key}’ 적중 · 가장 최근에 사용한 항목입니다.`;
  if (evicted !== null) return `‘${evicted}’ 제거 → ‘${key}’ 저장`;
  return `빈칸에 ‘${key}’ 저장`;
}

function drawPolicy(panel, policy, capacity, frame) {
  const field = attr => panel.querySelector(`[data-${attr}]`);
  const { cache, hit, hits, misses } = frame?.[policy] ?? { cache: [], hits: 0, misses: 0 };
  const total = hits + misses;
  const badge = field('result');
  badge.textContent = !total ? '대기' : hit ? '적중 · 다시 사용' : '미스 · 새로 저장';
  badge.dataset.result = !total ? '' : hit ? 'hit' : 'miss';

  const slots = field('slots');
  slots.replaceChildren();
  for (let i = 0; i < capacity; i++) {
    const key = cache[i];
    const cell = makeNode('li', key ?? '—', key === undefined ? 'is-empty' : '');
    cell.setAttribute('aria-label', `${i + 1}번째 칸, ${key ?? '비어 있음'}`);
    if (key !== undefined && key === frame.request) cell.classList.add('is-current');
    slots.append(cell);
  }
  field('action').textContent = describeAction(frame, policy);
  field('hits').textContent = hits;
  field('misses').textContent = misses;
  field('hit-rate').textContent = total ? percent.format(hits / total) : '—';
  field('miss-rate').textContent = total ? percent.format(misses / total) : '—';
  field('share').value = total ? hits / total : 0;
}

function drawHistory(history, frames, step) {
  const scrollBox = history.closest('.lab-scroll');
  scrollBox.hidden = step === 0;
  scrollBox.previousElementSibling.hidden = step > 0;
  if (!step) {
    history.replaceChildren();
    return;
  }
  for (let i = history.rows.length; i < step; i++) {
    const { request, fifo, lru } = frames[i];
    const row = document.createElement('tr');
    row.append(makeNode('th', i + 1), makeNode('td', request));
    row.firstChild.scope = 'row';
    for (const { hit, cache, evicted } of [fifo, lru]) {
      row.append(makeNode('td', hit ? '적중' : '미스', hit ? 'lab-hit' : 'lab-miss'),
        makeNode('td', cache.join(' → ')), makeNode('td', evicted ?? '—', evicted ? 'lab-out' : 'lab-none'));
    }
    history.append(row);
  }
  scrollBox.scrollTop = scrollBox.scrollHeight;
}

function summary(frames, step) {
  if (!frames.length) return ['입력을 확인해 주세요.', '입력을 수정하면 빈 캐시에서 다시 시작합니다.'];
  if (!step) {
    return ['어느 쪽의 미스가 더 적을까요?', '한 칸에 경로 하나를 저장합니다. 두 캐시에 같은 요청을 한 단계씩 보내 보세요.'];
  }
  const frame = frames[step - 1];
  const { fifo, lru } = frame;
  const diff = fifo.misses - lru.misses;
  const winner = diff > 0 ? 'LRU' : 'FIFO';
  const result = diff === 0
    ? `두 방식 모두 미스가 ${fifo.misses}회입니다.`
    : `${winner}의 미스가 ${Math.abs(diff)}회 더 적습니다.`;
  const title = `${step}건 처리 · ${result}`;
  if (step < frames.length) {
    const status = item => item.hit ? '적중' : '미스';
    let note = '';
    if (fifo.evicted !== lru.evicted) note = '각 캐시에서 어떤 항목이 빠졌는지 비교해 보세요.';
    else if (fifo.cache[0] !== lru.cache[0]) note = '다음 교체 대상이 달라졌습니다.';
    return [title, `‘${frame.request}’ 요청은 FIFO ${status(fifo)}, LRU ${status(lru)}입니다. ${note}`];
  }
  const split = frames.find(f => f.fifo.evicted !== null && f.lru.evicted !== null &&
    f.fifo.evicted !== f.lru.evicted);
  if (split) {
    const removal = `${split.step}번째 요청 때 FIFO에서 ‘${split.fifo.evicted}’, LRU에서 ‘${split.lru.evicted}’ 항목이 빠졌습니다.`;
    const last = fifo.hit === lru.hit ? '이후 요청에 따라 유리한 방식이 달라집니다.'
      : `마지막에 요청한 ‘${frame.request}’ 항목은 ${fifo.hit ? 'FIFO' : 'LRU'}에만 남아 있었습니다.`;
    return [title, `${removal} ${last}`];
  }
  if (frames.every(f => f.request === frame.request)) {
    return [title, step === 1 ? '빈 캐시로 시작해 첫 요청은 두 방식 모두 미스입니다.'
      : '첫 요청만 미스입니다. 이후에는 같은 경로가 두 캐시에 계속 남아 있습니다.'];
  }
  return [title, frames.every(f => f.fifo.evicted === null && f.lru.evicted === null)
    ? '모든 경로가 캐시에 들어가 교체할 필요가 없었습니다.'
    : '이 결과는 입력한 순서와 크기에만 해당합니다. 마지막 요청을 바꿔 다시 비교해 보세요.'];
}

export function renderLab(container) {
  const templateElement = document.createElement('template');
  templateElement.innerHTML = template;
  const lab = templateElement.content.firstElementChild;
  container.append(lab);
  const get = selector => lab.querySelector(selector);
  const size = get('#labCapacity');
  const sequence = get('#labRequests');
  const queue = get('#labQueue');
  const presets = lab.querySelectorAll('[data-example]');
  let step = 0;
  let frames = [];
  let capacity = 2;

  function draw() {
    const current = frames[step - 1];
    const done = step === frames.length;
    get('#labCount').textContent = `${step} / ${frames.length}`;
    get('#labNext').textContent = !frames.length ? '' : done ? '실행 완료' : `다음 요청  ${frames[step].request}`;
    get('#labStep').disabled = done;
    get('#labRun').disabled = done;
    get('#labReset').disabled = step === 0;

    [...queue.children].forEach((cell, i) => {
      cell.classList.toggle('is-done', i < step - 1);
      cell.classList.toggle('is-current', i === step - 1);
      if (i === step - 1) cell.setAttribute('aria-current', 'step');
      else cell.removeAttribute('aria-current');
    });
    if (!step) queue.scrollLeft = 0;
    else {
      const selected = queue.children[step - 1];
      queue.scrollLeft = selected.offsetLeft - (queue.clientWidth - selected.offsetWidth) / 2;
    }

    drawPolicy(get('#labFifo'), 'fifo', capacity, current);
    drawPolicy(get('#labLru'), 'lru', capacity, current);
    drawHistory(get('#labHistory'), frames, step);
    const [title, detail] = summary(frames, step);
    get('#labSummary').textContent = title;
    get('#labDetail').textContent = detail;
  }

  function reset() {
    step = 0;
    frames = [];
    const error = get('#labError');
    const value = size.value.trim();
    const valid = /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= LIMITS.slots;
    capacity = valid ? Number(value) : 0;
    get('#labLess').disabled = valid && capacity <= 1;
    get('#labMore').disabled = valid && capacity >= LIMITS.slots;
    size.setAttribute('aria-invalid', String(!valid));
    sequence.setAttribute('aria-invalid', 'false');
    error.hidden = true;
    error.textContent = '';
    try {
      const config = parseConfig(value, sequence.value);
      frames = simulate(config.capacity, config.requests);
    } catch (problem) {
      if (valid) sequence.setAttribute('aria-invalid', 'true');
      error.textContent = problem.message;
      error.hidden = false;
    }
    for (const button of presets) {
      const active = capacity === 2 && sequence.value === examples[button.dataset.example];
      button.setAttribute('aria-pressed', String(active));
    }
    queue.replaceChildren(...frames.map(f => makeNode('li', f.request)));
    draw();
  }

  function advance(all) {
    if (step >= frames.length) return;
    step = all ? frames.length : step + 1;
    draw();
  }

  function selectExample(name) {
    size.value = '2';
    sequence.value = examples[name];
    reset();
  }

  get('form').addEventListener('submit', event => {
    event.preventDefault();
    advance(false);
  });
  get('#labRun').addEventListener('click', () => advance(true));
  get('#labReset').addEventListener('click', reset);
  for (const [selector, delta] of [['#labLess', -1], ['#labMore', 1]]) {
    get(selector).addEventListener('click', () => {
      size.value = String(capacity ? capacity + delta : 1);
      reset();
    });
  }
  for (const button of presets) {
    button.addEventListener('click', () => selectExample(button.dataset.example));
  }
  for (const input of [size, sequence]) input.addEventListener('input', reset);
  selectExample('A');
}
