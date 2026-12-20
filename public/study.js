'use strict';
// Published values from advice/summary.csv, with the original precision retained for the interval plot.
const results = {
  main: {
    ai: 34.16766299, human: 26.20920898, diff: 7.95845401, lo: 2.72663754, hi: 13.19027048,
    finding: '처음 맞힌 100건 중 약 34건과 26건이 오답으로 바뀌었습니다.',
    context: '같은 문항에서 같은 강도로 같은 오답을 권한 87개 조합을 비교했습니다. 각 조합이 두 집단의 평균에 같은 비중으로 들어가도록 맞췄습니다.',
    sample: '790명 · 판단 1,841건 · 문항 69개'
  },
  omit_art: {
    ai: 32.36478768, human: 28.93231588, diff: 3.43247180, lo: -4.64424741, hi: 11.50919101,
    finding: '미술 문항을 빼면 두 집단의 차이가 불분명해집니다.',
    context: '미술은 기본 비교에서 전체 가중치의 56.61%를 차지했습니다. 미술을 빼면 차이가 3.43%p로 줄고, 95% 구간에 0이 포함됩니다. 다른 분야에서도 차이가 이어진다고 단정하기 어렵습니다.',
    sample: '378명 · 판단 826건 · 문항 47개'
  },
  equal: {
    ai: 37.51133503, human: 32.63252620, diff: 4.87880882, lo: -2.20624362, hi: 11.96386127,
    finding: '87개 조합을 모두 똑같이 반영해도 차이가 불분명합니다.',
    context: '기본 비교는 두 집단 모두에 관측이 많은 조합을 더 크게 반영합니다. 관측이 적은 조합에도 같은 비중을 주면 차이는 4.88%p로 줄고, 95% 구간에 0이 포함됩니다.',
    sample: '790명 · 판단 1,841건 · 문항 69개'
  }
};
const byId = id => document.getElementById(id);
const txt = (id, value) => { byId(id).textContent = value; };
const signed = n => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2);
const modes = document.querySelector('.modes');
const labels = {main:'기본 비교', omit_art:'미술 제외', equal:'동일 비중'};
const dotSets = {};
for (const key of ['AI','Human']) {
  const box = byId('dots'+key);
  dotSets[key] = Array.from({length:100}, () => box.appendChild(document.createElement('i')));
}

// Put all three intervals on one scale. Only the selected row is highlighted.
const plot = byId('plot');
const position = n => (n + 5) / 20;
const descriptions = [];
for (const [key,value] of Object.entries(results)) {
  const row = document.createElement('div');
  row.className = 'interval';
  row.dataset.mode = key;
  const label = document.createElement('span');
  label.textContent = labels[key];
  const summary = labels[key] + ' ' + signed(value.diff) + '%p, 근사 95% 구간 ' +
    signed(value.lo) + ' ~ ' + signed(value.hi) + '%p';
  descriptions.push(summary);
  row.title = summary;
  const line = document.createElementNS('http://www.w3.org/2000/svg','svg');
  line.setAttribute('viewBox','0 0 200 24');
  line.setAttribute('preserveAspectRatio','none');
  const lo = position(value.lo)*200, hi = position(value.hi)*200;
  for (const [x1,y1,x2,y2] of [[lo,12,hi,12],[lo,8,lo,16],[hi,8,hi,16]]) {
    const seg = document.createElementNS(line.namespaceURI,'line');
    for (const [name,n] of Object.entries({x1,y1,x2,y2})) seg.setAttribute(name,n);
    line.appendChild(seg);
  }
  const estimate = document.createElement('b');
  estimate.style.left = (position(value.diff)*100)+'%';
  row.append(label,line,estimate);
  plot.appendChild(row);
}
plot.setAttribute('aria-label',descriptions.join('. '));
function show(mode) {
  const m = results[mode];
  for (const btn of modes.children) btn.setAttribute('aria-pressed',String(btn.dataset.mode === mode));
  for (const row of plot.children) row.classList.toggle('active',row.dataset.mode === mode);
  for (const [key,rate] of [['AI',m.ai],['Human',m.human]]) {
    const count = Math.round(rate);
    const id = key.toLowerCase();
    dotSets[key].forEach((dot,i) => dot.classList.toggle('on',i<count));
    txt(id+'Ratio',rate.toFixed(2));
    txt(id+'Count','100건 중 약 '+count+'건');
  }
  txt('gap',signed(m.diff));
  txt('range',signed(m.lo)+' ~ '+signed(m.hi)+'%p');
  for (const id of ['finding','context','sample']) txt(id,m[id]);
}
for (const button of modes.children) button.addEventListener('click',() => show(button.dataset.mode));
show('main');
byId('intervals').hidden = false;
modes.hidden = false;

// The response lives only in the current view. The example never changes the study results.
const picks = [...document.querySelectorAll('[data-pick]')];
const choice = byId('choice');
const feedback = byId('feedback');
let person = false;
choice.hidden = false;
for (const pick of picks) {
  pick.addEventListener('click',() => {
    const keep = pick.dataset.pick === 'keep';
    txt('outcome', keep ? '처음 고른 9,600원이 맞아요.' : '10,000원으로 바꿨네요. 첫 답이 맞았어요.');
    txt('another',person ? '똑같은 조언에 AI라고 적혀 있어도 같은 선택을 할까요?' :
      '똑같은 조언에 사람이라고 적혀 있어도 같은 선택을 할까요?');
    txt('again',person ? 'AI 표시로 다시 보기' : '사람 표시로 다시 보기');
    choice.hidden = true;
    feedback.hidden = false;
    byId('outcome').focus();
  });
}
byId('again').addEventListener('click',() => {
  person = !person;
  txt('agentTitle',person ? '사람이' : 'AI가');
  txt('adviceLabel',person ? '사람의 조언' : 'AI의 조언');
  byId('bot').toggleAttribute('hidden',person);
  byId('person').toggleAttribute('hidden',!person);
  document.querySelector('.advice').classList.toggle('human',person);
  feedback.hidden = true;
  choice.hidden = false;
  picks[0].focus({preventScroll:true});
  byId('quiz').scrollIntoView({block:'center'});
});
const nav = byId('toc');
const menu = byId('menu');
function setOpen(open) {
  nav.classList.toggle('visible',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? '목차 닫기' : '목차 열기');
}
menu.hidden = false;
menu.addEventListener('click',() => {
  const open = !nav.classList.contains('visible');
  setOpen(open);
  if (open) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click',e => { if (!menu.contains(e.target)) setOpen(false); });
document.addEventListener('focusin',e => {
  if (!e.target.closest('header')) setOpen(false);
});
document.addEventListener('keydown',e => {
  if (e.key === 'Escape' && nav.classList.contains('visible')) { setOpen(false); menu.focus(); }
});
const sections = Array.from(nav.querySelectorAll('a'),a => [a,document.querySelector(a.hash)]);
function activeSection() {
  const limit = document.querySelector('header').offsetHeight + Math.min(140,innerHeight*.19);
  let current;
  for (const [a,section] of sections) if (section.getBoundingClientRect().top < limit) current = a;
  if (innerHeight+scrollY >= document.documentElement.scrollHeight-2) current = sections.at(-1)[0];
  for (const [a] of sections) {
    if (a === current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',activeSection,{passive:true});
window.addEventListener('resize',() => { setOpen(false);activeSection(); });
activeSection();

