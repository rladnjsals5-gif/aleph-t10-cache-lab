export const paper=`
<section class="publication">
  <div class="reader">
    <div class="pagebar"><button id="pdfPrev" type="button" disabled>← 이전</button><label><span class="sr">논문 쪽 선택</span><select id="pdfSelect" disabled>${Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1}쪽</option>`).join('')}</select> / 10</label><button id="pdfNext" disabled type="button">다음 →</button></div>
    <p id="pdfStatus" role="status">논문을 불러오는 중입니다.</p>
    <canvas id="pdfCanvas" hidden></canvas>
    <details><summary>이 쪽의 텍스트 읽기</summary><p id="pdfText"></p></details>
  </div>
  <div class="abstract">
    <h2>웹 캐시 교체 정책과 저장 항목 수 변화에 따른 모의 캐시 미스율 비교 연구</h2><p>NASA-HTTP 요청 데이터를 중심으로</p>
    <div class="actions"><a class="btn primary" href="assets/paper.pdf" download="T10_연구논문.pdf">PDF 다운로드 ↓</a><a class="btn" href="assets/paper.pdf" target="_blank" rel="noopener">원문 열기 ↗</a></div>
    <small>뷰어를 지원하지 않는 브라우저에서는 PDF를 내려받아 열 수 있습니다.</small>
    <h3>초록 요약</h3>
    <p>1995년 7월 NASA 웹 요청 1,232,281건을 네 조건으로 재생했습니다. FIFO 100칸에서 120칸으로 늘리면 미스율이 43.205%에서 39.654%로 낮아졌습니다. 100칸을 유지하고 LRU로 바꾸면 36.045%로 더 낮아졌습니다.</p>
    <h3>결론</h3>
    <p>같은 서버의 8월 960,569건에서도 순위가 같았습니다. 두 기간 모두 LRU 120칸의 미스율이 가장 낮았습니다. 실제 서버에서 얼마만큼 빨라지거나 비용이 줄어드는지는 추가 측정이 필요합니다.</p>
    <a class="inline" href="#references">참고문헌과 연구 한계 →</a>
  </div>
</section>`;
export async function startViewer(root){
  const get=id=>root.querySelector('#pdf'+id);
  const prev=get('Prev'),next=get('Next'),canvas=get('Canvas'),msg=get('Status'),picker=get('Select');
  function failed(){
    msg.className='';msg.textContent='이 환경에서는 미리보기를 열 수 없습니다. PDF 다운로드 또는 원문 열기를 이용하세요.';
    canvas.hidden=true;picker.disabled=prev.disabled=next.disabled=true;
  }
  try{
    const pdf=await import('../assets/vendor/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc=new URL('../assets/vendor/pdf.worker.min.mjs',import.meta.url).href;
    const doc=await pdf.getDocument({url:'assets/paper.pdf',isEvalSupported:false}).promise;
    if(!root.isConnected){await doc.destroy();return}
    const observer=new MutationObserver(()=>{if(!root.isConnected){observer.disconnect();doc.destroy()}});
    observer.observe(root.parentNode,{childList:true});
    async function render(n){
      picker.disabled=prev.disabled=next.disabled=true;
      try{
        const page=await doc.getPage(n);
        const v=page.getViewport({scale:2.4});
        canvas.width=Math.round(v.width);canvas.height=Math.round(v.height);
        await page.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;
        get('Text').textContent=(await page.getTextContent()).items.map(t=>t.str+(t.hasEOL?'\n':'')).join('');
        canvas.dataset.page=n;canvas.hidden=false;canvas.setAttribute('aria-label',`연구 논문 ${n}쪽`);
        msg.textContent=`전체 ${doc.numPages}쪽 중 ${n}쪽`;msg.className='sr';
        picker.value=n;picker.disabled=false;
        prev.disabled=n<=1;next.disabled=n>=doc.numPages;
      }catch{failed()}
    }
    picker.onchange=()=>render(Number(picker.value));
    prev.onclick=()=>render(Number(picker.value)-1);
    next.onclick=()=>render(Number(picker.value)+1);
    await render(1);
  }catch{failed()}
}

export const verify=`<section class="repro">
<div class="files"><a class="btn primary" href="assets/reproduce.zip" download>재현 코드와 익명 데이터 ↓</a><a class="btn" href="assets/results.zip" download>결과 CSV 7개 ↓</a><a class="btn" href="data/results.json" download>차트 데이터 JSON ↓</a></div>
<h2>내 컴퓨터에서 다시 계산하기</h2>
<ol><li>재현 ZIP을 새 폴더에 풀고 README.md와 scripts 폴더가 보이는 위치에서 터미널을 엽니다.</li><li>Python 3.10 이상에서 다음 명령을 실행합니다. 표준 라이브러리만 사용하며 인터넷 연결이 필요 없습니다.</li></ol>
<pre><code>python scripts/verify.py</code></pre>
<p>성공하면 다음 문구가 표시됩니다. 새로 생성한 표는 <code>reproduced</code> 폴더에서 확인할 수 있습니다.</p>
<pre class="success"><code>PASS T10: 7 CSV matched, 528/528 cross-checks</code></pre>
<p>파일 누락이나 값 불일치가 있으면 <code>FAIL T10</code> 뒤의 파일과 원인을 확인하세요. 이미 계산한 폴더와 충돌한다면 새 폴더에 다시 압축을 푸세요.</p>
<h2>기존 연구의 검증 기록</h2>
<p>실행 환경은 Linux x86_64, Python 3.12.16, zlib 1.3.2입니다. 원래의 연구용 Python 구현과 브라우저 실습용 JavaScript 구현은 분리했습니다.</p>
<dl class="checks">${[
  ['6 / 6','구현 단위 검사','적중 순서, 퇴출, 반복, 빈 입력, 예열 경계와 독립 구현 대조를 검사했습니다.'],
  ['6,558 / 6,558','요청열과 용량 조합','0~6개 요청과 1~3칸의 모든 조합을 FIFO·LRU별로 검사했습니다.'],
  ['528 / 528','월별·일별 교차검산','두 달과 평가일 42일에 각각 12개 조건을 적용해 독립 구현과 대조했습니다.'],
  ['7 / 7','결과 CSV 재현','요청 순서를 다시 재생해 만든 표와 보관한 표가 바이트 단위로 같았습니다.']
].map(([n,t,d])=>`<div><dt>${t}</dt><dd>${n}</dd><dd>${d}</dd></div>`).join('')}</dl>
<h2>공식 기준 51개에 대한 자체 검사</h2>
<p>기존 논문 제출 패키지의 검사 결과입니다. 웹사이트의 기능 검사와 교육기관의 승인 여부는 별도로 다룹니다.</p>
<div class="verdict">PASS 49개 <i>·</i> FAIL 0개 <i>·</i> 해당 없음 2개</div>
<p><strong>C30</strong>　고정한 실험 설계를 변경하지 않았습니다. 추가 요청별 비교는 탐색 분석으로 구분했습니다.</p>
<p><strong>C37</strong>　본분석 이후 가설을 수정하지 않았습니다.</p>
<p><strong>C51</strong>　원본은 공개 주소를 제출하지 않는 조건으로 검사했습니다. 웹사이트와 소스 주소의 비로그인 접근은 추가 검증 대상입니다.</p>
<h2>공개 자료와 원본 무결성</h2>
<p>공개용 묶음에는 서버 접속자와 URL 경로를 제외한 경로 번호 순서만 담았습니다. 요청의 반복 순서는 유지됩니다. 개인 제출문, 문서 편집본, 제출 증빙은 제외했습니다.</p>
<h3>원본 제출 ZIP · 4,665,229바이트</h3><code class="hash">SHA-256　93c2ae35b76d1ecd5c789714211d2aac6338acd5984a6e70cf577a8aeb852ae4</code>
<h3>공개용 재현 ZIP · 2,775,457바이트</h3><code class="hash">SHA-256　7d517ff28932a27cadb380dd15b98ae346d929301e83ce03b27362cedacb39dd</code>
</section>`;

