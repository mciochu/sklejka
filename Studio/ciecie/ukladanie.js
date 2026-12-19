let nestCache = null
const round5 = (x) => +x.toFixed(5)
function boxEdges(ring, w, h) {
  let sides = [[], [], [], []]
  ring.forEach(([x, y], j) => {
    let [u, v] = ring[(j + 1) % ring.length]
    if (Math.abs(x - u) < 1e-7 && (Math.abs(x) < 1e-7 || Math.abs(x - w) < 1e-7))
      sides[x < w / 2 ? 0 : 1].push([Math.min(y, v), Math.max(y, v)])
    if (Math.abs(y - v) < 1e-7 && (Math.abs(y) < 1e-7 || Math.abs(y - h) < 1e-7))
      sides[y < h / 2 ? 2 : 3].push([Math.min(x, u), Math.max(x, u)])
  })
  return sides
}
function matchLength(a, b) {
  let sum = 0
  function compare(side, s, t) {
    for (let u of a.edges[side])
      for (let v of b.edges[side ^ 1])
        sum += Math.max(0, Math.min(s + u[1], t + v[1]) - Math.max(s + u[0], t + v[0]))
  }
  if (Math.abs(a.x + a.w - b.x) < 1e-6) compare(1, a.y, b.y)
  if (Math.abs(b.x + b.w - a.x) < 1e-6) compare(0, a.y, b.y)
  if (Math.abs(a.y + a.h - b.y) < 1e-6) compare(3, a.x, b.x)
  if (Math.abs(b.y + b.h - a.y) < 1e-6) compare(2, a.x, b.x)
  return sum
}
function adjacency(a, list, g, share) {
  let saved = 0
  for (let b of list) {
    let dx = Math.max(a.x - b.x - b.w, b.x - a.x - a.w),
      dy = Math.max(a.y - b.y - b.h, b.y - a.y - a.h)
    if (Math.max(dx, dy) >= g - 1e-6) continue
    if (!share || Math.max(dx, dy) < -1e-6) return -1
    if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) continue
    let m = matchLength(a, b)
    if (m < 0.01) return -1
    saved += m
  }
  return saved
}
function carve(list, b) {
  let free = [],
    r = b.x + b.w,
    d = b.y + b.h
  for (let a of list) {
    let x = a.x + a.w,
      y = a.y + a.h
    if (x <= b.x + 1e-6 || a.x >= r - 1e-6 || y <= b.y + 1e-6 || a.y >= d - 1e-6) {
      free.push(a)
      continue
    }
    if (b.x > a.x + 0.001) free.push({ ...a, w: b.x - a.x })
    if (b.y > a.y + 0.001) free.push({ ...a, h: b.y - a.y })
    if (r < x - 0.001) free.push({ ...a, x: r, w: x - r })
    if (d < y - 0.001) free.push({ ...a, y: d, h: y - d })
  }
  return free.filter(
    (a, j) =>
      !free.some(
        (c, k) =>
          k !== j &&
          a.x >= c.x &&
          a.y >= c.y &&
          a.x + a.w <= c.x + c.w &&
          a.y + a.h <= c.y + c.h &&
          (a.w < c.w || a.h < c.h || k < j)
      )
  )
}
function nest09(order, baseline) {
  let g = p.gap,
    X = p.bw - g,
    Y = p.bh - g,
    share = !!p.shared
  let key = JSON.stringify([X, Y, g, share, p.grain, order.map((a) => [a.j, a.rings])])
  let choices = []
  for (let a of order) {
    choices[a.j] = (p.grain ? [false] : [false, true]).map((rot) => {
      let w = rot ? a.h : a.w,
        h = rot ? a.w : a.h,
        map = ([x, y]) => (rot ? [y - a.b, x - a.l] : [x - a.l, a.t - y])
      return { j: a.j, rot, w, h, edges: boxEdges(a.rings[0].map(map), w, h) }
    })
  }
  let best = null,
    rank = null
  function score(plan, contour = false) {
    let pages = [],
      saved = 0
    for (let a of plan) {
      if (!a || a.x < g - 1e-6 || a.y < g - 1e-6 || a.x + a.w > X + 1e-6 || a.y + a.h > Y + 1e-6) return
      let list = (pages[a.num] ??= []),
        m = contour ? 0 : adjacency(a, list, g, share)
      if (m < 0) return
      list.push(a)
      saved += m
    }
    let area = pages.reduce(
      (n, list) => n + Math.max(...list.map((a) => a.y + a.h)) * Math.max(...list.map((a) => a.x + a.w)),
      0
    )
    if (
      !rank ||
      pages.length < rank.count ||
      (pages.length === rank.count &&
        (saved > rank.saved + 0.0001 || (Math.abs(saved - rank.saved) < 0.0001 && area < rank.area)))
    ) {
      best = plan
      rank = { count: pages.length, saved, area }
    }
  }
  if (nestCache?.key === key) best = nestCache.best
  else {
    let first = baseline.map((a, j) => {
      let m = limits(a.poly)
      return { ...choices[j][+a.rot || 0], x: m.l, y: m.b, num: a.num }
    })
    score(first)
    if (share) {
      let compact = []
      for (let a of first.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
        let group = compact.filter((b) => b.num === a.num),
          selected = a,
          most = -1
        for (let dx of [0, g, 2 * g])
          for (let dy of [0, g, 2 * g]) {
            let b = { ...a, x: a.x - dx, y: a.y - dy }
            if (b.x < g || b.y < g) continue
            let m = adjacency(b, group, g, true)
            if (m > most) {
              most = m
              selected = b
            }
          }
        compact.push(selected)
      }
      score(compact)
    }
    let sorts = [
      (a) => Math.max(a.w, a.h),
      (a) => a.w * a.h,
      (a) => a.h,
      (a) => a.w,
      (a) => Math.min(a.w, a.h)
    ]
    for (let sort of sorts.slice(0, order.length > 60 ? 1 : 5))
      for (let style of [0, 1]) {
        let bins = [],
          plan = []
        for (let item of order.slice().sort((a, b) => sort(b) - sort(a))) {
          let pick = null,
            cost = Infinity
          for (let n = 0; n <= bins.length && !pick; n++) {
            let bin = bins[n] || { free: [{ x: g, y: g, w: X - g, h: Y - g }], used: [] }
            for (let r of bin.free)
              for (let shape of choices[item.j]) {
                let { w, h } = shape
                if (w > r.w + 1e-6 || h > r.h + 1e-6) continue
                for (let dx of [0, g])
                  for (let dy of [0, g]) {
                    if (w + dx > r.w + 1e-6 || h + dy > r.h + 1e-6) continue
                    let a = { ...shape, x: r.x + dx, y: r.y + dy, num: n },
                      m = adjacency(a, bin.used, g, share)
                    if (m < 0) continue
                    let loss =
                      (style
                        ? a.y + h + 0.0001 * a.x
                        : Math.min(r.w - w, r.h - h) + 0.001 * (r.w * r.h - w * h)) -
                      (style ? 0.5 : 4) * m
                    if (loss < cost) {
                      cost = loss
                      pick = { a, bin }
                    }
                  }
              }
          }
          if (!pick) break
          let { a, bin } = pick
          bins[a.num] = bin
          bin.used.push(a)
          bin.free = carve(bin.free, a)
          plan.push(a)
        }
        if (plan.length === order.length) score(plan)
      }
    const boxes = best
    let tried=false
    // Również przy wspólnym cięciu pierwszeństwo ma mniejsza liczba arkuszy.
    // Przy remisie zachowujemy wariant z dłuższymi wspólnymi krawędziami.
    if (!share || !rank || rank.count>1 || !rank.saved) {
      nestContours(order, X, Y, g, plan => {tried=true;score(plan, true)})
      if (best !== boxes && !nestVerify(best, order, g)) best = boxes
    }
    const method=best!==boxes?'Dopasowanie po obrysach':rank?.saved?'Wspólne krawędzie':
      tried?'Układ prostokątny po porównaniu obrysów':order.length===1?'Jedna część':'Układ prostokątny'
    nestCache = { key, best, method }
  }
  if (!best) return null
  let result = []
  for (let a of best) {
    let b = order.find((u) => u.j === a.j),
      map = (l) =>
        l.map(([u, v]) => {
          const [x,y]=nestPoint(b,a.rot,a.flip,u,v)
          return [a.x+x,a.y+y]
        })
    result[a.j] = { num: a.num, rot: a.rot, angle:(a.rot?90:0)+(a.flip?180:0), depth:a.depth||0,
      poly: b.rings.map(map), marks: b.markRings.map(map) }
  }
  return result
}

// Split collinear edges at every endpoint before tracing the union.
