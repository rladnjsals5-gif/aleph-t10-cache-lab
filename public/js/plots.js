// 월 합계는 평가 요청 전체의 비율을 사용한다. 일별 비율의 평균과 다르다.
const conditions = [
  { id: 'A', policy: 'FIFO', capacity: 100, color: '#638cf4' },
  { id: 'B', policy: 'FIFO', capacity: 120, color: '#84bcfa', dashed: true },
  { id: 'C', policy: 'LRU', capacity: 100, color: '#47e1c0' },
  { id: 'D', policy: 'LRU', capacity: 120, color: '#bd9bfd', dashed: true }
]
const policies = [
  { id: 'FIFO', policy: 'FIFO', color: conditions[0].color },
  { id: 'LRU', policy: 'LRU', color: conditions[2].color, dashed: true }
]
const number = new Intl.NumberFormat('ko-KR')
const count = n => number.format(n)
const rate = n => n.toFixed(3) + '%'
const dateLabel = iso => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일`
const label = item => item.capacity ? `${item.id} · ${item.policy} ${item.capacity}칸` : item.policy
const match = (rows, item) => rows.find(r => r.policy === item.policy && r.capacity === item.capacity)

function table(title, headers, body) {
  return `<details>
    <summary>${title} 표로 보기</summary>
    <div class="pl-scroll" tabindex="0" role="region" aria-label="${title} 표">
      <table aria-label="${title}">
        <thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  </details>`
}

function splitBars(rows) {
  const bars = rows.map((r, i) => `
    <div class="pl-bar-row" data-condition="${conditions[i].id}" data-hits="${r.hits}" data-misses="${r.misses}">
      <span class="pl-name"><b style="color:${conditions[i].color}">${conditions[i].id}</b>${r.policy} ${r.capacity}칸</span>
      <div class="pl-split">
        <span class="pl-hit" style="width:${r.hit_pct}%"><strong>${rate(r.hit_pct)}</strong>${count(r.hits)}건</span>
        <span class="pl-miss" style="width:${r.miss_pct}%"><strong>${rate(r.miss_pct)}</strong>${count(r.misses)}건</span>
      </div>
    </div>`).join('')
  const body = rows.map((r, i) => `
    <tr><th scope="row">${label(conditions[i])}</th>
      <td>${count(r.hits)}</td><td>${count(r.misses)}</td>
      <td>${rate(r.hit_pct)}</td><td>${rate(r.miss_pct)}</td>
    </tr>`).join('')
  return `<section class="pl-panel" data-plot="counts">
    <div class="pl-head">
      <h2>조건별 적중과 미스</h2>
      <div class="pl-key" aria-hidden="true"><span class="pl-hit">적중</span><span class="pl-miss">미스</span></div>
    </div>
    <p>요청한 자료가 캐시에 있으면 적중, 없으면 미스입니다. 네 조건 모두 같은 요청 ${count(rows[0].requests)}건을 사용했습니다.</p>
    <div class="pl-bars" aria-hidden="true">${bars}</div>
    ${table('조건별 적중과 미스', ['조건', '적중(건)', '미스(건)', '적중률', '미스율'], body)}
  </section>`
}

// 그래프와 선택 영역에 같은 좌표를 쓴다. 용량은 순번이 아니라 실제 칸 수에 비례한다.
function lineChart({ kind, title, note, series, groups, ticks, initial }) {
  const daily = kind === 'daily'
  const top = ticks[0], bottom = ticks.at(-1)
  const y = value => 100 * (top - value) / (top - bottom)
  const grid = ticks.map(n => `<span class="pl-grid" style="top:${y(n)}%"><span>${n}%</span></span>`).join('')
  const axis = groups.map((g, i) => `<span class="pl-x" style="left:${g.x}%" data-index="${i}">${g.tick}</span>`).join('')
  // 바깥 SVG의 원은 화면 폭이 달라져도 반지름이 일정하다.
  const lines = series.map((s, j) => {
    const points = groups.map(g => `${g.x},${y(g.rows[j].miss_pct)}`).join(' ')
    return `<polyline data-series="${s.id}" stroke="${s.color}" stroke-width="2.2" fill="none"
      vector-effect="non-scaling-stroke" ${s.dashed ? 'stroke-dasharray="6 4"' : ''} points="${points}"/>`
  }).join('')
  const dots = groups.map((g, i) => `<g data-index="${i}">${g.rows.map((r, j) =>
    `<circle data-series="${series[j].id}" data-miss-pct="${r.miss_pct}" cx="${g.x}%" cy="${y(r.miss_pct)}%" fill="${series[j].color}" r="3"/>`
  ).join('')}</g>`).join('')
  const options = groups.map((g, i) =>
    `<option value="${g.key}" ${i === initial ? 'selected' : ''}>${g.name}</option>`).join('')
  const readouts = series.map(s => `<div>
    <span><i style="color:${s.color}" class="${s.dashed ? 'pl-dash' : ''}"></i>${label(s)}</span>
    <strong data-value="${s.id}"></strong>
  </div>`).join('')
  const headers = [...(daily ? ['날짜', '요청(건)'] : ['용량']), ...series.map(label)]
  const body = groups.map(g => `<tr>
    <th scope="row">${g.name}</th>${daily ? `<td>${count(g.rows[0].requests)}</td>` : ''}
    ${g.rows.map(r => `<td data-miss-pct="${r.miss_pct}">${rate(r.miss_pct)}</td>`).join('')}
  </tr>`).join('')
  return `<section class="pl-panel" data-plot="${kind}">
    <div class="pl-head">
      <h2>${title}</h2>
      <select aria-label="${daily ? '날짜' : '캐시 저장 칸 수'} 선택">${options}</select>
    </div>
    <p>${note}</p>
    <div class="pl-chart" aria-hidden="true">
      ${grid}${axis}
      <span class="pl-guide"></span>
      <svg width="100%" height="100%">
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
        ${dots}
      </svg>
    </div>
    <div class="pl-readout" aria-live="polite" aria-atomic="true">
      <span class="pl-sr"></span>${readouts}
    </div>
    ${table(title, headers, body)}
  </section>`
}

function wireChart(section, groups) {
  const select = section.querySelector('select')
  const chart = section.querySelector('.pl-chart')
  const guide = chart.querySelector('.pl-guide')
  const dots = chart.querySelectorAll('g[data-index]')
  const ticks = chart.querySelectorAll('.pl-x')
  const values = section.querySelectorAll('[data-value]')
  const spoken = section.querySelector('.pl-sr')
  let active = -1
  function inspect(index) {
    if (index === active) return
    const g = groups[index]
    select.selectedIndex = index
    guide.style.left = g.x + '%'
    dots[active]?.classList.remove('is-point')
    ticks[active]?.classList.remove('is-point')
    dots[index].classList.add('is-point')
    ticks[index].classList.add('is-point')
    spoken.textContent = g.name + ' 미스율'
    values.forEach((el, j) => {
      const pct = g.rows[j].miss_pct
      el.textContent = rate(pct)
      el.dataset.missPct = pct
    })
    active = index
  }
  function point(event) {
    const bounds = chart.getBoundingClientRect()
    const target = 100 * (event.clientX - bounds.left) / bounds.width
    let closest = 0
    groups.forEach((g, i) => {
      if (Math.abs(g.x - target) < Math.abs(groups[closest].x - target)) closest = i
    })
    inspect(closest)
  }
  inspect(select.selectedIndex)
  select.addEventListener('change', () => inspect(select.selectedIndex))
  chart.addEventListener('pointermove', point)
  chart.addEventListener('click', point)
}

export function renderPlots(container, data, month) {
  const inMonth = row => row.month === month
  const main = data.전체결과.filter(inMonth)
  const totals = conditions.map(item => match(main, item))
  const byDay = data.날짜별결과.filter(inMonth)
  const dates = [...new Set(byDay.map(r => r.date))].sort()
  const days = dates.map((date, i) => {
    const records = byDay.filter(r => r.date === date)
    return {
      key: date, name: dateLabel(date), tick: `${Number(date.slice(5, 7))}/${date.slice(8)}`,
      x: 100 * i / (dates.length - 1), rows: conditions.map(item => match(records, item))
    }
  })
  const combined = [...main, ...data.보조분석.filter(inMonth)]
  const sizes = [...new Set(combined.map(r => r.capacity))].sort((a, b) => a - b)
  const capacities = sizes.map(capacity => ({
    key: capacity, name: `${capacity}칸`, tick: capacity,
    x: 100 * (capacity - sizes[0]) / (sizes.at(-1) - sizes[0]),
    rows: policies.map(({ policy }) => match(combined, { policy, capacity }))
  }))
  const daily = lineChart({
    kind: 'daily', title: '날짜별 미스율', series: conditions, groups: days,
    note: `${days[0].name}부터 ${days.at(-1).name}까지 ${days.length}일간의 기록입니다. 날짜를 선택하면 그날의 미스율을 비교할 수 있습니다.`,
    ticks: [50, 45, 40, 35, 30, 25, 20], initial: Math.floor(days.length / 2)
  })
  const capacity = lineChart({
    kind: 'capacity', title: '저장 칸 수별 미스율', series: policies, groups: capacities,
    note: '가로축은 저장 칸 수입니다. 한 칸에는 웹 주소의 경로 하나를 보관합니다.',
    ticks: [60, 50, 40, 30, 20], initial: sizes.indexOf(100)
  })
  container.innerHTML = `<div class="plots">${daily}${splitBars(totals)}${capacity}</div>`
  for (const table of container.querySelectorAll('[data-plot="daily"] table, [data-plot="counts"] table')) {
    const columns = table.tHead.rows[0].cells
    const firstMetric = table.closest('[data-plot="daily"]') ? 2 : 1
    for (const row of table.tBodies[0].rows) {
      for (let i = firstMetric; i < row.cells.length; i++) row.cells[i].dataset.heading = columns[i].textContent
    }
  }
  wireChart(container.querySelector('[data-plot="daily"]'), days)
  wireChart(container.querySelector('[data-plot="capacity"]'), capacities)
}
