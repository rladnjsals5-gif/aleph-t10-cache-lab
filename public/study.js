'use strict';
// Published values from advice/summary.csv, with the original precision retained for the bars.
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
const controls = document.querySelector('.modes');
function show(mode) {
  const m = results[mode];
  for (const button of controls.children) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  txt('aiRatio', m.ai.toFixed(2) + '%');
  txt('humanRatio', m.human.toFixed(2) + '%');
  byId('barA').style.width = (m.ai / 40 * 100) + '%';
  byId('barH').style.width = (m.human / 40 * 100) + '%';
  txt('gap', signed(m.diff));
  txt('range', signed(m.lo) + ' ~ ' + signed(m.hi) + '%p');
  for (const id of ['finding','context','sample']) txt(id, m[id]);
}
for (const b of controls.children) b.addEventListener('click', () => show(b.dataset.mode));
controls.hidden = false;
const nav = byId('toc');
const menu = byId('menu');
function setOpen(open) {
  nav.classList.toggle('visible', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '목차 닫기' : '목차 열기');
}
menu.hidden = false;
menu.addEventListener('click', () => setOpen(!nav.classList.contains('visible')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setOpen(false); });
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setOpen(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('visible')) { setOpen(false); menu.focus(); }
});
const sections = Array.from(nav.querySelectorAll('a'), a => [a, document.querySelector(a.hash)]);
function activeSection() {
  const limit = document.querySelector('header').offsetHeight + window.innerHeight * 0.2;
  let current;
  for (const [a,s] of sections) if (s.getBoundingClientRect().top < limit) current = a;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = sections[sections.length - 1][0];
  for (const [a] of sections) {
    if (a === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', activeSection, {passive:true});
window.addEventListener('resize', activeSection);
activeSection();
