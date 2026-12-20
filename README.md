# 판단의 간격

**같은 오답도 ‘AI의 조언’이면 더 자주 따를까?**  
김원민 · SKT ALEPH T10 · 2026년 12월 19일 · 논문 5판

[연구 사이트](https://aleph-t10-ai-advice.pages.dev/) · [논문 25쪽](public/assets/paper.pdf) · [H4 집계표](public/assets/summary.csv)

## 연구 내용

공개 연구 두 편의 응답을 다시 분석해 AI의 오답을 발견하는 일과 조언을 본 뒤 정답을 번복하는 일을 구분했다. 같은 문항과 같은 조언 값에 공통 가중치를 적용한 번복률은 AI 표시 34.17%, 사람 표시 26.21%였다. 미술을 제외하거나 조합마다 동일한 비중을 두면 차이의 근사 95% 구간에 0이 포함됐다. 두 집단이 본 조언은 앞서 참여한 사람들의 응답을 토대로 만들었다.

## 웹에서 살펴볼 순서

1. [첫 화면](https://aleph-t10-ai-advice.pages.dev/#intro)에서 연구 질문과 기본 비교 수치를 읽는다.
2. [한 문제 체험](https://aleph-t10-ai-advice.pages.dev/#experience)에서 첫 답을 유지하거나 바꾼다. 계산 과정을 확인하고 출처 표시를 바꿔 같은 조언을 다시 본다. 가격 문제는 설명용으로 만든 예시다. 선택은 저장하거나 집계하지 않는다.
3. [핵심 결과](https://aleph-t10-ai-advice.pages.dev/#results)에서 기본 비교, 미술 제외, 동일 비중을 전환한다. 각 집단의 점 100개는 비율을 반올림한 그림이다. 위에는 소수 둘째 자리까지 표시하고, 오른쪽에는 조건별 차이와 근사 95% 구간을 그린다.
4. [가설 검증](https://aleph-t10-ai-advice.pages.dev/#questions)과 [연구 방법](https://aleph-t10-ai-advice.pages.dev/#method)에서 원논문과 실제 오답 사례를 확인한다. [논문과 자료](https://aleph-t10-ai-advice.pages.dev/#paper)에서 5판 원문과 CSV를 내려받는다.

## 실행과 확인

이 저장소의 `ai-advice` 브랜치에 이번 T10 논문의 공개 사이트가 있다. 프로젝트 루트에서 `python3 -m http.server 8000 --directory public`을 실행하고 http://localhost:8000/ 에서 연다. 외부 패키지와 API 키가 필요 없다. Cloudflare Pages가 이 브랜치의 `public` 폴더를 별도 빌드 없이 배포한다.

- `index.html`에 본문과 기본 결과가 있다. `study.css`는 반응형 레이아웃, `study.js`는 체험, 조건별 비교와 메뉴를 담당한다.
- 핵심 결과의 기본 비교, 미술 제외, 동일 비중은 각각 CSV의 main, omit_art, equal 행과 같다. ai_pct, human_pct는 두 집단의 번복률, diff_pp는 두 비율의 차이, lo_pp와 hi_pp는 근사 95% 구간의 양 끝이다. 차이는 반올림 전 원래 값으로 계산했다.
- 분석용 행 자료와 검산 코드는 교육 플랫폼 제출용 ZIP에 따로 담았다. 이 사이트는 방문자의 응답을 수집하지 않는다.
- 원자료는 [Zhou 외의 S2](https://doi.org/10.5281/zenodo.12794511)와 [Vodrahalli 외의 공개 기록](https://github.com/kailas-v/human-ai-interactions)에서 가져왔다. 분석 기준과 한계는 논문 4~8쪽과 21~22쪽에 적었다.
- 첫 화면과 공유 표지에는 청록색 체크 표시가 주홍색 X 모양의 그림자를 드리우는 그림을 사용했다. 글꼴은 Noto Serif CJK KR과 Noto Sans CJK KR 중 필요한 글자만 묶은 [SIL OFL 1.1](public/assets/OFL.txt) 적용 파일이다.
