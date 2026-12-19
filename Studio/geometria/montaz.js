// Złącza na prostych fragmentach własnych konturów, bez modyfikowania źródłowych węzłów.
function customEdges(o, axis, value) {
  let l = outline2.base(o),
    result = []
  l.forEach((v, j) => {
    let a = l[(j + 1) % l.length]
    if (Math.max(Math.abs(v[axis] - value), Math.abs(a[axis] - value)) < 1e-5)
      result.push([v[1 - axis], a[1 - axis]].sort((a, b) => a - b))
  })
  return result
}
function customTabs(o, top) {
  if (o.shape !== 'Własna') return tabsAt(o)
  let m = 3 + kerf(),
    out = []
  for (let [a, b] of customEdges(o, 1, top ? o.h : 0)) {
    let L = b - a
    if (L < 3 * m) continue
    if (L < 6 * m) out.push([a + L * 0.29, b - L * 0.29])
    else out.push(...tabsAt({ w: L }).map((pair) => pair.map((v) => v + a)))
  }
  return out
}
function cornerHeight(o, side) {
  if (o.shape !== 'Własna') return sideHeight(o)
  return customEdges(o, 0, side ? o.w : 0).find((a) => a[0] < 1e-5)?.[1] || 0
}
function cutCustom(l, f, t) {
  let W = Math.max(...l.map((v) => v[0])),
    H = Math.max(...l.map((v) => v[1]))
  function corner(x, y) {
    if (x > 1e-5 && x < W - 1e-5) return [x, y]
    let right = x > 1e-5,
      cuts = f.sides[+right]
    let hit = cuts.find(([a, b]) => Math.abs(a - y) < 1e-5 || Math.abs(b - y) < 1e-5)
    return [hit ? x + (right ? -1 : 1) * hit[2] : x, y]
  }
  return l.flatMap(([x, y], j) => {
    let [u, v] = l[(j + 1) % l.length],
      start = [corner(x, y)]
    if (Math.abs(y - v) < 1e-5) {
      let top = y > 1e-5,
        sg = Math.sign(u - x)
      let tabs = (top ? f.top : f.bottom).filter(([a, b]) => a > Math.min(x, u) && b < Math.max(x, u))
      if (top && Math.abs(y - H) > 1e-5) return start
      for (let [a, b] of sg > 0 ? tabs : tabs.reverse()) {
        if (sg < 0) [a, b] = [b, a]
        let z = y + (top ? t : -t)
        start.push([a, y], [a, z], [b, z], [b, y])
      }
    } else if (Math.abs(u - x) < 1e-5 && Math.min(y, v) < 1e-5) {
      let right = x > 1e-5
      if (right && Math.abs(x - W) > 1e-5) return start
      let points = []
      for (let [a, b, d] of f.sides[+right]) {
        let z = x + (right ? -d : d)
        if (a > 1e-5) points.push([x, a], [z, a])
        if (b < Math.max(v, y) - 1e-5) points.push([z, b], [x, b])
      }
      start.push(...(v < y ? points.reverse() : points))
    }
    return start
  })
}
function attachAt(where) {
  let b = p.parts[+$('target').value]
  if (
    !b ||
    !q ||
    q === b ||
    q.locked ||
    tilted(b) ||
    q.hinge ||
    b.hinge ||
    q.ntWall ||
    q.ntBase ||
    mates(q).length > 1
  )
    return alert('Wybierz dwie części bez zawiasów, pochylenia i blokad grupy.')
  let pos,
    r,
    z,
    flat = b.r === 'Płasko'
  // W generatorach palce są już częścią konturu. Nie wycinaj drugiego zestawu.
  if (q.bxHome || b.bxHome) {
    if (!q.bxHome || !b.bxHome)
      return alert('Wybierz dwie części generatora lub ustaw położenie ręcznie.')
    if (flat) {
      let along = where === 'left' || where === 'right',
        u = along ? (where === 'left' ? 0 : b.w - p.t) : (b.w - q.w) / 2
      let v = along ? (b.h - q.w) / 2 : where === 'center' ? b.h : where === 'base' ? p.t : b.h / 2
      pos = raw(b, u, v)
      r = ((b.rz || 0) + 360 + (along ? 90 : 0)) % 360
      z = b.z
    } else {
      pos = raw(b, where === 'left' ? 0 : where === 'center' ? (b.w - p.t) / 2 : b.w - p.t, 0, p.t)
      r = (bearing(b) + 90) % 360
      z = b.z
    }
    push()
    Object.assign(q, { x: pos[0], y: pos[1], z, r, rx: 0, ry: 0, rz: 0, auto: false })
    resetView()
    ui()
    return
  }
  if (where === 'base') {
    if (!flat) return alert('Wybierz poziomą płytę na liście.')
    pos = raw(b, (b.w - q.w) / 2, (b.h + p.t) / 2)
    r = ((b.rz % 360) + 360) % 360
    z = b.z + p.t
  } else {
    if (flat) return alert('Wybierz pionową część albo użyj „Na płycie”.')
    pos = raw(b, where === 'left' ? 0 : where === 'center' ? (b.w - p.t) / 2 : b.w - p.t, 0, p.t)
    r = (bearing(b) + 90) % 360
    z = b.z
  }
  let before = structuredClone(p)
  Object.assign(q, { x: pos[0], y: pos[1], z, r, rx: 0, ry: 0, rz: 0, auto: true })
  b.auto = true
  p.auto = true
  rebuild()
  if (!links.some((l) => [l.a, l.b].includes(q) && [l.a, l.b].includes(b))) {
    p = before
    ui()
    return alert('Tu nie mieści się złącze. Sprawdź prostą krawędź, długość i marginesy.')
  }
  hist.push(JSON.stringify(before))
  if (hist.length > 60) hist.shift()
  redoList = []
  resetView()
  ui()
}
function placeBase() {
  if (!canAddParts()) return
  if (
    !q ||
    tilted(q) ||
    q.r === 'Płasko' ||
    q.locked ||
    q.hinge ||
    q.ntWall ||
    q.bxHome ||
    mates(q).length > 1
  )
    return alert('Wybierz odblokowaną pionową ścianę bez zawiasu.')
  if (!customTabs(q, false).length) return alert('Potrzeba szerszego prostego odcinka u dołu.')
  let b = planeBounds(q, [outline2.base(q)]),
    gap = Math.max(9, 2 * p.t + 3),
    d = Math.max(24, q.h * 0.17)
  let dx = b[0][1] - b[0][0],
    dy = b[1][1] - b[1][0],
    mx = dx > dy ? gap : d,
    my = dx > dy ? d : gap
  let plate = part(
    'Podstawa · ' + q.name,
    dx + 2 * mx,
    dy + 2 * my,
    b[0][0] - mx,
    b[1][0] - my,
    q.z - p.t,
    'Płasko'
  )
  push()
  p.auto = q.auto = true
  p.parts.push(plate)
  view = null
  ui()
}
function searchParts(text) {
  let filter = bxNorm(text)
  Array.from($('list').children).forEach(
    (a, j) => (a.hidden = !bxNorm(p.parts[j].name).includes(filter))
  )
}

// Wpusty w podstawie powstają na bieżąco z projekcji rzeczywistych czopów.
// Stykające się czopy warstw jednego muru mają jedno wspólne gniazdo.
function dynamicMortises(base) {
  let slots = []
  for (let a of p.parts) {
    if (!a.ntWall || !a.points || tilted(a) || Math.abs(a.z - base.z) > 0.001) continue
    let points = a.points.map(([u, v]) => [(a.w * u) / 100, (a.h * v) / 100]),
      count = 0
    for (let [index, [u, z]] of points.entries()) {
      let [v, h] = points[(index + 1) % points.length]
      if (Math.max(Math.abs(h), Math.abs(z)) > 0.00001 || Math.abs(u - v) < 0.001) continue
      let loop = [
        [u, 0],
        [v, 0],
        [v, p.t],
        [u, p.t]
      ].map(([x, s]) => local(base, ...raw(a, x, 0, s)))
      let m = limits([loop]),
        near = (v, w) => Math.abs(v - w) < 0.00001
      let old = slots.find(
        (b) =>
          a.ntGroup &&
          a.ntGroup === b.group &&
          ((near(b.l, m.l) && near(b.r, m.r) && (near(b.t, m.b) || near(b.b, m.t))) ||
            (near(b.b, m.b) && near(b.t, m.t) && (near(b.r, m.l) || near(b.l, m.r))))
      )
      if (old) {
        old.l = Math.min(old.l, m.l)
        old.r = Math.max(old.r, m.r)
        old.b = Math.min(old.b, m.b)
        old.t = Math.max(old.t, m.t)
      } else slots.push({ ...m, group: a.ntGroup })
      count++
    }
    if (count)
      links.push({ a, b: base, type: 'Czopy × ' + count, line: [raw(a, 0, p.t), raw(a, a.w, p.t)] })
  }
  for (let m of slots)
    features.get(base).slots.push(rect(m.l - p.g / 2, m.b - p.g / 2, m.r - m.l + p.g, m.t - m.b + p.g))
}
