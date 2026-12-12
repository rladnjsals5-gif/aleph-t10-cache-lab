// 출전: T10 연구 패키지의 research 문서, 논문 표 1·2 및 참고문헌 [1]~[4].
const candidates = [
  ['웹 캐시 교체 규칙', '88.3', '같은 수의 경로를 저장할 때 LRU가 FIFO보다 미스를 줄일까?', '같은 기록을 반복 재생해 결과를 검산할 수 있다. 정책 변경과 20% 증설을 직접 비교할 수 있다.'],
  ['서버 로그 백업과 압축', '88.0', '회선 속도에 따라 gzip 압축이 백업 시간에 미치는 영향이 달라질까?', '압축 시간은 측정할 수 있지만 전송 시간은 가정한 회선 속도에 의존한다.'],
  ['로그 검색용 인덱스', '85.0', 'SQLite 시각 인덱스가 조회는 앞당기고 저장은 늦출까?', '디스크와 캐시 상태, 실행 순서에 따라 측정 시간이 달라져 재현하기 어렵다.'],
  ['장애 알림과 오경보', '82.7', '최근 세 번 중 두 번 실패할 때 알리면 오경보가 줄어들까?', '장애 시나리오에 민감하고 경보 지연과 놓친 장애까지 확인해야 한다.'],
  ['CPU 이상 경보', '80.3', '탐지율이 같을 때 이동 기준선이 고정 기준선보다 오경보를 줄일까?', '이상 구간의 표시가 경보 기준과 일치하는지 확인하고 기준 조정 기간을 분리해야 한다.'],
  ['웹 게임 이미지 형식', '77.7', 'T02의 PNG를 무손실 WebP로 바꾸면 총용량이 줄어들까?', '실제 화면 표시 시간을 비교하려면 렌더링 환경과 브라우저 캐시를 통제해야 한다.'],
  ['네트워크 재시도 간격', '77.0', '재시도 간격을 늘리면 복구 직후 1초간 요청이 줄어들까?', '장애 길이와 첫 요청 시점에 민감하다. 재시도로 인한 복구 지연도 고려해야 한다.'],
  ['서울 공공자전거 수요', '75.3', '직전 시간과 전주 같은 시간의 대여량을 함께 쓰면 예측 오차가 줄어들까?', '날씨와 휴일에 따른 오차가 크고 인프라 운영이라는 관심 분야와 거리가 있다.'],
  ['로그 화면 구성과 판단 시간', '62.0', '같은 유형의 로그를 묶어 보여 주면 원인을 더 빨리 찾을까?', '숙련도와 학습 효과를 통제하면서 충분한 참가자를 모집하기 어렵다.'],
  ['학습 순서와 완료 건수', '48.0', '할 일의 순서를 조정한 날에 더 많은 과제를 끝낼까?', '개인 기록이 짧고 매일 과제량과 난이도가 달라 순서의 효과를 가리기 어렵다.']
];

const candidateRows = candidates.map(([title, score, question, reason], i) => `
  <li>
    <div class="n-topic"><strong>${title}</strong><span>${i === 0 ? '선정' : '보류'} · ${score}점</span></div>
    <p>${question}</p>
    <p>${reason}</p>
  </li>`).join('');

const archive = 'https://ita.ee.lbl.gov/html/contrib/NASA-HTTP.html';
const mirror = 'https://github.com/greymd/NASA-HTTP/tree/71a2181bdcebd95d2c1b39046d29e49d9774ce17';
const external = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`;

const background = `
<div class="notes">
  <section class="n-split">
    <div class="n-copy">
      <h2>캐시가 가득 차면 무엇을 비울까?</h2>
      <p>웹 캐시는 같은 파일을 다시 요청할 때 바로 꺼내 쓸 수 있도록 잠시 보관하는 공간이다. 요청한 경로가 캐시에 있으면 <strong>적중(Hit)</strong>, 없으면 <strong>미스(Miss)</strong>로 센다. 빈칸이 없을 때 새 경로를 넣으려면 하나를 비워야 한다.</p>
      <dl class="n-terms">
        <div><dt>FIFO <small>First In, First Out</small></dt><dd>가장 먼저 넣은 경로를 비운다. 중간에 다시 사용해도 순서는 그대로다.</dd></div>
        <div><dt>LRU <small>Least Recently Used</small></dt><dd>마지막으로 사용한 지 가장 오래된 경로를 비운다. 적중한 경로는 교체 순서의 맨 뒤로 보낸다.</dd></div>
      </dl>
    </div>
    <figure class="n-trace">
      <figcaption>두 칸짜리 캐시에 A → B → A → C를 요청하면</figcaption>
      <table aria-label="경로 A, B, A, C 요청 직후의 캐시 상태. 각 묶음의 왼쪽이 먼저 교체할 경로다.">
        <thead><tr><th scope="col">요청</th><th scope="col">A</th><th scope="col">B</th><th scope="col">A</th><th scope="col">C</th></tr></thead>
        <tbody>
          <tr><th scope="row">FIFO</th><td><span>A</span><span>–</span></td><td><span>A</span><span>B</span></td><td><span>A</span><span>B</span></td><td><span>B</span><span>C</span></td></tr>
          <tr><th scope="row">LRU</th><td><span>A</span><span>–</span></td><td><span>A</span><span>B</span></td><td><span>B</span><span>A</span></td><td><span>A</span><span>C</span></td></tr>
        </tbody>
      </table>
      <p class="n-foot">각 묶음은 요청 직후의 두 칸이다. 왼쪽부터 교체하며 ‘–’는 빈칸이다.</p>
      <p>세 번째 요청에서 A를 다시 쓴다. C가 들어오면 FIFO는 A를, LRU는 B를 비운다. 다음 요청이 <strong>A라면 LRU만</strong>, <strong>B라면 FIFO만</strong> 적중한다.</p>
      <a class="n-link" href="#lab">두 정책을 직접 비교하기 <span aria-hidden="true">→</span></a>
    </figure>
  </section>

  <section class="n-statement">
    <h2>연구 가설 H1</h2>
    <blockquote>1995년 7월 7~27일 NASA 웹 요청을 순서대로 재생할 때, 100칸 LRU의 전체 모의 미스율은 100칸 FIFO와 120칸 FIFO의 미스율보다 모두 낮을 것이다.</blockquote>
    <p><strong>반증 기준</strong>　7월 전체의 평가 요청 수가 같으므로 반올림 전 미스 건수를 비교한다. 100칸 LRU가 두 FIFO 조건 중 하나라도 동률이거나 미스가 많으면 가설을 지지하지 않는다. 100칸 FIFO만 이긴다면 정책 변경의 효과는 관찰되지만 20% 증설보다 낫다고 판단할 수 없다.</p>
  </section>

  <section>
    <h2>열 가지 후보에서 웹 캐시를 고른 이유</h2>
    <p>관심 분야는 네트워크와 클라우드 인프라 운영이다. 운영자가 캐시를 늘릴지, 교체 규칙을 바꿀지 결정할 때 두 선택을 같은 기록으로 비교할 수 있다는 점이 선택의 근거였다. 장비 속도나 회선 성능을 가정할 필요도 없었다.</p>
    <p>AI가 제안한 열 가지 주제 중 김원민이 웹 캐시를 선택했다. 첫 가설은 같은 칸 수에서 두 정책의 미스율을 비교하는 것이었다. 이후 AI와 가설을 다듬으면서 FIFO를 유지하고 칸 수만 20% 늘리는 대안을 추가했다.</p>
    <div class="n-candidates">
      <div class="n-head" aria-hidden="true"><span>후보와 1차 평균</span><span>처음 검토한 질문</span><span>선정·보류 이유</span></div>
      <ol>${candidateRows}</ol>
    </div>
    <p class="n-foot">점수는 연구 방법, 인프라 실무, 재현성의 세 관점에서 AI가 평가한 기획안의 평균이다. 웹 캐시 설계를 보완한 뒤의 2차 평균은 93.7점이다. 두 점수 모두 과제 성적이나 실험 결과와는 무관하다.</p>
    <a class="n-link" href="#design">네 가지 실험 조건 살펴보기 <span aria-hidden="true">→</span></a>
  </section>
</div>`;

const design = `
<div class="notes">
  <section class="n-split">
    <div class="n-copy">
      <h2>교체 정책과 저장 칸 수</h2>
      <p>독립변수는 <strong>교체 정책</strong>과 <strong>최대 저장 항목 수</strong>다. 기준 A에서 칸 수만 늘린 B와 정책만 바꾼 C를 비교하면, 한 가지만 바꿀 때 어느 선택이 미스를 더 줄이는지 알 수 있다.</p>
      <p>캐시 한 칸에는 경로 하나를 넣는다. 100칸에서 120칸으로 늘리면 서로 다른 경로를 20개 더 보관할 수 있다. 실제 메모리 사용량이 20% 늘어난다는 뜻은 아니다.</p>
    </div>
    <figure class="n-matrix">
      <table aria-label="정책 두 가지와 저장 한도 두 가지에 따른 네 실험 조건">
        <thead><tr><th scope="col">교체 정책</th><th scope="col">100칸</th><th scope="col">120칸</th></tr></thead>
        <tbody>
          <tr><th scope="row">FIFO</th><td><b>A</b>기준</td><td><b>B</b>20% 증설</td></tr>
          <tr><th scope="row">LRU</th><td class="n-focus"><b>C</b>정책 변경</td><td><b>D</b>둘 다 변경</td></tr>
        </tbody>
      </table>
      <figcaption>7월에 C의 미스 수가 A와 B보다 각각 적어야 H1을 지지한다. D는 두 가지를 함께 바꿨을 때의 비교용이다.</figcaption>
    </figure>
  </section>

  <section>
    <h2>하루 예열 후 21일씩 평가</h2>
    <p>1995년 NASA 케네디우주센터 웹 서버의 기록을 사용했다. 7월 기록은 28일 중간에 끝나고 8월 1일 오후부터 3일 새벽까지는 공백이 있다. 이 구간을 피해 <strong>7월은 본분석</strong>, <strong>8월은 같은 서버의 다른 기간에서 재확인</strong>하는 데 썼다.</p>
    <table class="n-periods" aria-label="1995년 7월 본분석과 8월 재확인의 요청 수. 예열용 요청은 평가에서 제외한다.">
      <thead><tr><th scope="col">선별 단계</th><th scope="col">7월 본분석</th><th scope="col">8월 재확인</th></tr></thead>
      <tbody>
        <tr><th scope="row">시각이 있는 요청</th><td>1,891,714</td><td>1,569,898</td></tr>
        <tr><th scope="row">기간 내 요청</th><td>1,485,003</td><td>1,135,833</td></tr>
        <tr><th scope="row">필터 통과</th><td>1,323,217</td><td>1,014,471</td></tr>
        <tr><th scope="row">예열 1일</th><td><small>7월 6일</small>90,936</td><td><small>8월 4일</small>53,902</td></tr>
        <tr><th scope="row">평가 21일</th><td><small>7월 7~27일</small>1,232,281</td><td><small>8월 5~25일</small>960,569</td></tr>
      </tbody>
    </table>
    <p class="n-foot">단위는 요청 건수다. 필터를 통과한 2,337,688건에서 예열 144,838건을 빼면 평가 요청은 총 2,192,850건이다. 가설 판정에 두 기간의 건수를 합산하지 않는다.</p>
    <p class="n-sources">${external(archive, 'NASA-HTTP 자료 설명')}${external(mirror, '분석에 사용한 공개 복제본')}<span>접근일 2026. 12. 12.</span></p>
  </section>

  <section class="n-aside">
    <h2>모든 조건에서 <br>같게 유지한 것</h2>
    <dl class="n-rows">
      <div><dt>시각과 순서</dt><dd>서버 현지 시각(UTC−04:00)으로 날짜를 정했다. 같은 초의 요청도 원본 파일에 기록된 순서를 유지했다. 7월 파일 끝에 남은 시각 없는 8바이트 조각은 제외했다.</dd></div>
      <div><dt>요청 필터</dt><dd>GET 요청 중 상태 코드가 200이고 응답 바이트가 숫자인 행을 남겼다. 경로는 /로 시작하고 공백, 큰따옴표, ? 또는 #이 없어야 한다. HTTP 버전은 생략하거나 HTTP/숫자.숫자 형식인 경우만 허용했다.</dd></div>
      <div><dt>익명화</dt><dd>매월 처음 등장한 경로부터 0, 1, 2 순서로 번호를 붙였다. 같은 경로에 같은 번호를 줬다. 접속자 주소, 호스트명과 경로 원문은 분석 파일에서 제외했다.</dd></div>
      <div><dt>초기화와 예열</dt><dd>각 월의 첫 실험일에만 빈 캐시로 시작했다. 예열일에 캐시를 채우고 그날의 적중과 미스는 평가에서 뺐다. 이후 자정에도 상태를 유지했다.</dd></div>
      <div><dt>삽입과 교체</dt><dd>미스가 나면 요청한 경로를 넣었다. 캐시가 가득 찼을 때만 해당 정책에 따라 경로 하나를 먼저 비웠다.</dd></div>
    </dl>
  </section>

  <section>
    <h2>종속변수와 계산식</h2>
    <p>각 기간의 전체 평가 요청 수를 <strong>N</strong>, 미스 수를 <strong>M</strong>으로 둔다. X는 C와 비교할 조건이다. 일별 비율의 단순 평균 대신 기간 전체 건수로 계산한다.</p>
    <dl class="n-formulas">
      <div><dt>미스율 <small>%</small></dt><dd>100 × M / N</dd></div>
      <div><dt>적중률 <small>%</small></dt><dd>100 × (N − M) / N</dd></div>
      <div><dt>C로 바꿀 때 미스 감소 <small>건 / 1만 건</small></dt><dd>10,000 × (M<sub>X</sub> − M<sub>C</sub>) / N</dd></div>
    </dl>
    <p class="n-foot">미스율 차이의 단위는 퍼센트포인트(%p)다. 미스 감소량이 양수면 C에서 미스가 더 적고, 음수면 더 많다.</p>
  </section>

  <section class="n-aside">
    <h2>검증과 보조 분석</h2>
    <div class="n-copy">
      <p>가설과 설계를 본분석 전에 확정했고 이후 바꾸지 않았다. 평가와 예열에 쓰지 않은 7월 1일 요청 57,670건으로 예비 실행했다. 짧은 요청열 1,093개에 두 정책과 세 용량을 적용한 6,558개 조합에서 참조 구현과 결과가 일치했다.</p>
      <p>본분석 후 별도 계산 방식으로 월별 24행과 일별 504행을 검산했다. 같은 입력을 다시 계산한 횟수는 표본 수에 더하지 않았다.</p>
      <p>50·60칸과 200·240칸은 용량을 달리해 결과의 방향을 확인했다. 날짜별 승패와 개별 요청의 적중 여부도 별도로 살폈다. 이 결과와 8월 자료는 H1 판정에서 제외했다.</p>
      <p class="n-sources"><a href="#results">실험 결과 보기 →</a><a href="#verify">검산 절차 보기 →</a></p>
    </div>
  </section>
</div>`;

const sources = [
  {
    title: 'Internet Web Servers: Workload Characterization and Performance Implications',
    authors: 'Martin F. Arlitt, Carey L. Williamson (1997)',
    venue: 'IEEE/ACM Transactions on Networking, 5(5), 631–645 · DOI 10.1109/90.649565',
    finding: 'NASA를 포함한 웹 서버 6곳에서 일부 문서에 요청이 집중됐다. 하루에 자주 등장하는 것과 짧은 간격으로 다시 요청되는 것은 서로 다른 특성이다.',
    use: 'LRU는 재사용 시점에 따라 결과가 달라질 수 있어 원래 요청 순서를 보존했다. 상위 10개 경로의 요청 비중과 하루 한 번만 나온 경로의 비율은 보조 지표로 썼다.',
    check: '워털루대 공개본의 표 II·V와 그림 4·5를 확인하고 저자, 연도, 쪽수와 DOI를 dblp 서지와 대조했다.',
    links: [
      ['https://cs.uwaterloo.ca/~brecht/courses/856-Internet-Server-Performance-2003/readings-new/arlitt97.pdf', '논문 PDF'],
    ]
  },
  {
    title: "It's Time to Revisit LRU vs. FIFO",
    authors: 'Ohad Eytan, Danny Harnik, Effi Ofer, Roy Friedman, Ronen Kat (2020)',
    venue: '12th USENIX Workshop on Hot Topics in Storage and File Systems (HotStorage 20), USENIX Association',
    finding: '저장소 요청 기록과 캐시 크기에 따라 FIFO와 LRU의 적중 수가 같거나 순위가 바뀌었다. 순서 갱신 비용까지 고려하면 FIFO가 유리한 조건도 있었다.',
    use: '같은 요청에 두 정책을 적용하고 저장 한도를 바꿨다. 웹 경로 단위의 모의 적중과 미스만 계산했고 선행연구의 지연 비용 모형은 적용하지 않았다.',
    check: 'USENIX의 저자 목록·초록·BibTeX를 원문 3~6쪽의 정책 설명, 그림 1·4~6 및 표 1·2와 대조했다.',
    links: [
      ['https://www.usenix.org/conference/hotstorage20/presentation/eytan', 'USENIX 학회 자료'],
      ['https://files.usenix.org/s3fs-public/cdn/hotstorage20_paper_eytan.pdf', '논문 PDF']
    ]
  },
  {
    title: 'NASA-HTTP - Two Months of HTTP Logs from the KSC-NASA WWW Server',
    authors: 'Internet Traffic Archive (1995년 수집, 게시 연도 미표기)',
    venue: 'NASA Kennedy Space Center · Jim Dumoulin 수집, Martin Arlitt·Carey Williamson 제공',
    finding: '서버 현지 시각은 UTC−04:00, 기록 단위는 1초다. 허리케인으로 8월 1일 오후부터 3일 새벽까지 기록이 끊겼다.',
    use: '7월 본분석과 8월 재확인 기간을 분리하고 같은 초에 들어온 요청도 파일 순서대로 재생했다.',
    check: '자료 설명의 수집 조건과 이용 범위를 확인했다. Measurement와 Distribution의 기간 표기가 달라 [4]의 실제 시각 필드와 [1]의 표 II를 대조했다.',
    links: [[archive, 'Internet Traffic Archive 원자료 설명']]
  },
  {
    title: 'NASA-HTTP',
    authors: 'greymd (2021)',
    venue: 'GitHub 공개 복제본 · 2021-12-07 커밋 71a2181bdcebd95d2c1b39046d29e49d9774ce17',
    finding: '시각이 있는 요청은 7월 1,891,714건, 8월 1,569,898건이다. 합계 3,461,612건은 원자료 설명 [3]의 요청 수와 일치한다.',
    use: '고정된 버전의 두 압축 파일에서 예열일과 평가일을 분리한 뒤 경로를 월별 번호로 바꿔 네 조건에 같은 입력을 제공했다.',
    check: '커밋과 파일 목록을 확인하고 두 gzip의 SHA-256을 사전 점검값과 비교했다. ITA 원 배포 파일과 직접 바이트 단위로 대조하지는 않았다.',
    links: [[mirror, '분석 입력 버전']]
  }
];

const bibliography = sources.map(({title, authors, venue, finding, use, check, links}, i) => `
  <article class="n-entry">
    <div class="n-cite">
      <span>[${i + 1}]　${['웹 서버 기록 분석', '정책 비교 실험', '데이터 원출처', '분석용 복제본'][i]}</span>
      <h3 lang="en">${title}</h3>
      <p>${authors}</p>
      <p class="n-foot">${venue}</p>
      <p class="n-sources">${links.map(([url, label]) => external(url, label)).join('')}</p>
    </div>
    <dl class="n-rows">
      <div><dt>확인한 사실</dt><dd>${finding}</dd></div>
      <div><dt>연구에 적용</dt><dd>${use}</dd></div>
      <div><dt>확인 방법</dt><dd>${check}</dd></div>
    </dl>
  </article>`).join('');

const references = `
<div class="notes">
  <section>
    <h2>선행연구와 분석 자료</h2>
    <p>두 논문은 요청 순서를 보존하고 여러 저장 한도에서 정책을 비교할 근거를 제공한다. 100칸 LRU와 120칸 FIFO 중 어디서 미스가 더 적은지는 이번 NASA-HTTP 모의실험에서 직접 측정했다.</p>
    <p class="n-foot">논문 10쪽 참고문헌 순서 · 문헌과 데이터 접근일 2026. 12. 12.</p>
    ${bibliography}
  </section>
  <section class="n-aside">
    <h2>검토 후 제외한 문헌</h2>
    <div class="n-excluded">
      <p>Efficient end to end data exchange using configurable compression · DOI 10.1145/1075395.1075396<br>Yair Wiseman, Karsten Schwan, Patrick Widener (2005). ACM SIGOPS Operating Systems Review, 39(3).</p>
      <p>로그 백업 후보를 위해 검토했다. 압축과 전송 성능을 다루므로 웹 캐시의 미스율 비교에서 제외했다.</p>
      <p>${external('https://www.sqlite.org/queryplanner.html', 'Query Planning')}<br>SQLite Documentation (2026년 3월 22일 갱신, 최초 발표 연도 미표기).</p>
      <p>로그 검색 후보에 해당하는 기술 문서다. 데이터베이스의 인덱스 검색 방식을 설명하므로 캐시 교체 정책의 근거로 쓰지 않았다.</p>
    </div>
  </section>

  <section>
    <h2>결과를 해석할 때 고려할 여덟 가지 한계</h2>
    <ol class="n-limits">
      <li><strong>시대와 서버</strong>1995년 NASA 웹 서버 한 곳의 기록이다. 8월도 같은 서버여서 현대 웹 서비스 전체로 일반화하기 어렵다.</li>
      <li><strong>선별한 요청</strong>선정 기간에 형식 조건을 통과한 GET 200 응답만 분석했다. 실패 요청이나 다른 메서드는 빠져 있다.</li>
      <li><strong>요청 간 의존성</strong>직전 요청이 다음 캐시 상태를 바꾼다. 연결된 42일과 평가 요청 2,192,850건을 각각 독립 실험으로 셀 수 없다.</li>
      <li><strong>경로 단위의 저장 한도</strong>파일 크기에 관계없이 한 경로를 한 칸으로 셌다. 실제 메모리의 바이트 한도를 반영하지 않았다.</li>
      <li><strong>캐시 유효성</strong>만료 시간(TTL), 콘텐츠 변경, 실제 HTTP 캐시 지시어에 따른 무효화는 모형에서 생략했다.</li>
      <li><strong>응답 시간</strong>순서 갱신과 요청 처리에 걸린 시간을 측정하지 않았다. 미스 감소량을 지연 시간 단축으로 환산할 수 없다.</li>
      <li><strong>네트워크 대역폭</strong>요청 건수만 집계했다. 전송 바이트와 대역폭 절감량은 알 수 없다.</li>
      <li><strong>장비와 운영 비용</strong>장비 가격과 운영 비용을 측정하지 않아 두 선택의 경제성을 판단할 수 없다.</li>
    </ol>
    <a class="n-link" href="#paper">논문에서 연구 범위 확인하기 <span aria-hidden="true">→</span></a>
  </section>
</div>`;

const future = `
<div class="notes">
  <section class="n-statement">
    <h2>최종 과제 B 연계 기획안</h2>
    <blockquote>내 서버의 요청 기록에서도 교체 규칙을 바꾸는 편이 칸을 늘리는 것보다 유리할까?</blockquote>
    <p>네트워크·클라우드 운영자가 자신의 기록으로 네 조건을 비교할 수 있는 웹 캐시 정책 분석기를 제안한다. 아래는 <strong>후속 개발 계획</strong>이다. 사용자 파일 분석과 추천 기능의 구현 범위는 아직 확정하지 않았다.</p>
  </section>

  <section>
    <h2>브라우저 안에서 분석하는 과정</h2>
    <ol class="n-plan">
      <li><h3>기록 선택과 익명화</h3><p>사용자 기기의 브라우저에서 파일을 읽고 서버로 보내지 않는다. 같은 경로는 월별로 같은 번호로 바꿔 날짜와 요청 순서를 유지한다. IP, 호스트명, 원래 경로는 저장하지 않는다.</p></li>
      <li><h3>기간과 저장 한도 설정</h3><p>예열 기간과 평가 기간을 정하고 제외한 요청 수를 표시한다. 기준 칸 수와 증설률을 입력하면 증설 후 정수 칸 수를 보여 준다. 예를 들어 100칸에 20%를 더하면 120칸이다. 논문 재현 시에는 예열 후 자정에도 상태를 유지한다.</p></li>
      <li><h3>네 조건의 결과 비교</h3><p>FIFO와 LRU에 기준·증설 용량을 각각 적용한다. 기간별 적중률과 미스율, 요청 1만 건당 미스 차이, 네 조건의 순위와 날짜별 순위 역전을 보여 준다.</p></li>
      <li><h3>집계 결과 내보내기</h3><p>분석 기간과 비교 조건, 익명 집계표만 CSV로 내보낸다. 경로 번호, 원래 주소와 개별 사용자 기록은 내보내지 않는다.</p></li>
    </ol>
  </section>

  <section class="n-aside">
    <h2>추천 기준</h2>
    <dl class="n-rows">
      <div><dt>한 가지 변경</dt><dd>증설만 한 B와 정책만 바꾼 C의 미스 수를 직접 비교한다. 기준 A보다 미스가 줄었는지도 함께 표시한다.</dd></div>
      <div><dt>두 가지 변경 허용</dt><dd>기준 A부터 두 가지를 모두 바꾼 D까지 네 조건에서 미스 수가 가장 적은 선택을 찾는다.</dd></div>
      <div><dt>동률과 순위 역전</dt><dd>미스 수가 같으면 공동 순위로 표시한다. 기간마다 우위가 다르면 기간별로 권장 조건을 구분한다.</dd></div>
      <div><dt>평가 불가</dt><dd>평가 요청이 없으면 표본이 없다고 알린다. 날짜나 형식이 맞지 않으면 파일 또는 기간을 다시 선택하도록 안내한다.</dd></div>
    </dl>
  </section>

  <section class="n-aside">
    <h2>구현 후 확인할 예시</h2>
    <div class="n-copy">
      <p><strong>논문 재현</strong>　7월에는 단일 변경 중 C(LRU 100칸), 네 조건 중 D(LRU 120칸)의 미스율이 가장 낮아야 한다. 8월 결과는 별도로 집계한다.</p>
      <p><strong>순위 역전과 동률</strong>　빈 캐시 두 칸에 A → B → A → C → B를 요청하면 FIFO는 3회, LRU는 4회 미스가 나야 한다. 같은 경로만 반복한 경우에는 두 정책이 동률이어야 한다.</p>
      <p class="n-foot">이 예시는 개발 후 대조할 기준이다. 추천 범위는 모의 미스 수에 한정하며 실제 메모리 비용과 응답 시간 절감량을 추정하지 않는다.</p>
      <a class="n-link" href="#design">기준이 된 실험 설계 보기 <span aria-hidden="true">→</span></a>
    </div>
  </section>
</div>`;

export const notes = {background, design, references, future};
