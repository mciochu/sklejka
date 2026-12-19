function bearing(o) {
  return (o.r + (o.rz || 0) + 720) % 360
}
function raw(o, u, v, s = 0) {
  let a = unrotated(o, u, v, s)
  if (!o.rz || tilted(o)) return a
  let m = unrotated(o, o.w / 2, o.h / 2, p.t / 2),
    j = (((o.rz / 90) % 4) + 4) % 4,
    x = a[0] - m[0],
    y = a[1] - m[1]
  return [m[0] + [x, -y, -x, y][j], m[1] + [y, x, -y, -x][j], a[2]]
}
function unrotated(o, u, v, s = 0) {
  if (o.r === 'Płasko') return [o.x + u, o.y + v, o.z + s]
  let j = o.r / 90,
    a = [1, 0, -1, 0][j],
    b = [0, 1, 0, -1][j]
  return [o.x + a * u + b * s, o.y + b * u - a * s, o.z + v]
}
function rect(x, y, w, h) {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ]
}
function tabsAt(o) {
  let a = o.w * 0.09
  return [o.w * 0.3, o.w * 0.7].map((x) => [x - a, x + a])
}
let links = [],
  features = new Map()
function vertical(o) {
  return o.r !== 'Płasko' && !tilted(o) && !o.radius && o.auto !== false
}
function sideHeight(o) {
  return o.h * (o.shape === 'Prosta' ? 1 : 0.75)
}
function local(o, x, y) {
  let a = raw(o, 1, 0),
    b = o.r === 'Płasko' ? raw(o, 0, 1) : raw(o, 0, 0, 1),
    [u0, v0] = raw(o, 0, 0)
  return [a, b].map(([u, v]) => (x - u0) * (u - u0) + (y - v0) * (v - v0))
}
function rebuild() {
  links = []
  features = new Map(
    p.parts.map((o) => [o, { sides: [[], []], bottom: [], top: [], slots: [], cuts: [] }])
  )
  let t = p.t,
    eps = 0.0001,
    eq = (a, b) => Math.abs(a - b) < eps
  frameLinks()
  if (p.auto === false) {
    nietLinks()
    return
  }
  let walls = p.parts.filter((a) => vertical(a) && !a.hinge),
    plates = p.parts.filter(
      (o) => o.r === 'Płasko' && !tilted(o) && ['Prosta', 'Własna'].includes(o.shape) && o.auto !== false
    )
  function record(a, b, type, line) {
    links.push({ a, b, type, line })
  }
  for (let a of walls) {
    let F = features.get(a)
    for (let b of plates) {
      let top = eq(a.z + a.h, b.z) && ['Prosta', 'Własna'].includes(a.shape)
      if (!top && !eq(a.z, b.z + t)) continue
      let slots = [],
        tabs = [],
        z = top ? a.h : 0
      for (let [l, r] of customTabs(a, top)) {
        let slot = rect(l, -p.g / 2, r - l, t + p.g).map(([u, s]) => {
          let [x, y] = raw(a, u, z, s)
          return local(b, x, y)
        })
        if (
          (b.shape !== 'Własna' ||
            (slot.every((v) => inside(v, outline2.base(b))) && !collide(slot, outline2.base(b)))) &&
          slot.every(([x, y]) => x > eps && y > eps && x < b.w - eps && y < b.h - eps)
        ) {
          slots.push(slot)
          tabs.push([l, r])
        }
      }
      if (!slots.length || F[top ? 'top' : 'bottom'].length) continue
      F[top ? 'top' : 'bottom'] = tabs
      features.get(b).slots.push(...slots)
      record(a, b, 'Czopy × ' + tabs.length, [raw(a, 0, z), raw(a, a.w, z)])
    }
    for (let b of walls) {
      if (a === b || bearing(a) % 180 === bearing(b) % 180) continue
      let low = Math.max(a.z, b.z)
      for (let side of [0, 1]) {
        let u = side ? a.w : 0,
          sg = side ? -1 : 1,
          edge = F.sides[side]
        if (edge.length) continue
        let [v, s] = local(b, ...raw(a, u, 0, t / 2)),
          depth = local(b, ...raw(a, u + sg * t, 0, t / 2))[1]
        let inside = (eq(s, 0) && eq(depth, t)) || (eq(s, t) && eq(depth, 0))
        let flush = (eq(s, 0) && eq(depth, -t)) || (eq(s, t) && eq(depth, 2 * t))
        if (!inside && !flush) continue
        let index = eq(v, t / 2) ? 0 : eq(v, b.w - t / 2) ? 1 : -1
        let high = Math.min(
            a.z + cornerHeight(a, side),
            b.z + (index >= 0 ? cornerHeight(b, index) : sideHeight(b))
          ),
          L = high - low
        if (L < Math.max(3 * t, 5) || (index < 0 && b.shape === 'Własna')) continue
        let line = [raw(a, u, low - a.z, t / 2), raw(a, u, high - a.z, t / 2)]
        if (index >= 0 && inside) {
          let other = features.get(b).sides[index]
          if (other.length) continue
          let N = Math.max(3, Math.round(L / p.n / 2) * 2 + 1)
          for (let k = 0; k < N; k++) {
            let start = low + (L * k) / N,
              end = low + (L * (k + 1)) / N
            if (k % 2) edge.push([start - a.z, end - a.z, t])
            else other.push([start - b.z, end - b.z, t])
          }
          record(a, b, 'Ząbki · ' + N, line)
        } else if (v > 1.5 * t && v < b.w - 1.5 * t) {
          let slots = features.get(b).slots,
            last = low
          for (let [start, end] of [
            [0.21, 0.39],
            [0.61, 0.79]
          ]) {
            let m = low + start * L,
              n = low + end * L
            if (inside) edge.push([last - a.z, m - a.z, t])
            else edge.push([m - a.z, n - a.z, -t])
            slots.push(rect(v - (t + p.g) / 2, m - b.z, t + p.g, n - m))
            last = n
          }
          if (inside) edge.push([last - a.z, high - a.z, t])
          record(a, b, 'Wpusty × 2', line)
        }
      }
    }
  }
  solveDoors()
  applyCrosses()
  ringJoin()
  nietLinks()
}
function geom(o) {
  let f = features.get(o),
    { w, h, shape } = o,
    t = p.t,
    H = sideHeight(o)
  function side(j) {
    let out = [],
      offset = j ? w - (f.trim?.[1] || 0) : f.trim?.[0] || 0,
      sg = j ? -1 : 1,
      y = 0
    for (let [l, r, d] of f.sides[j]) {
      if (l > y + 0.00001) out.push([offset, y], [offset, l])
      out.push([offset + sg * d, l], [offset + sg * d, r])
      y = r
    }
    if (y < H - 0.00001) out.push([offset, y], [offset, H])
    return out
  }
  let a = side(0).reverse(),
    b = side(1),
    outer = [...a]
  for (let [x, y] of f.bottom) outer.push([x, 0], [x, -t], [y, -t], [y, 0])
  outer.push(...b)
  for (let [x, y] of f.top.slice().reverse()) outer.push([y, h], [y, h + t], [x, h + t], [x, h])
  if (shape === 'Domek') outer.push([w / 2, h])
  if (shape === 'Łuk')
    for (let j = 1; j < 40; j++) {
      let r = (Math.PI * j) / 40
      outer.push([w / 2 + (w / 2) * Math.cos(r), H + (h - H) * Math.sin(r)])
    }
  if (shape === 'Własna')
    outer = (
      o.points || [
        [0, 0],
        [100, 0],
        [75, 100],
        [0, 100]
      ]
    ).map(([x, y]) => [(x * w) / 100, (y * h) / 100])
  if (shape === 'Własna' && (f.sides.some((l) => l.length) || f.top.length || f.bottom.length))
    outer = cutCustom(outer, f, t)
  if (o.radius && shape === 'Prosta') outer = roundRect(w, h, o.radius)
  if (o.hinge && doorOK(o)) outer = doorOutline(o)
  let holes = o.holes.filter((v) => !v.engrave).map(opening)
  let rings = [notch(outer, f.cuts), ...holes, ...f.slots]
  return computedPattern(o, rings)
}
function limits(a) {
  let x = a[0].map((v) => v[0]),
    y = a[0].map((v) => v[1]),
    l = Math.min(...x),
    r = Math.max(...x),
    b = Math.min(...y),
    t = Math.max(...y)
  return { l, r, b, t, w: r - l, h: t - b }
}
function assist(key) {
  if (!magnet || tilted(q) || (!vertical(q) && q.r !== 'Płasko')) return
  let best = Math.min(3.2, 7 / S),
    delta = 0
  function consider(d) {
    if (Math.abs(d) < best) {
      best = Math.abs(d)
      delta = d
    }
  }
  for (let b of p.parts)
    if (b !== q && !tilted(b)) {
      if (key === 'z') {
        if (vertical(q) && b.r === 'Płasko') {
          consider(b.z + p.t - q.z)
          consider(b.z - q.h - q.z)
        }
        if (vertical(b) && q.r === 'Płasko') {
          consider(b.z - p.t - q.z)
          consider(b.z + b.h - q.z)
        }
        if (vertical(b) && vertical(q)) consider(b.z - q.z)
      } else if (vertical(b) && vertical(q) && bearing(q) % 180 !== bearing(b) % 180) {
        let axis = key === 'x' ? 0 : 1
        for (let u of [p.t / 2, q.w - p.t / 2])
          for (let v of [p.t / 2, b.w - p.t / 2]) {
            let a = raw(q, u, 0, p.t / 2),
              c = raw(b, v, 0, p.t / 2)
            if (Math.abs(c[1 - axis] - a[1 - axis]) < 5) consider(c[axis] - a[axis])
          }
      }
    }
  q[key] = +(q[key] + delta).toFixed(5)
}
