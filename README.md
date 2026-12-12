# CACHE LAB · 웹 캐시 연구소

[웹사이트](https://aleph-t10-cache-lab.pages.dev/) · [연구 결과](https://aleph-t10-cache-lab.pages.dev/#results) · [캐시 실험실](https://aleph-t10-cache-lab.pages.dev/#lab) · [논문 PDF](public/assets/paper.pdf) · [재현 패키지](public/assets/reproduce.zip)

김원민 · SKT ALEPH T10 · 2026년 12월 12일

**더 많은 공간인가, 더 효율적인 정책인가.** NASA-HTTP 요청 2,192,850건을 시간 순서대로 재생해 저장 칸 20% 증설과 FIFO에서 LRU로의 전환을 비교했다. 1995년 7월 7~27일을 본분석으로, 8월 5~25일을 별도 재확인으로 사용했다.

| 정책과 저장 칸 | 7월 모의 미스율 | 8월 모의 미스율 |
|---|---:|---:|
| A · FIFO 100 | 43.205% | 42.219% |
| B · FIFO 120 | 39.654% | 38.852% |
| C · LRU 100 | 36.045% | 35.388% |
| D · LRU 120 | 32.808% | 32.388% |

- 7월 C는 A와 B보다 모두 낮아 사전 가설을 지지했다. B 대비 C의 미스 감소는 7월 44,472건, 8월 33,280건이었다. 7월에 B만 적중한 요청도 39,003건이며 네 조건 중 D의 미스율이 최저였다.
- 한 칸에 경로 하나를 저장했다. 특정 기간 한 서버의 GET 200 기록을 사용했고 파일 크기, TTL, 콘텐츠 변경은 모델에 없다. 서버 속도·비용·대역폭은 측정하지 않았다.
- [원자료 설명과 재배포 조건](https://ita.ee.lbl.gov/html/contrib/NASA-HTTP.html) · [입력 버전](https://github.com/greymd/NASA-HTTP/tree/71a2181bdcebd95d2c1b39046d29e49d9774ce17). 익명 경로 번호만 재현용으로 제공한다. 원래 접속자와 경로 대응표는 배포하지 않는다.

## 실험을 다시 계산하는 방법

[공개용 압축 파일](public/assets/reproduce.zip)을 **새 폴더**에 풀고 README.md가 있는 폴더에서 Python 3.10 이상으로 실행한다. 표준 라이브러리만 사용한다.

```sh
python scripts/verify.py
```

성공 출력은 `PASS T10: 7 CSV matched, 528/528 cross-checks`다. 원본 제출 ZIP은 별도 보관하며 사이트에는 원문 PDF와 검증에 필요한 별도 묶음만 포함했다. 두 묶음의 해시와 차이는 [재현 및 검증](https://aleph-t10-cache-lab.pages.dev/#verify)에서 확인할 수 있다.

## 브라우저에서 실습하기

캐시 2칸에서 A-B-A-C-A를 실행하면 FIFO 4회, LRU 3회 미스다. 마지막 요청을 B로 바꾸면 FIFO 3회, LRU 4회로 뒤집힌다. 각 단계에서 퇴출된 항목과 다음 교체 순서를 확인할 수 있다. 가상 요청은 브라우저에서만 처리한다.

## 개발과 검사

정적 HTML·CSS·ES 모듈과 SVG를 사용한다. 외부 API, 계정, 빌드 도구가 필요 없다. 저장소 루트에서 다음을 실행한다.

```sh
python -m http.server 4177 --directory public
```

다른 터미널에서 실행할 수 있는 검사와 재생성 명령은 다음과 같다. Node.js 20 이상, 브라우저 검사는 Python Playwright와 Chromium이 필요하다.

```sh
node --test tests/engine.test.mjs
python tools/export.py public/assets/results.zip
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py http://127.0.0.1:4177/
```

- 실험 엔진은 [engine.js](public/js/engine.js), 실습 UI는 [lab.js](public/js/lab.js), 연구 차트는 [plots.js](public/js/plots.js)와 [app.js](public/js/app.js)로 분리했다. 수치는 [CSV 7개](public/assets/results.zip)에서 생성한 [단일 데이터 파일](public/data/results.json)을 사용한다.
- [브라우저 검사](tests/browser.py)는 독립된 새 컨텍스트에서 9개 화면과 새로고침, 월별 그래프, 입력과 키보드, PDF 렌더링 및 내려받은 파일의 해시를 대조한다. 설치된 실행 파일을 사용하려면 CHROMIUM 환경변수를 지정한다.
- Cloudflare Pages는 main 브랜치의 public 디렉터리를 배포한다. 핵심 화면은 해시 주소를 사용하므로 새로고침해도 같은 메뉴로 돌아온다.
- 최종 B는 사용자가 선택한 기록을 브라우저 안에서 전처리하고 익명 집계하는 후속 기획이다. 이 사이트에서는 로그를 수집하지 않는다.

## 제작과 출처

김원민이 웹 캐시 주제를 채택하고 열람·체험 사이트 제작을 결정했다. AI가 분석·논문 및 웹 구현과 자동 검증을 지원했다. 연구 기록과 웹 검사, 교육과정의 승인 결과는 서로 구분한다.

자체 제작 SVG는 tools/chip.py로 다시 생성할 수 있다. PDF.js 4.10.38은 Apache-2.0, Pretendard, Space Grotesk, IBM Plex Mono는 SIL OFL에 따라 제공한다. [배포본과 라이선스](public/assets/vendor)
