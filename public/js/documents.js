export const paper=`
<section class="publication">
  <div class="reader">
    <div class="pagebar"><button id="pdfPrev" type="button" disabled>← 이전</button><label><span class="sr">논문 쪽 선택</span><select id="pdfSelect" disabled>${Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1}쪽</option>`).join('')}</select> / 10</label><button id="pdfNext" disabled type="button">다음 →</button></div>
    <p id="pdfStatus" role="status">논문을 불러오는 중입니다.</p>
    <canvas id="pdfCanvas" hidden></canvas>
    <details><summary>현재 쪽의 본문 읽기</summary><p id="pdfText"></p></details>
  </div>
  <div class="abstract">
    <h2>웹 캐시 교체 정책과 저장 항목 수 변화에 따른 모의 캐시 미스율 비교 연구</h2><p>NASA-HTTP 요청 데이터를 중심으로</p>
    <div class="actions"><a class="btn primary" href="assets/paper.pdf" download="T10_연구논문.pdf">논문 내려받기(PDF) ↓</a><a class="btn" href="assets/paper.pdf" target="_blank" rel="noopener">원문 열기 ↗</a></div>
    <small>미리보기가 열리지 않으면 원문 서식을 그대로 담은 PDF 문서를 내려받으세요.</small>
    <h3>연구 요약</h3>
    <p>1995년 7월 미국 항공우주국(NASA)의 웹 요청 1,232,281건을 네 조건에서 같은 순서로 재생했습니다. 요청한 항목이 캐시(임시 저장 공간)에 없는 경우를 ‘미스’라고 합니다. 전체 요청 중 미스가 차지하는 비율이 미스율입니다.</p>
    <p>먼저 저장한 항목부터 빼는 FIFO 방식에서 100칸을 120칸으로 늘리자 미스율이 43.205%에서 39.654%로 낮아졌습니다. 100칸을 유지하고 마지막으로 쓴 지 가장 오래된 항목부터 빼는 LRU 방식으로 바꾸자 미스율은 36.045%까지 낮아졌습니다.</p>
    <h3>결론</h3>
    <p>같은 서버의 8월 960,569건에서도 순위가 같았습니다. 두 기간 모두 LRU 120칸의 미스율이 가장 낮았습니다. 실제 서버에서 얼마만큼 빨라지거나 비용이 줄어드는지는 추가 측정이 필요합니다.</p>
    <a class="inline" href="#references">참고문헌과 연구 한계 →</a>
  </div>
</section>`;
export async function startViewer(root){
  const get=id=>root.querySelector('#pdf'+id);
  const prev=get('Prev'),next=get('Next'),canvas=get('Canvas'),msg=get('Status'),picker=get('Select');
  function failed(){
    msg.className='';msg.textContent='미리보기를 열 수 없습니다. ‘논문 내려받기(PDF)’ 또는 ‘원문 열기’를 선택하세요.';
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
<div class="files"><a class="btn primary" href="assets/reproduce.zip" download>재현 코드와 익명 자료(ZIP) ↓</a><a class="btn" href="assets/results.zip" download>결과표 7개(CSV 묶음) ↓</a><a class="btn" href="data/results.json" download>그래프 자료(JSON) ↓</a></div>
<p>ZIP은 여러 파일을 하나로 압축한 형식입니다. 결과표는 값을 쉼표로 구분한 CSV 파일로, 그래프 자료는 항목 이름과 값을 짝지어 저장한 JSON 파일로 제공합니다.</p>
<h2>내 컴퓨터에서 다시 계산하기</h2>
<ol><li>‘재현 코드와 익명 자료’를 내려받아 새 폴더에 압축을 풉니다.</li><li><code>README.md</code> 파일과 <code>scripts</code> 폴더가 보이는 위치에서 터미널(명령 입력 창)을 엽니다.</li><li>프로그래밍 언어인 파이썬(Python) 3.10 이상이 설치된 상태에서 아래 명령을 실행합니다. 파이썬에 기본으로 포함된 기능만 사용하므로 인터넷 연결은 필요 없습니다.</li></ol>
<pre><code>python scripts/verify.py</code></pre>
<p>마지막 줄에 아래 문구가 나오면 검증을 통과한 것입니다(PASS). 결과표 7개가 원본과 일치하고 별도로 계산한 528개 결과도 모두 일치했다는 뜻입니다. 새로 만든 표는 <code>reproduced</code> 폴더에 저장됩니다.</p>
<pre class="success"><code>PASS T10: 7 CSV matched, 528/528 cross-checks</code></pre>
<p>검증에 실패하면(FAIL) <code>FAIL T10</code> 뒤에 표시되는 원인을 확인하세요. 파일이 없거나 값이 다를 수 있습니다. 기존 결과 파일과 충돌하면 새 폴더에 다시 압축을 푸세요.</p>
<h2>기존 연구의 검증 기록</h2>
<p>연구용 파이썬 코드와 브라우저 실습용 자바스크립트(JavaScript) 코드는 따로 작성했습니다. 연구 코드는 64비트 리눅스(Linux x86_64)에서 Python 3.12.16과 압축 라이브러리 zlib 1.3.2로 실행했습니다.</p>
<dl class="checks">${[
  ['6 / 6','단위 검사','캐시의 동작을 하나씩 확인했습니다. 같은 요청을 반복할 때와 예열(측정 전 캐시 채우기)을 마치고 집계를 시작할 때도 검사했습니다.'],
  ['6,558 / 6,558','요청 순서와 저장 칸 수','세 항목으로 만든 0~6개 요청과 1~3칸의 모든 조합을 검사했습니다. FIFO는 먼저 저장한 항목을, LRU는 마지막으로 쓴 지 가장 오래된 항목을 먼저 뺍니다.'],
  ['528 / 528','월별·일별 교차 검산','두 달의 월별 결과와 42일의 일별 결과를 각각 12개 조건에서 별도로 작성한 코드로 다시 계산해 대조했습니다.'],
  ['7 / 7','결과표 재현','요청을 같은 순서로 다시 처리해 만든 CSV 파일 7개가 보관한 파일과 한 바이트도 다르지 않았습니다.']
].map(([n,t,d])=>`<div><dt>${t}</dt><dd>${n}</dd><dd>${d}</dd></div>`).join('')}</dl>
<h2>공식 기준 51개에 대한 자체 검사</h2>
<p>논문 제출 자료를 자체 검사한 결과입니다. 웹사이트 기능 검사와 교육기관의 승인 여부는 별도로 확인합니다. 아래에서 C로 시작하는 번호는 공식 검사 항목을 가리킵니다.</p>
<div class="verdict">통과 49개 <i>·</i> 실패 0개 <i>·</i> 해당 없음 2개</div>
<p><strong>C30</strong>　고정한 실험 설계를 변경하지 않았습니다. 추가 요청별 비교는 탐색 분석으로 구분했습니다.</p>
<p><strong>C37</strong>　본분석 이후 가설을 수정하지 않았습니다.</p>
<p><strong>C51</strong>　원본은 공개 주소를 제출하지 않는 조건으로 검사했습니다. 로그인 없이 웹사이트와 소스 코드에 접근할 수 있는지는 별도로 확인해야 합니다.</p>
<h2>공개 자료와 파일 무결성 확인</h2>
<p>공개한 요청 기록에는 접속자 정보와 실제 웹 주소 경로를 빼고 경로별 번호만 담았습니다. 같은 경로를 반복해서 요청한 순서는 그대로 유지했습니다. 개인 제출문, 문서 편집본, 제출 증빙은 제외했습니다.</p>
<p>파일 무결성은 파일 내용이 바뀌지 않았다는 뜻입니다. SHA-256은 파일 내용으로 확인값(해시)을 계산하는 방식입니다. 재현 자료를 내려받았다면 ‘공개용 재현 ZIP’의 값과 비교하세요.</p>
<h3>원본 제출 ZIP · 4,665,229바이트</h3><code class="hash">SHA-256　93c2ae35b76d1ecd5c789714211d2aac6338acd5984a6e70cf577a8aeb852ae4</code>
<h3>공개용 재현 ZIP · 2,775,457바이트</h3><code class="hash">SHA-256　7d517ff28932a27cadb380dd15b98ae346d929301e83ce03b27362cedacb39dd</code>
</section>`;

