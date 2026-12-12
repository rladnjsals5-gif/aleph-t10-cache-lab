"""Run from any directory with Python 3.10+ and Playwright.

    CHROMIUM=/path/to/chromium python tests/browser.py http://127.0.0.1:4177/

The site can also be an HTTPS deployment. Expected data and download hashes
always come from this checkout. No external links are followed.
"""
import argparse
import csv
from hashlib import sha256
from io import StringIO
import os
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright


PUBLIC = Path(__file__).resolve().parents[1] / "public"
VIEWPORTS = [(1366, 768), (1920, 1080), (390, 844)]
ROUTES = {
    "home": "#decrease",
    "background": ".n-candidates",
    "design": ".n-matrix",
    "results": "[data-plot=daily]",
    "lab": "#labStep",
    "paper": "#pdfNext",
    "verify": "a[download][href='assets/reproduce.zip']",
    "references": ".n-entry",
    "future": ".n-plan",
}
CONDITIONS = {"A": ("FIFO", 100), "B": ("FIFO", 120),
              "C": ("LRU", 100), "D": ("LRU", 120)}


def check(actual, expected, label):
    if actual != expected:
        raise AssertionError(f"{label}: expected {expected!r}, got {actual!r}")


def parse_value(cell):
    if re.fullmatch(r"-?\d+", cell):
        return int(cell)
    if re.fullmatch(r"-?\d+\.\d+", cell):
        return float(cell)
    return cell


def read_csvs():
    data = {}
    with ZipFile(PUBLIC / "assets/results.zip") as archive:
        for name in archive.namelist():
            raw = archive.read(name).decode("utf-8-sig")
            rows = csv.DictReader(StringIO(raw, newline=""), strict=True)
            data[Path(name).stem] = [{k: parse_value(v) for k, v in row.items()} for row in rows]
    check(len(data), 7, "CSV files")
    return data


def check_json(page, data):
    response = page.request.get(urljoin(page.url, "data/results.json"))
    check(response.status, 200, "results.json HTTP")
    actual = response.json()
    check(sorted(actual), sorted(data), "JSON tables")
    for name, rows in data.items():
        check(len(actual[name]), len(rows), name)
        for index, row in enumerate(rows, 2):
            check(actual[name][index - 2], row, f"{name}.csv line {index}")
    print(f"  JSON matched {len(data)} CSVs, {sum(map(len, data.values()))} rows")


def no_overflow(page):
    width, content = page.evaluate("""async () => {
        await document.fonts.ready;
        return [document.documentElement.clientWidth, document.documentElement.scrollWidth];
    }""")
    if content > width:
        raise AssertionError(f"{page.url} horizontal overflow: {content}px > {width}px")


def navigate(page, route):
    menu, nav = page.locator("#menu"), page.locator("#nav")
    mobile = page.viewport_size["width"] == 390
    check(menu.is_visible(), mobile, "mobile menu")
    if mobile:
        menu.press("Enter")
        expect(menu).to_have_attribute("aria-expanded", "true")
        expect(nav).to_be_visible()
        no_overflow(page)
    link = nav.locator(f"a[href='#{route}']")
    expect(link).to_be_visible()
    if route == "results":
        link.press("Enter")
    elif mobile:
        link.tap()
    else:
        link.click()
    expect(page).to_have_url(re.compile(f"#{route}$"))
    expect(page.locator(ROUTES[route]).first).to_be_visible()
    expect(link).to_have_attribute("aria-current", "page")
    if mobile:
        expect(menu).to_have_attribute("aria-expanded", "false")
        expect(nav).to_be_hidden()
    if route == "paper":
        expect(page.locator("#pdfCanvas[data-page='1']")).to_be_visible(timeout=30000)
    no_overflow(page)
    page.reload()
    expect(page).to_have_url(re.compile(f"#{route}$"))
    expect(link).to_have_attribute("aria-current", "page")
    expect(page.locator(ROUTES[route]).first).to_be_visible()
    no_overflow(page)


def pct(value):
    return f"{value:.3f}%"


def check_plot(page, kind, groups):
    """Exercise every choice and verify its displayed values, plotted dots and table."""
    plot = page.locator(f"[data-plot={kind}]")
    select = plot.locator("select")
    keys = list(groups)
    options = select.locator("option").evaluate_all("opts => opts.map(o => o.value)")
    check(options, keys, f"{kind} options")
    for i, (key, rows) in enumerate(groups.items()):
        expected = [row["miss_pct"] for row in rows]
        if i == 0:
            select.press("Home")
        else:
            select.select_option(value=key)
        expect(select).to_have_value(key)
        check(plot.locator("[data-value]").all_inner_texts(), list(map(pct, expected)), key)
        dots = plot.locator("g.is-point circle").evaluate_all(
            "dots => dots.map(d => Number(d.dataset.missPct))")
        check(dots, expected, f"{key} plotted points")
    plot.locator("summary").press("Enter")
    expect(plot.locator("table")).to_be_visible()
    cells = plot.locator("tbody tr").evaluate_all(
        "rows => rows.map(r => Array.from(r.querySelectorAll('td'), t => t.innerText.trim()))")
    for i, (key, rows) in enumerate(groups.items()):
        expected = [pct(row["miss_pct"]) for row in rows]
        if kind == "daily":
            expected.insert(0, f"{rows[0]['requests']:,}")
        check(cells[i], expected, f"{kind} table {key}")
    check(len(cells), len(groups), f"{kind} table length")
    check(plot.locator(".pl-scroll").evaluate("el => el.scrollWidth <= el.clientWidth + 1"), True, "expanded table width")
    no_overflow(page)
    plot.locator("summary").press("Enter")


def check_month(page, data, month, results):
    def monthly(table):
        return [r for r in data[table] if r["month"] == month]

    button = page.locator(f"button[data-month='{month}']")
    if button.is_enabled():
        button.press("Enter")
    expect(button).to_have_attribute("aria-pressed", "true")
    totals = {(r["policy"], r["capacity"]): r for r in monthly("전체결과") + monthly("보조분석")}
    expect(page.locator(".bars p")).to_contain_text(f"{totals[CONDITIONS['A']]['requests']:,}건")
    for series, condition in CONDITIONS.items():
        row = totals[condition]
        expect(page.locator(f"tr[data-series={series}] .miss-value")).to_have_text(pct(row["miss_pct"]))
        if results:
            bar = page.locator(f".pl-bar-row[data-condition={series}]")
            for metric, field in [("hit", "hits"), ("miss", "misses")]:
                segment = bar.locator(f".pl-{metric}")
                expect(segment.locator("strong")).to_have_text(pct(row[metric + "_pct"]))
                expect(segment).to_contain_text(f"{row[field]:,}건")
    contrasts = {r["contrast"]: r for r in monthly("조건별차이")}
    opposite = sum(r["only_reference_hit"] for r in data["요청별대조"]
                   if r["date"].startswith(month) and r["reference"] == "B")
    bc = next(r for r in monthly("용량별비교") if (r["lru_capacity"], r["fifo_capacity"]) == (100, 120))
    values = {"decrease": contrasts["B-C"]["miss_difference"], "per10k": round(bc["per_10000"]),
              "opposite": opposite}
    if results:
        values["policy-diff"] = contrasts["A-C"]["miss_difference"]
        values["capacity-diff"] = contrasts["A-B"]["miss_difference"]
    for key, count in values.items():
        expect(page.locator("#" + key)).to_have_text(f"{count:,}")
    if results:
        days = sorted(r["date"] for r in monthly("날짜별특성"))
        daily = {(r["date"], r["policy"], r["capacity"]): r for r in monthly("날짜별결과")}
        check_plot(page, "daily", {day: [daily[day, p, n] for p, n in CONDITIONS.values()] for day in days})
        sizes = sorted({size for _, size in totals})
        check_plot(page, "capacity", {str(n): [totals[p, n] for p in ("FIFO", "LRU")] for n in sizes})
    no_overflow(page)


def check_lab(page):
    loc = page.locator
    for name, fifo, lru, winner in [("A", 4, 3, "LRU"), ("B", 3, 4, "FIFO"), ("C", 1, 1, "두 방식")]:
        loc(f"[data-example={name}]").click()
        expect(loc("#labCount")).to_have_text("0 / 5")
        loc("#labStep").press("Enter")
        expect(loc("#labHistory tr")).to_have_count(1)
        expect(loc("#labCount")).to_have_text("1 / 5")
        loc("#labRun").click()
        expect(loc("#labHistory tr")).to_have_count(5)
        expect(loc("#labStep")).to_be_disabled()
        expect(loc("#labRun")).to_be_disabled()
        expect(loc("#labSummary")).to_contain_text(winner)
        for policy, misses in [("labFifo", fifo), ("labLru", lru)]:
            expect(loc(f"#{policy} [data-misses]")).to_have_text(str(misses))
            expect(loc(f"#{policy} [data-hits]")).to_have_text(str(5 - misses))
        if name != "C":
            fourth = loc("#labHistory tr").nth(3).locator("td").all_inner_texts()
            check(fourth, ["C", "미스", "B → C", "A", "미스", "A → C", "B"], "4th eviction")
        no_overflow(page)
        loc("#labReset").click()
        expect(loc("#labCount")).to_have_text("0 / 5")
        expect(loc("#labHistory tr")).to_have_count(0)
        expect(loc(".lab-pair li.is-empty")).to_have_count(4)
    for selector, cases in [
        ("#labCapacity", ["", "-1", "0", "9", "1.5", "abc"]),
        ("#labRequests", ["", "A--B", "A,,B", "<tag>", "X" * 81, "A " * 101, "A" * 4097]),
    ]:
        for value in cases:
            loc(selector).fill(value)
            expect(loc(selector)).to_have_attribute("aria-invalid", "true")
            expect(loc("#labError")).to_be_visible()
            expect(loc("#labStep")).to_be_disabled()
            expect(loc("#labRun")).to_be_disabled()
            expect(loc("#labQueue li")).to_have_count(0)
        loc("[data-example=A]").click()
    loc("#labCapacity").fill("8")
    loc("#labRequests").fill(" ".join(["/blue-star"] * 100))
    expect(loc("#labError")).to_be_hidden()
    loc("#labRun").click()
    expect(loc("#labCount")).to_have_text("100 / 100")
    expect(loc("#labHistory tr")).to_have_count(100)
    expect(loc(".lab-pair [data-hits]")).to_have_text(["99", "99"])
    no_overflow(page)


def check_paper(page):
    # A page number alone would also pass for a blank canvas.
    picker = page.locator("#pdfSelect")
    expect(picker.locator("option")).to_have_count(10)
    for number in (1, 2, 3, 4, 5, 6, 7, 8, 10, 9):
        if 2 <= number <= 8:
            page.locator("#pdfNext").press("Enter")
        elif number == 10:
            picker.select_option("10")
        elif number == 9:
            page.locator("#pdfPrev").click()
        canvas = page.locator(f"#pdfCanvas[data-page='{number}']")
        expect(canvas).to_be_visible(timeout=30000)
        expect(picker).to_have_value(str(number))
        if number == 1:
            expect(page.locator("#pdfPrev")).to_be_disabled()
            page.locator(".reader summary").press("Enter")
            expect(page.locator("#pdfText")).to_be_visible()
            expect(page.locator("#pdfText")).to_contain_text("NASA")
            no_overflow(page)
            page.locator(".reader summary").press("Enter")
        elif number == 10:
            expect(page.locator("#pdfNext")).to_be_disabled()
        ink = canvas.evaluate("""c => {
            const rgba = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            for (let i = 0; i < rgba.length; i += 4)
                if (rgba[i+3] > 128 && rgba[i] < 180) return true;
            return false;
        }""")
        check(ink, True, f"PDF page {number}")
        no_overflow(page)


def check_download(page, filename):
    link = page.locator(f"a[download][href='{filename}']").first
    expect(link).to_be_visible()
    with page.expect_download(timeout=30000) as event:
        link.click()
    download = event.value
    check(download.failure(), None, filename)
    digest = sha256(download.path().read_bytes()).hexdigest()
    check(digest, sha256((PUBLIC / filename).read_bytes()).hexdigest(), filename)
    print(f"  {filename} SHA-256 {digest}")


def run_viewport(browser, url, data, width, height):
    print(f"Checking {width}x{height} {url}", flush=True)
    mobile = width == 390
    context = browser.new_context(viewport={"width": width, "height": height}, locale="ko-KR",
                                  has_touch=mobile, is_mobile=mobile, accept_downloads=True)
    page = context.new_page()
    page.set_default_navigation_timeout(70000)
    page.set_default_timeout(45000)
    expect.set_options(timeout=35000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    try:
        response = page.goto(url)
        check(response.status, 200, "landing page HTTP")
        expect(page.locator("#nav a")).to_have_count(len(ROUTES))
        expect(page.locator(".git")).to_have_attribute("href", "https://github.com/rladnjsals5-gif/aleph-t10-cache-lab")
        check_json(page, data)
        expect(page.locator("#decrease")).to_be_visible()
        expect(page.locator(".logo")).to_have_text("웹 캐시 연구소")
        page.locator(".skip").press("Enter")
        expect(page.locator("#content")).to_be_focused()
        if mobile:
            page.locator("#menu").tap()
            expect(page.locator("#nav")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator("#menu")).to_be_focused()
            expect(page.locator("#nav")).to_be_hidden()
        # End on home so every link, including #home, switches to a different view.
        for route in [*list(ROUTES)[1:], "home"]:
            print(f"  #{route} navigation + refresh", flush=True)
            navigate(page, route)
            expect(page.locator(".kicker")).not_to_contain_text(re.compile("[A-Za-z]{2,}"))
            if route in ("home", "results"):
                if route == "home":
                    total = sum(r["requests"] for r in data["날짜별특성"])
                    expect(page.locator(".overview dd").first).to_contain_text(f"{total:,}")
                for month in ("1995-07", "1995-08"):
                    check_month(page, data, month, route == "results")
                    expect(page.locator(".policy-key")).to_contain_text("먼저 저장한")
                    expect(page.locator(".policy-key")).to_contain_text("가장 오래된")
                    expect(page.locator(".point-unit")).to_contain_text("퍼센트포인트")
            elif route == "lab":
                expect(page.locator("#labFifoName")).to_have_text("선입선출 FIFO")
                expect(page.locator("#labLruName")).to_have_text("최근 사용 기준 LRU")
                expect(page.locator(".lab-guide")).to_contain_text("캐시에 있는 경우")
                check_lab(page)
            elif route == "paper":
                check_paper(page)
                check_download(page, "assets/paper.pdf")
            elif route == "verify":
                check_download(page, "assets/reproduce.zip")
                check_download(page, "assets/results.zip")
                check_download(page, "data/results.json")
            elif route == "references":
                expect(page.locator(".n-entry")).to_have_count(4)
            elif route == "background":
                expect(page.locator(".n-candidates li")).to_have_count(10)
            check(errors, [], f"#{route} browser errors")
    finally:
        if errors:
            print("\n".join(errors), flush=True)
        context.close()
    print(f"PASS {width}x{height} all nine routes, CSV comparison, lab, PDF and downloads")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Local or deployed site root, including http:// or https://")
    args = parser.parse_args()
    url = urlsplit(args.url)
    if url.scheme not in {"http", "https"} or not url.netloc or url.fragment:
        parser.error("Use the HTTP(S) site root without a fragment")
    data = read_csvs()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                              proxy={"server": os.environ["BROWSER_PROXY"]} if os.getenv("BROWSER_PROXY") else None,
                                              args=["--no-sandbox"])
        try:
            for width, height in VIEWPORTS:
                run_viewport(browser, args.url, data, width, height)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
