function layout() {
  rebuild()
  let items = p.parts.map(geom),
    bad = false,
    placed = [],
    pages = [],
    gap = p.gap
  findings = []
  function issue(o, msg, fatal = true) {
    let j = p.parts.indexOf(o)
    if (!findings.some((a) => a.j === j && a.msg === msg)) findings.push({ j, msg, fatal })
    if (fatal) bad = true
  }
  let length = 0,
    material = 0
  let order = items
    .map((rings, j) => {
      if (!drag) geometryCheck(p.parts[j], rings, issue)
      for (let [k, l] of rings.entries()) {
        material += area(l) * (k ? -1 : 1)
        for (let [m, [x, y]] of l.entries()) {
          let [u, v] = l[(m + 1) % l.length]
          length += Math.hypot(x - u, y - v)
        }
      }
      let o = p.parts[j],
        markRings = marksOf(o)
      if (o.ntKey && millReverse(o)) {
        const flip = (l) => l.map(([u, v]) => [o.w - u, v]).reverse()
        rings = rings.map(flip)
        markRings = markRings.map(flip)
      }
      return { j, rings, markRings, ...limits(rings) }
    })
    .sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h))
  if (!drag) scanAssembly(items, issue)
  if (p.bx?.issues?.length)
    issue(p.parts[0], 'Model uproszczony. Użyj SVG generatora, żeby zachować oryginalne cięcia.', true)
  if (p.unit)
    issue(
      p.parts[0],
      'Podgląd proporcjonalny. Wybierz Dopasuj do sklejki i zastosuj rozmiar przed cięciem.'
    )
  for (let a of order) {
    let best
    for (let num = 0; num <= pages.length && !best; num++) {
      let list = pages[num] || [{ x: gap, y: gap, w: p.bw - 2 * gap, h: p.bh - 2 * gap }]
      for (let [k, r] of list.entries())
        for (let rot of p.grain ? [false] : [false, true]) {
          let w = rot ? a.h : a.w,
            h = rot ? a.w : a.h
          if (w > r.w + eps2 || h > r.h + eps2) continue
          let score = r.w * r.h - w * h + Math.min(r.w - w, r.h - h) * 0.01
          if (!best || score < best.score) best = { score, k, r, w, h, num, rot, list }
        }
    }
    if (!best) {
      issue(
        p.parts[a.j],
        'Za duży element na arkusz · potrzeba ' +
          fmt(a.w + 2 * gap) +
          ' × ' +
          fmt(a.h + 2 * gap) +
          ' mm z marginesami'
      )
      placed[a.j] = {
        num: 0,
        oversized: true,
        marks: [],
        poly: a.rings.map((l) => l.map(([x, y]) => [x - a.l, a.t - y]))
      }
      continue
    }
    let { k, r, w, h, num, rot, list } = best
    pages[num] = list
    list.splice(k, 1)
    let dw = r.w - w - gap,
      dh = r.h - h - gap
    if (dw > 0) list.push({ x: r.x + w + gap, y: r.y, w: dw, h: dw > dh ? r.h : h })
    if (dh > 0) list.push({ x: r.x, y: r.y + h + gap, w: dw > dh ? w : r.w, h: dh })
    let place = (l) =>
      l.map(([x, y]) => (rot ? [r.x + y - a.b, r.y + x - a.l] : [r.x + x - a.l, r.y + a.t - y]))
    placed[a.j] = { num, rot, poly: a.rings.map(place), marks: a.markRings.map(place) }
  }
  let nested = fitLantern(order, gap)
  if (nested) placed = nested
  let count = nested ? 1 : Math.max(1, pages.length)
  if (order.length && !drag && !bad) {
    let plan = nest09(order, placed)
    if (plan) {
      placed = plan
      count = Math.max(...plan.map((a) => a.num)) + 1
    } else issue(null, 'Nie można potwierdzić odstępów i granic arkusza.')
  }
  let cuts = Array.from({ length: count }, (_, n) =>
    p.shared && !bad && !drag ? commonLines(placed.filter((a) => a.num === n)) : { shared: [], saved: 0 }
  )
  let saved = cuts.reduce((v, a) => v + a.saved, 0)
  length = Math.max(0, length - saved)
  page = Math.min(page, count - 1)
  let minutes = p.speed ? (length * p.passes) / p.speed : 0
  bill = {
    saved,
    length,
    material,
    count,
    minutes,
    cost: p.sheetPrice * count + (minutes * p.rate) / 60
  }
  currentLayout = { cuts, items: placed.map((a) => a.poly), placed, count, bad }
  return currentLayout
}
function output(n = page) {
  exportJob(false, n)
}
