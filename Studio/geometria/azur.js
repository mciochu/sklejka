// models
const motifNames = {
  net: 'Kratka',
  hex: 'Plaster',
  circle: 'Koła',
  slot: 'Szczeliny',
  rect: 'Prostokąty',
  diamond: 'Romby',
  star: 'Gwiazdy',
  arch: 'Łuki',
  cross: 'Krzyże'
}
const motifIcons = {
  net: 'M0 10L8 2 24 18 32 10 24 2 8 18Z M8 2L0 10M32 10L24 18',
  hex: 'M2 10L6 3H14L18 10 14 17H6Z M18 10L22 3H30M18 10L22 17H30',
  circle: 'M3 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0 M19 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
  slot: 'M5 5V15a2 2 0 0 0 4 0V5a2 2 0 0 0 -4 0M14 5V15a2 2 0 0 0 4 0V5a2 2 0 0 0 -4 0M23 5V15a2 2 0 0 0 4 0V5a2 2 0 0 0 -4 0',
  rect: 'M2 4H14V16H2Z M18 4H30V16H18Z',
  diamond: 'M2 10L9 2 16 10 9 18Z M18 10L24 2 30 10 24 18Z',
  star: 'M16 1L19 7 26 8 21 12 22 19 16 16 10 19 11 12 6 8 13 7Z',
  arch: 'M3 18V8a6 6 0 0 1 12 0V18Z M19 18V8a5 5 0 0 1 10 0V18Z',
  cross: 'M12 2H20V6H25V14H20V18H12V14H7V6H12Z'
}
const numBound = (v, lo, hi, def) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def)
function normalizeMotif(a = {}) {
  let out = {
    type: Object.hasOwn(motifNames, a.type) ? a.type : 'net',
    enabled: a.enabled !== false,
    stagger: !!a.stagger,
    turn: !!a.turn,
    full: !!a.full,
    even: a.even !== false
  }
  for (let k of ['left', 'right', 'up', 'down']) out[k] = numBound(a[k], 3, 5000, 6)
  if (out.even) out.right = out.up = out.down = out.left
  out.web = numBound(a.web, 3, 500, 4)
  out.cols = Math.round(numBound(a.cols, 1, 32, 3))
  out.rows = Math.round(numBound(a.rows, 0, 48, 0))
  out.w = numBound(a.w, 3, 5000, 12)
  out.h = numBound(a.h, 3, 5000, 20)
  out.fixed = !!a.fixed
  out.gx = numBound(a.gx, 0, 500, 0)
  out.gy = numBound(a.gy, 0, 500, 0)
  return out
}
function defaultMotif(o, small = false, cols = 3) {
  return normalizeMotif({
    left: small ? 4.5 : 7,
    web: small ? 3.5 : 4.5,
    cols: small ? 2 : cols,
    rows: small ? 1 : 0
  })
}
function kerf() {
  return numBound(p.kerf, 0, 2, 0.2)
}
function separation(a, b) {
  return Math.max(a.l - b.r, b.l - a.r, a.b - b.t, b.b - a.t)
}
function clearance(a, b) {
  if (collide(a, b)) return 0
  return Math.min(distanceTo(a, b), distanceTo(b, a))
}
function cutGrid(o, a) {
  let z = kerf() / (p.unit || 1) + 0.0001,
    margin = (k) => a[k] + z,
    x0 = margin('left'),
    y0 = margin('down'),
    W = o.w - x0 - margin('right'),
    H = o.h - y0 - margin('up'),
    web = a.web + z
  let cols = a.cols,
    rows = a.rows || Math.max(1, Math.min(48, Math.round((H * cols) / Math.max(W, 1))))
  let out = { cols, rows, paths: [], skipped: 0, web, nearest: Infinity }
  if (W < 3 || H < 3 || cols * rows > (a.type === 'net' ? 230 : 450)) return out
  if (a.type === 'net') {
    let dx = W / cols,
      dy = H / rows
    let f = 1 - web * Math.hypot(1 / dx, 1 / dy)
    if (a.fixed) {
      let ratio = 1 + web * Math.hypot(1 / a.w, 1 / a.h)
      dx = a.w * ratio
      dy = a.h * ratio
      f = 1 / ratio
      if (!a.rows) {
        rows = Math.min(48, Math.floor(H / dy))
        out.rows = rows
      }
      if (rows < 1 || cols * rows > 230 || cols * dx > W + 0.00001 || rows * dy > H + 0.00001) return out
      x0 += (W - cols * dx) / 2
      y0 += (H - rows * dy) / 2
      W = cols * dx
      H = rows * dy
    }
    let u = (dx * f) / 2,
      v = (dy * f) / 2
    if (Math.min(u, v) < 1.5) return out
    for (let j = 0; j <= 2 * rows; j++)
      for (let k = j % 2; k <= 2 * cols; k += 2) {
        let x = (k * dx) / 2,
          y = (j * dy) / 2
        let pts = [
          [x - u, y],
          [x, y - v],
          [x + u, y],
          [x, y + v]
        ].filter(([s, t]) => s >= -1e-6 && s <= W + 1e-6 && t >= -1e-6 && t <= H + 1e-6)
        if (pts.length < 4) {
          if (a.full) continue
          if (pts.length === 2) pts.push([x, y])
        }
        let m = limits([pts]),
          cx = (m.l + m.r) / 2,
          cy = (m.b + m.t) / 2
        if (Math.min(m.w, m.h) < 3 || (pts.length === 3 && (area(pts) * 2) / Math.hypot(m.w, m.h) < 3)) {
          out.skipped++
          continue
        }
        pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx))
        out.paths.push(pts.map(([s, t]) => [x0 + s, y0 + t]))
      }
    out.size = [2 * u, 2 * v]
    return out
  }
  let sx = web + a.gx,
    sy = web + a.gy
  let hex = a.type === 'hex' && a.stagger && cols > 1 && !a.turn
  let pitch = hex ? 0.75 : 1
  let w = (W - (cols - 1) * sx) / cols,
    h = (H - (rows - 1) * sy) / (1 + (rows - 1) * pitch)
  if (a.fixed) {
    w = a.w
    h = a.type === 'circle' ? a.w : a.h
    if (!a.rows) {
      rows = Math.min(48, Math.floor((H - h) / (h * pitch + sy)) + 1)
      out.rows = rows
    }
    if (rows < 1 || rows * cols > 450) return out
  }
  let span = h + (rows - 1) * (h * pitch + sy)
  if (Math.min(w, h) < 3 || w * cols + sx * (cols - 1) > W + 0.00001 || span > H + 0.00001) return out
  let ox = x0 + (W - w * cols - sx * (cols - 1)) / 2,
    oy = y0 + (H - span) / 2
  let U = a.turn ? h : w,
    V = a.turn ? w : h
  let pts
  switch (a.type) {
    case 'circle': {
      let r = Math.min(U, V) / 2
      pts = Array.from({ length: 48 }, (_, k) => [
        U / 2 + Math.cos((k * Math.PI) / 24) * r,
        V / 2 + Math.sin((k * Math.PI) / 24) * r
      ])
      break
    }
    case 'slot': {
      let width = a.fixed ? U : Math.max(3, Math.min(U, V * 0.32))
      pts = roundRect(width, V, Math.min(width, V) / 2 - 0.001).map(([x, y]) => [x + (U - width) / 2, y])
      break
    }
    case 'rect':
      pts = rect(0, 0, U, V)
      break
    case 'hex':
      pts = [
        [0.5, 0],
        [1, 0.25],
        [1, 0.75],
        [0.5, 1],
        [0, 0.75],
        [0, 0.25]
      ].map(([x, y]) => [U * x, V * y])
      break
    case 'cross':
      pts = [
        [1, 0],
        [2, 0],
        [2, 1],
        [3, 1],
        [3, 2],
        [2, 2],
        [2, 3],
        [1, 3],
        [1, 2],
        [0, 2],
        [0, 1],
        [1, 1]
      ].map(([x, y]) => [(U * x) / 3, (V * y) / 3])
      if (Math.min(U, V) < 9) return out
      break
    case 'arch': {
      let r = Math.min(V * 0.7, U / 2)
      pts = [
        [0, 0],
        [U, 0],
        ...Array.from({ length: 17 }, (_, j) => [
          (U / 2) * (1 + Math.cos((Math.PI * j) / 16)),
          V - r + r * Math.sin((Math.PI * j) / 16)
        ])
      ]
      break
    }
    default:
      pts = opening({
        type: a.type === 'star' ? 'Gwiazda' : 'Romb',
        x: U / 2,
        y: V / 2,
        size: U,
        height: V
      })
  }
  if (a.turn) pts = pts.map(([u, v]) => [V - v, u])
  let bounds = limits([pts])
  out.size = [bounds.w, bounds.h]
  if (Math.min(...out.size) < 2.99999) return out
  for (let j = 0; j < rows; j++) {
    let shift = a.stagger && j % 2 && cols > 1 ? 1 : 0
    for (let k = 0; k < cols - shift; k++) {
      let x = ox + (k + shift * 0.5) * (w + sx),
        y = oy + j * (h * pitch + sy)
      out.paths.push(pts.map(([u, v]) => [x + u, y + v]))
    }
  }
  return out
}
const memoPattern = new WeakMap()
function gridForWall(o, a) {
  const u = p.unit || 1
  function usable(b) {
    let [l, r] = features.get(b).trim || [0, 0],
      gap = b.hinge?.gap || 0
    return { w: (b.w - l - r) / u, h: (b.h - 2 * gap) / u, x: l / u, y: gap / u }
  }
  let own = usable(o),
    w = own.w,
    h = own.h
  if (p.kind === 'latarnia' && o.butt) {
    for (let b of p.parts)
      if (b.butt && b.role >= 6 === o.role >= 6 && b.pattern?.enabled && b.pattern.type === a.type) {
        let m = usable(b)
        w = Math.min(w, m.w)
        h = Math.min(h, m.h)
      }
  }
  let grid = cutGrid({ w, h }, a)
  if (p.kind === 'latarnia' && o.butt && !a.fixed && (!grid.paths.length || grid.skipped)) {
    let best
    for (let c = a.cols; c >= 1 && !best; c--) {
      let n =
        a.rows ||
        Math.max(
          1,
          Math.min(
            48,
            Math.round(
              ((h - a.up - a.down - (2 * kerf()) / u) * c) /
                Math.max(1, w - a.left - a.right - (2 * kerf()) / u)
            )
          )
        )
      for (let r = n; r >= 1; r--) {
        let g = cutGrid({ w, h }, { ...a, cols: c, rows: r, full: true })
        if (g.paths.length && !g.skipped) {
          best = g
          break
        }
      }
    }
    if (best) grid = best
  }
  grid.paths = grid.paths.map((l) =>
    l.map(([x, y]) => [(x + own.x + (own.w - w) / 2) * u, (y + own.y + (own.h - h) / 2) * u])
  )
  grid.web *= u
  if (grid.size) grid.size = grid.size.map((v) => v * u)
  return grid
}
function miniature(src, k) {
  let d = structuredClone(src)
  d.unit = (d.unit || 1) * k
  if (d.t * k < 0.099999 || d.unit > 100)
    throw Error('Grubość miniatury musi wynosić co najmniej 0,1 mm.')
  function mul(o, keys) {
    for (let key of keys.split(' ')) if (typeof o[key] === 'number') o[key] *= k
  }
  mul(d, 'w h d over baseRim tower t g kerf')
  for (let o of d.parts) {
    mul(o, 'x y z w h radius')
    for (let hole of o.holes) mul(hole, 'x y size height')
    if (o.hinge) mul(o.hinge, 'pin gap play')
    scaleFrameDetails(o,k)
  }
  return d
}

function computedPattern(o, rings) {
  let a = o.pattern
  if (measuring || !a?.enabled) return rings
  let key = JSON.stringify([
    o.w,
    o.h,
    a,
    kerf(),
    rings,
    marksOf(o),
    p.unit,
    o.butt
      ? p.parts
          .filter((b) => b.butt)
          .map((b) => [
            b.w,
            b.h,
            b.hinge?.gap,
            features.get(b).trim,
            b.pattern?.type,
            b.pattern?.enabled
          ])
      : null
  ])
  let cache = memoPattern.get(o),
    stats
  if (cache?.key === key) stats = cache.stats
  else {
    stats = gridForWall(o, a)
    let accepted = [],
      [outer, ...holes] = rings,
      obstacles = [...holes, ...marksOf(o)].map((path) => ({ path, m: limits([path]) }))
    let border = Math.min(a.left, a.right, a.up, a.down) * (p.unit || 1) + kerf()
    for (let path of stats.paths) {
      let m = limits([path]),
        away = clearance(path, outer)
      if (away < border - 1e-6 || !inside(path[0], outer) || collide(path, path)) {
        stats.skipped++
        continue
      }
      let nearest = away,
        ok = true
      for (let b of obstacles) {
        let gap = separation(m, b.m)
        if (gap > Math.max(nearest, stats.web)) continue
        if (gap <= 0 && (inside(path[0], b.path) || inside(b.path[0], path))) {
          ok = false
          break
        }
        let d = clearance(path, b.path)
        if (d < stats.web - 1e-6) {
          ok = false
          break
        }
        nearest = Math.min(nearest, d)
      }
      if (!ok) {
        stats.skipped++
        continue
      }
      stats.nearest = Math.min(stats.nearest, nearest)
      accepted.push(path)
      obstacles.push({ path, m })
    }
    stats.paths = accepted
    memoPattern.set(o, { key, stats })
  }
  features.get(o).stats = stats
  return rings.concat(stats.paths)
}
