"""Turn the checked research archive into the site's seven tables and downloads.

Run with Python 3.10+. The public results.zip also works for a JSON-only rebuild.
Archive contents are read in memory and never executed.
"""
import argparse
import csv
from decimal import Decimal
from hashlib import sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

PUBLIC = Path(__file__).resolve().parents[1] / "public"
SOURCE_SHA = "93c2ae35b76d1ecd5c789714211d2aac6338acd5984a6e70cf577a8aeb852ae4"
# Seven original CSVs concatenated in filename order, independent of ZIP compression.
TABLES_SHA = "80a8bdb78f6d14f00f4b48eeb34c9eb0e2f82009ee0ebb334e8ee852abf34e5d"
ROWS = {"날짜별결과": 504, "날짜별특성": 42, "보조분석": 16, "요청별대조": 84,
        "용량별비교": 12, "전체결과": 8, "조건별차이": 12}
TEXT = {"date", "month", "policy", "C_vs_A", "C_vs_B", "reference", "overall", "contrast"}
SUPPORT = (
    "data/날짜별_요청구간.csv", "data/익명화된_요청순서.bin.zlib", "data/출처_및_전처리기록.json",
    "research/실험설계.md", "research/선행연구_검증.csv",
    "scripts/analyze.py", "scripts/cache_simulator.py", "scripts/check_data.py",
    "scripts/crosscheck.py", "scripts/explore.py", "scripts/pilot.py", "scripts/plots.py",
    "scripts/prepare_data.py", "scripts/t10_check.py", "scripts/test_cache.py", "scripts/verify.py",
)
README = """# 웹 캐시 교체 정책과 저장 항목 수 변화에 따른 모의 캐시 미스율 비교 연구

NASA-HTTP 요청 데이터를 중심으로 · 2026년 12월 12일

## 결과 재현

쓰기 가능한 새 폴더에 ZIP을 전부 풉니다. 이 문서와 `scripts` 폴더가 보이는 위치에서
Python 3.10 이상으로 다음 명령을 실행합니다. 기본 검증에는 표준 라이브러리만 필요합니다.
Windows에서는 `py -3`, macOS와 Linux에서는 `python3`를 사용할 수 있습니다.

```sh
python scripts/verify.py
```

검증기는 파일 해시와 캐시 동작, 월별 입력 순서를 검사합니다. 이어서 결과표 7개를
다시 계산하고, 별도 구현으로 월별 24행과 일별 504행을 검산합니다. 원본 결과표와
바이트까지 일치한 파일을 `reproduced/`에 저장합니다. 성공 시 마지막 줄은 다음과 같습니다.

```text
PASS T10: 7 CSV matched, 528/528 cross-checks
```

파일이 손상되었다면 새 폴더에 압축을 다시 풉니다. 기존 출력과 충돌할 때는
`python scripts/verify.py --output rerun2`로 새 폴더를 지정합니다.
`evidence/파일해시.txt`는 이 공개 재현본의 파일을 검사하는 SHA-256 목록입니다.

## 결과 읽기

7월 6일과 8월 4일은 예열에만 썼습니다. 각 월의 시작에만 캐시를 비우고, 이후
21일간 적중과 미스를 집계했습니다. 아래 수치는 논문 5쪽 표 3의 미스 수입니다.

| 기간 | 평가 요청 | A FIFO 100칸 | B FIFO 120칸 | C LRU 100칸 | D LRU 120칸 |
|---|---:|---:|---:|---:|---:|
| 7월 7~27일 본분석 | 1,232,281 | 532,405 | 488,652 | 444,180 | 404,288 |
| 8월 5~25일 재확인 | 960,569 | 405,546 | 373,205 | 339,925 | 311,110 |

7월 가설은 C의 미스 수가 A와 B보다 모두 적을 때 지지됩니다. 8월은 같은 서버에서
별도 기간을 확인한 결과입니다. 한 칸은 한 경로이며 실제 속도나 비용은 측정하지 않았습니다.

- `전체결과.csv`와 `보조분석.csv`는 월별 조건, `날짜별결과.csv`는 일별 조건을 담습니다.
  `miss_pct`는 미스율(%)입니다. `minus_C_pp`는 해당 조건의 미스율에서 C를 뺀 값(%p)입니다.
  `saved_by_C_per_10000`은 C를 선택하면 요청 1만 건당 줄어드는 미스 수입니다.
- `조건별차이.csv`는 앞 조건에서 뒤 조건을 뺍니다. `용량별비교.csv`는 용량별 FIFO와
  LRU의 차이를 보여 줍니다. LRU의 미스 수가 더 적으면 승으로 셉니다.
- `날짜별특성.csv`는 요청 집중도와 반복, 조건별 미스 수를 담습니다. `요청별대조.csv`는
  각 날짜에 C만 적중하거나 비교 조건만 적중한 요청 수 등을 집계한 탐색 결과입니다.

그림을 다시 그리려면 한글 글꼴과 Matplotlib을 준비하고 다음 명령을 실행합니다.
그림 파일은 `reproduced/그래프/`에 생성됩니다. 분석 결과 검증과 별개의 선택 단계입니다.

```sh
python -m pip install matplotlib==3.10.8
python scripts/plots.py --results reproduced
```

## 자료 출처와 전처리

1995년 NASA Kennedy Space Center 웹 서버 자료를 Jim Dumoulin이 수집하고 Martin Arlitt와
Carey Williamson이 제공했습니다. [Internet Traffic Archive의 NASA-HTTP 설명](https://ita.ee.lbl.gov/html/contrib/NASA-HTTP.html)과
[greymd의 고정 복제본](https://github.com/greymd/NASA-HTTP/tree/71a2181bdcebd95d2c1b39046d29e49d9774ce17)을
참고하세요. 연구 설계와 문헌별 출처는 `research/`에 있습니다.

자료는 일반적인 트래픽 특성 연구에만 사용하세요. 요청 경로마다 월별 첫 등장 순서로 부여한
번호를 저장했습니다. 원시 로그, 접속자 주소, 호스트명, 경로 원문, 번호 대조표는 제외했습니다.
각 요청은 리틀 엔디언 16비트 부호 없는 정수 하나입니다. 날짜 구간표의 시작은 포함하고 끝은 제외합니다.

선택적으로 자료를 처음부터 만들려면 복제본의 `NASA_access_log_Jul95.gz`와
`NASA_access_log_Aug95.gz`를 별도의 `raw/` 폴더에 원래 압축 상태로 둡니다.
원시 로그에는 접속자 식별 정보가 포함되므로 외부에 공유하지 마세요.
입력 파일별 해시와 선별 기준은 `data/출처_및_전처리기록.json`에 있습니다.

```sh
python scripts/prepare_data.py --source raw --output rebuilt
python scripts/check_data.py --data rebuilt
python scripts/analyze.py --data rebuilt --output from_raw
python scripts/explore.py --data rebuilt --output from_raw
python scripts/crosscheck.py --results from_raw
```
"""


def convert(tables):
    """Keep CSV column/row order. Check the serialized values against the CSV."""
    data = {}
    for name, count in ROWS.items():
        raw = tables[name + ".csv"].decode("utf-8-sig")
        reader = csv.reader(StringIO(raw, newline=""), strict=True)
        fields = next(reader)
        if len(fields) != len(set(fields)):
            raise ValueError(f"{name} duplicate field")
        rows = []
        for record in reader:
            row = {}
            for key, cell in zip(fields, record, strict=True):
                row[key] = cell if key in TEXT else float(cell) if "." in cell else int(cell)
            rows.append(row)
        if len(rows) != count:
            raise ValueError(f"{name} expected {count} rows, got {len(rows)}")
        data[name] = rows

    payload = (json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
               + "\n").encode("utf-8")
    parsed = json.loads(payload, parse_float=Decimal, parse_int=Decimal)
    total = 0
    for name, rows in parsed.items():
        original = csv.DictReader(StringIO(tables[name + ".csv"].decode("utf-8-sig"), newline=""))
        for i, (record, row) in enumerate(zip(original, rows, strict=True), 2):
            if list(record) != list(row):
                raise ValueError(f"{name} header mismatch")
            for field, cell in record.items():
                if row[field] != (cell if field in TEXT else Decimal(cell)):
                    raise ValueError(f"{name} row {i} field {field} differs")
                total += 1
        print(f"{name} {len(rows)} rows, {len(rows[0])} fields")
    print(f"PASS {len(parsed)} tables, {sum(map(len, parsed.values()))} rows, {total} cells")
    return payload


def archive(files):
    """Write deterministic member order, timestamps and permissions."""
    result = BytesIO()
    with ZipFile(result, "w") as dest:
        for path, content in sorted(files.items()):
            entry = ZipInfo(path, date_time=(2026, 12, 12, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            dest.writestr(entry, content, compress_type=ZIP_DEFLATED, compresslevel=9)
    return result.getvalue()


def write(relative, payload):
    dest = PUBLIC / relative
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(payload)
    print(relative, len(payload), "bytes", sha256(payload).hexdigest())


def reproduce(source, tables):
    """Only distribute reviewed files. Keep the original verification code intact."""
    files = {name: source.read(name) for name in SUPPORT}
    files.update({"results/" + name: b for name, b in tables.items()})
    files["README.md"] = README.encode("utf-8")
    hashes = "".join(f"{sha256(b).hexdigest()}  {name}\n" for name, b in sorted(files.items()))
    files["evidence/파일해시.txt"] = hashes.encode("utf-8")
    return archive(files)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="original research ZIP or public results.zip")
    args = parser.parse_args()
    payload = args.source.read_bytes()
    full = sha256(payload).hexdigest() == SOURCE_SHA
    with ZipFile(BytesIO(payload)) as source:
        prefix = "results/" if full else ""
        if not full and sorted(source.namelist()) != sorted(name + ".csv" for name in ROWS):
            parser.error("expected the original archive or the seven-table results.zip")
        tables = {name + ".csv": source.read(prefix + name + ".csv") for name in ROWS}
        if sha256(b"".join(tables[name] for name in sorted(tables))).hexdigest() != TABLES_SHA:
            parser.error("unexpected table SHA-256")
        write("data/results.json", convert(tables))
        if full:
            write("assets/results.zip", archive(tables))
            write("assets/paper.pdf", source.read("T10_연구논문.pdf"))
            write("assets/reproduce.zip", reproduce(source, tables))


if __name__ == "__main__":
    main()
