import {notes} from './notes.js';
import {renderLab} from './lab.js';
import {renderPlots} from './plots.js';
import {paper,verify,startViewer} from './documents.js';

const icons={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  diagonal:'M6 18 18 6M6 6h12v12',
  chart:'M4 20V9m7 11V4m7 16v-7',
  lab:'M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
  paper:'M13 2H5v20h14V8l-6-6Zm0 0v6h6M9 12h6m-6 4h6',
  data:'M4 6c0-5 16-5 16 0S4 11 4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
  calendar:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2ZM3 10h18M8 2v5m8-5v5M7 14h1m4 0h1m4 0h.3M7 17h1m4 0h1',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  check:'M21 12a9 9 0 1 1-5-8M8 11l4 4 9-10',
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 11v5m0-9v.4',
};
const icon=id=>`<svg aria-hidden="true" class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
const fmt=n=>n.toLocaleString('ko-KR');
const navigation={
  home:['연구소 홈'],
  background:['연구 배경','연구 배경 및 가설','연구 질문','저장 공간이 부족할 때 어떤 자료를 먼저 비울지 정하는 기준을 교체 정책이라고 합니다.'],
  design:['실험 설계','실험 설계','실험 방법','같은 요청을 같은 순서로 처리하면서 어떤 자료를 먼저 비울지와 몇 개까지 저장할지만 바꿨습니다.'],
  results:['연구 결과','연구 결과','분석과 해석','7월 기록으로 가설을 검증한 뒤, 같은 서버의 8월 기록에서도 결과가 같은지 확인했습니다.'],
  lab:['캐시 실험실','캐시 실험실','직접 해 보기','가상의 웹 요청을 한 건씩 처리하면서 어떤 자료가 캐시에 남는지 비교해 보세요. 실습 결과는 연구 수치에 반영되지 않습니다.'],
  paper:['연구 논문','연구 논문','논문 원문','김원민  ·  에스케이텔레콤 알레프  ·  2026년 12월 12일  ·  10쪽'],
  verify:['재현 및 검증','재현 및 검증','결과 다시 확인하기','연구에 사용한 요청을 같은 순서로 다시 처리하고, 계산한 값이 논문의 결과와 일치하는지 확인합니다.'],
  references:['참고문헌','참고문헌과 연구 한계','자료 출처','선행 연구에서 가져온 관점과 이번 모의실험에서 직접 확인한 결과를 구분했습니다.'],
  future:['최종 B','최종 B 개발 방향','후속 연구 계획','내 서버의 요청 기록에서도 같은 결론이 나올까요?']
};
const $=q=>document.querySelector(q);
const main=$('main'),nav=$('#nav'),menu=$('#menu');
nav.innerHTML=Object.entries(navigation).map(([k,v])=>`<a href="#${k}">${v[0]}</a>`).join('');
function toggle(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
}
menu.onclick=()=>{toggle(!nav.classList.contains('open'));if(nav.classList.contains('open'))nav.querySelector('a').focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggle(false)});
$('.skip').onclick=e=>{e.preventDefault();main.focus()};
const dataReady=fetch('data/results.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(()=>null);
let month='1995-07';
const periods={'1995-07':'7월 본분석','1995-08':'8월 재확인'};
const variants=['A','B','C','D'];
function hero(data){
  const total=data.전체결과.filter(x=>x.capacity===100&&x.policy==='FIFO').reduce((acc,x)=>acc+x.requests,0);
  const days=new Set(data.날짜별결과.map(x=>x.date)).size;
  const stats=[['data','분석 대상 요청',fmt(total),'건'],['calendar','평가 기간',days,'일'],['grid','주요 실험 조건',variants.length,'종'],['check','모의실험 결과','가설 지지','']];
  return `<section class="hero">
    <div class="hero-copy"><div class="kicker">알레프 개인과제 10 <span>/</span> <b>네트워크 성능 연구</b></div>
      <h1>더 많은 공간인가,<br><em>더 효율적인 정책인가.</em></h1>
      <p>웹 캐시는 요청한 자료를 잠시 보관하는 공간입니다.<br class="wide"> 미국 항공우주국의 웹 요청 기록으로 교체 방식과 칸 수의 효과를 비교했습니다.</p>
      <div class="actions"><a class="btn primary" href="#results">연구 결과 확인 ${icon('arrow')}</a><a class="btn" href="#lab">${icon('lab')} 캐시 실험실</a><a class="btn plain" href="#paper">${icon('paper')} 논문 보기</a></div>
    </div>
    <img class="chip" src="assets/cache.svg" width="800" height="530" fetchpriority="high" alt="저장 순서와 사용 순서를 비교한 3단 캐시 그림">
  </section>
  <dl class="overview">${stats.map(([ic,label,n,u])=>`<div><dt>${icon(ic)}${label}</dt><dd>${n}${u?`<span>${u}</span>`:''}</dd><dd class="stat-note">${{data:'1995년 미국 항공우주국 기록',calendar:'7월 본분석 · 8월 재확인',grid:'교체 방식 2종 × 칸 수 2종',check:'이 실험의 조건에 한정'}[ic]}</dd></div>`).join('')}</dl>`
}
function chartFrame(isHome){
  return `<section class="summary ${isHome?'homeblock':''}">
    <div class="sectionhead"><h2>${isHome?'핵심 연구 결과':'네 가지 조건 비교'}</h2>
    <div class="segment" role="group" aria-label="평가 기간">${Object.entries(periods).map(([id,t])=>`<button type="button" data-month="${id}" aria-pressed="${id===month}">${t}</button>`).join('')}</div></div>
    <div id="chart"></div></section>${isHome?'':'<div id="plots"></div>'}`;
}
function display(data,isHome){
  const rows=data.전체결과.filter(r=>r.month===month);
  const [a,b,c,d]=rows;
  const diffs=data.조건별차이.filter(r=>r.month===month);
  const diff=id=>diffs.find(r=>r.contrast===id);
  const compare=diff('B-C');
  const pairs=data.요청별대조.filter(r=>r.date.startsWith(month)&&r.reference==='B');
  const sum=key=>pairs.reduce((s,r)=>s+r[key],0);
  const when=month==='1995-07'?'7월 7일~27일':'8월 5일~25일';
  const policy=diff('A-C'),space=diff('A-B');
  const rowMarkup=rows.map((r,i)=>`<tr data-series="${variants[i]}">
    <th scope="row"><span>${variants[i]}</span> ${r.policy} ${r.capacity}칸</th>
    <td class="rail" aria-hidden="true"><div><i style="width:${r.miss_pct*2}%"></i></div></td>
    <td class="miss-value">${r.miss_pct.toFixed(3)}%</td>
    </tr>`).join('');
  $('#chart').innerHTML=`<div class="chart-box">
  <div class="bars"><div class="chart-title"><h3>조건별 모의 미스율</h3><span>낮을수록 유리</span></div>
  <div class="read-chart"><strong>미스율</strong>은 전체 요청 중 원하는 자료가 캐시에 없었던 비율입니다.</div>
  <dl class="policy-key">
    <div><dt>FIFO</dt><dd>먼저 저장한 자료부터 비웁니다.</dd></div>
    <div><dt>LRU</dt><dd>사용한 지 가장 오래된 자료부터 비웁니다.</dd></div>
  </dl>
  <table><caption class="sr">${periods[month]} 조건별 모의 미스율</caption><tbody>${rowMarkup}</tbody></table>
  <div class="axis" aria-hidden="true"><span>0%</span><span>10%</span><span>20%</span><span>30%</span><span>40%</span><span>50%</span></div>
  <p>1995년 ${when} <i>·</i> ${fmt(a.requests)}건 <i>·</i> 캐시를 미리 채운 전날은 집계에서 제외</p></div>
  <div class="finding" aria-live="polite"><div class="metatag">${periods[month]} <b>·</b> FIFO 120칸 대비 LRU 100칸</div>
    <h3><span id="decrease">${fmt(compare.miss_difference)}</span>건 감소</h3>
    <p>저장 칸이 20개 적어도 요청 1만 건당 자료를 찾지 못한 횟수가 약 <strong id="per10k">${Math.round(compare.per_10000)}</strong>회 줄었습니다. 미스율은 <strong>${compare.gap_pp.toFixed(3)}%p</strong> 낮아졌습니다. <span class="point-unit">%p는 두 비율의 차이를 나타내는 퍼센트포인트입니다.</span></p>
    <p class="reverse">반대로 <strong>FIFO 120칸에서만 자료를 찾은</strong> 요청도 <strong id="opposite">${fmt(sum('only_reference_hit'))}</strong>건이었습니다. 네 조건 중 미스율이 가장 낮은 조건은 LRU 120칸(${d.miss_pct.toFixed(3)}%)입니다.</p>
  </div></div>
  <div class="scope">${icon('info')}<span>가설은 이 데이터와 모의실험 조건에서 지지됐습니다. 실제 서버 응답 시간과 운영 비용은 측정하지 않았습니다.</span></div>
  ${isHome?`<div class="nextline"><a href="#design">실험 설계 살펴보기 ${icon('arrow')}</a><a href="#results">전체 그래프와 분석 보기 ${icon('arrow')}</a></div>`:`
    <section class="effects"><h2>교체 방식과 칸 수, 무엇을 바꿀 때 미스가 더 줄었을까?</h2>
    <p>기준 조건인 FIFO 100칸에서는 요청한 자료가 캐시에 없는 경우가 ${fmt(a.misses)}건이었습니다. 한 번에 한 가지 조건만 바꿔 비교했습니다.</p>
    ${[[policy,'정책 변경','A → C','LRU 100칸','policy-diff'],[space,'칸 수 20% 증가','A → B','FIFO 120칸','capacity-diff']].map(([v,n,key,to,id])=>`<div class="effect"><div>${n} <span>${key} · ${to}</span></div><div class="effectrail"><b style="width:${v.miss_difference/1000}%"></b></div><div><strong id="${id}">${fmt(v.miss_difference)}</strong>건 감소 <span>${v.gap_pp.toFixed(3)}%p</span></div></div>`).join('')}
    <p>LRU 100칸에서만 적중한 요청은 ${fmt(sum('only_C_hit'))}건, FIFO 120칸에서만 적중한 요청은 ${fmt(sum('only_reference_hit'))}건이었습니다. 두 값의 차이인 ${fmt(b.misses-c.misses)}건만큼 LRU 100칸에서 미스가 더 적었습니다.</p>
    </section>`}`;
  if(!isHome)renderPlots($('#plots'),data,month);
  document.querySelectorAll('[data-month]').forEach(btn=>{
    btn.setAttribute('aria-pressed',String(btn.dataset.month===month));
    btn.onclick=()=>{if(month!==btn.dataset.month){month=btn.dataset.month;display(data,isHome)}}
  })
}
let renderId=0;
async function route(){
  const thisRender=++renderId;
  const key=location.hash.slice(1);
  const id=Object.hasOwn(navigation,key)?key:'home';
  const [,title,num,lead]=navigation[id];
  toggle(false);
  for(const item of nav.children){
    if(item.hash==='#'+id)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current')
  }
  document.title=(title?title+' · ':'')+'웹 캐시 연구소 · 김원민';
  const home=id==='home';
  main.className='wrap '+(home?'landing':'subpage');
  const heading=home?'':`<div class="pageintro"><div class="kicker">${num}</div><h1>${title}</h1><p>${lead}</p></div>`;
  main.innerHTML=heading;
  if(!home)main.focus({preventScroll:true});
  scrollTo(0,0);
  if(home||id==='results'){
    const data=await dataReady;
    if(thisRender!==renderId)return;
    if(!data){main.insertAdjacentHTML('beforeend','<p role="alert">연구 데이터를 불러오지 못했습니다. 새로고침하거나 <a href="assets/paper.pdf">논문 원문</a>을 확인하세요.</p>');return}
    main.innerHTML=(home?hero(data):heading)+chartFrame(home);
    display(data,home);
    if(!home)main.insertAdjacentHTML('beforeend','<div class="nextline"><a href="#references">연구의 한계와 근거 →</a><a href="#verify">결과표와 재현 코드 →</a></div>');
  }else{
    const view=document.createElement('div');
    main.append(view);
    if(id==='lab')renderLab(view);
    else if(id==='paper'){view.innerHTML=paper;startViewer(view)}
    else view.innerHTML=id==='verify'?verify:notes[id];
  }
}
window.addEventListener('hashchange',route);
route();

