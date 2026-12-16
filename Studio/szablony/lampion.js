let studio = false
function lattice(o, small, t, cols) {
  let border = Math.max(t * 1.5, Math.min(o.w, o.h) * (small ? 0.092 : 0.062)),
    w = o.w - 2 * border,
    h = o.h - 2 * border
  if (w <= 0 || h <= 0) return []
  let nx = small ? 2 : cols,
    ny = small ? 1 : Math.max(1, Math.min(32, Math.round((h * nx) / w)))
  let dx = w / nx,
    dy = h / ny,
    strip = Math.max(t * 1.14, Math.min(dx, dy) * 0.148),
    factor = 1 - strip * Math.hypot(1 / dx, 1 / dy)
  if (factor < 0.28) return []
  let u = (dx * factor) / 2,
    v = (dy * factor) / 2,
    holes = []
  for (let j = 0; j <= 2 * ny; j++)
    for (let k = j % 2; k <= 2 * nx; k += 2) {
      let x = (k * dx) / 2,
        y = (j * dy) / 2
      let pts = [
        [x - u, y],
        [x, y - v],
        [x + u, y],
        [x, y + v]
      ].filter(([a, b]) => a >= -1e-6 && a <= w + 1e-6 && b >= -1e-6 && b <= h + 1e-6)
      if (pts.length < 4) pts.push([x, y])
      let m = limits([pts]),
        cx = (m.l + m.r) / 2,
        cy = (m.t + m.b) / 2
      pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx))
      holes.push({
        type: 'Ażur',
        x: border + cx,
        y: border + cy,
        size: m.w,
        height: m.h,
        points: pts.map(([a, b]) => [(a - cx) / m.w, (b - cy) / m.h])
      })
    }
  return holes
}
function roundRect(w, h, r) {
  r = Math.min(w / 2 - 0.0001, h / 2 - 0.0001, r)
  return [
    [w - r, r],
    [w - r, h - r],
    [r, h - r],
    [r, r]
  ].flatMap(([x, y], j) =>
    Array.from({ length: 7 }, (_, k) => {
      let a = ((j - 1 + k / 6) * Math.PI) / 2
      return [x + r * Math.cos(a), y + r * Math.sin(a)]
    })
  )
}
function lanternKit(cfg) {
  let { w, d, h, t, over } = cfg,
    scale = Math.min(w, d),
    tw = w * 0.6,
    td = d * 0.6,
    th = cfg.tower || 42,
    x = (w - tw) / 2,
    y = (d - td) / 2,
    z = t + h,
    cap = z + t + th
  let pieces = []
  function tier(X, Y, Z, W, D, H, small) {
    let walls = [
      part('Przód', W, H, X, Y + t, Z, 0),
      part('Prawa', D - 2 * t, H, X + W - t, Y + t, Z, 90),
      part('Tył', W, H, X + W, Y + D - t, Z, 180),
      part('Lewa', D - 2 * t, H, X + t, Y + D - t, Z, 270)
    ]
    for (let o of walls) {
      if (small) o.name = 'Góra · ' + o.name
      o.pattern = defaultMotif(o, small, cfg.diamonds || 3)
      o.butt = true
      pieces.push(o)
    }
  }
  function plate(name, width, depth, base, r) {
    let o = part(name, width, depth, (w - width) / 2, (d - depth) / 2, base, 'Płasko')
    o.radius = r
    pieces.push(o)
    return o
  }
  tier(0, 0, t, w, d, h, false)
  plate('Podstawa', w + over * 2, d + over * 2, 0, 4)
  let shelf = plate('Gzyms', w + over * 2, d + over * 2, z, 3)
  shelf.holes = [
    {
      type: 'Kwadrat',
      size: Math.max(
        3,
        Math.min(
          Math.min(tw, td) * 0.62,
          Math.min(tw, td) - 2 * (t + 3.1 + (cfg.kerf ?? 0.2) + Math.max(0, cfg.g || 0) / 2)
        )
      ),
      x: shelf.w / 2,
      y: shelf.h / 2
    }
  ]
  tier(x, y, z + t, tw, td, th, true)
  plate('Daszek', tw + 2 * over, td + 2 * over, cap, 2.4)
  let lid = plate('Nakładka', tw + over * 0.65, td + over * 0.65, cap + t, 1.8)
  lid.glue = true
  let dia = scale * 0.54,
    r = dia / 2,
    tab = dia * 0.125,
    a = Math.asin(tab / r),
    base = r - Math.sqrt(r * r - tab * tab)
  let points = [
    [r - tab, 0],
    [r + tab, 0],
    ...Array.from({ length: 97 }, (_, k) => {
      let angle = a + ((Math.PI * 2 - 2 * a) * k) / 96
      return [r + r * Math.sin(angle), 2 * t + r - base - r * Math.cos(angle)]
    })
  ]
  let hoop = customPanel('Ucho', points, (w - dia) / 2, (d + t) / 2, cap, 0)
  hoop.holes = [{ type: 'Koło', size: dia * 0.61, x: r, y: 2 * t + r - base }]
  hoop.hoop = true
  pieces.push(hoop)
  pieces[0].name = 'Drzwiczki'
  pieces[0].hinge = { ...pivotSettings(), angle: 78, lower: pieces[4].id, upper: pieces[5].id }
  pieces.forEach((o, j) => (o.role = j))
  return pieces
}
function ringJoin() {
  let t = p.t
  for (let hoop of p.parts.filter((a) => a.hoop && !tilted(a) && a.auto !== false)) {
    let x = hoop.w / 2,
      w = hoop.w * 0.25
    for (let b of p.parts.filter((o) => o.r === 'Płasko' && !tilted(o) && o.auto !== false)) {
      if (Math.abs(b.z - hoop.z) > 0.001 && Math.abs(b.z - hoop.z - t) > 0.001) continue
      let slot = rect(x - w / 2, -p.g / 2, w, t + p.g).map(([u, s]) => local(b, ...raw(hoop, u, 0, s)))
      if (slot.every(([u, v]) => u > 0 && u < b.w && v > 0 && v < b.h)) {
        features.get(b).slots.push(slot)
        links.push({
          a: hoop,
          b,
          type: 'Ucho',
          line: [raw(hoop, x - w / 2, t), raw(hoop, x + w / 2, t)]
        })
      }
    }
  }
}
function presentation(on) {
  studio = on
  if (on) {
    mode = 0
    sketch = null
    spread = 0
    solo = false
    slice = 100
    xray = false
    view = null
    zoom = 1
    pan = [0, 0]
    yaw = -0.79
    pitch = 0.122
  }
  ui()
}
function fitLantern(order, g) {
  if (p.kind !== 'latarnia' || p.grain || order.length !== 13 || p.parts.some((a, j) => a.role !== j))
    return null
  const a = [...order].sort((a, b) => a.j - b.j),
    placed = []
  function place(k, x, y, rot = false) {
    let u = a[k],
      w = rot ? u.h : u.w,
      h = rot ? u.w : u.h
    let map = (l) => l.map(([s, t]) => (rot ? [x + t - u.b, y + s - u.l] : [x + s - u.l, y + u.t - t]))
    placed[k] = { num: 0, rot, x, y, w, h, poly: u.rings.map(map), marks: marksOf(p.parts[k]).map(map) }
    return [x + w + g, y + h + g]
  }
  let [x, y] = place(0, g, g)
  place(2, g, y)
  let [x2, y2] = place(1, x, g)
  place(3, x, y2)
  let [x3, y3] = place(4, x2, g)
  let [, y4] = place(5, x2, y3)
  let start = g
  for (let k of [6, 7, 8, 9]) start = place(k, x3, start, true)[1]
  let [x4, y5] = place(10, x2, y4)
  place(11, x4, Math.max(start, y4))
  place(12, x2, y5, true)
  for (let [j, u] of placed.entries()) {
    if (u.x + u.w + g > p.bw + 0.00001 || u.y + u.h + g > p.bh + 0.00001) return null
    for (let v of placed.slice(0, j))
      if (Math.min(v.x + v.w - u.x, u.x + u.w - v.x, v.y + v.h - u.y, u.y + u.h - v.y) > -g + 0.00001)
        return null
  }
  return placed
}

const titles = {
  latarnia: 'Latarnia',
  lamp: 'Lampion',
  house: 'Domek',
  dino: 'Stegozaur',
  free: 'Własny projekt',
  box: 'Skrzynka'
}
const notes = {
  latarnia:
    'Wsuń stałe boki i dolny czop drzwi w podstawę. Załóż gzyms na boki i górny czop. Sklej tylko stałe części. Wieżyczkę połącz z gzymsem i daszkiem. Naklej drugą płytkę i wklej ucho przez obie warstwy. Wstaw lampkę LED przez drzwiczki.',
  lamp: 'Wsuń czopy w podstawę. Złóż kolejno boki na ząbki. Wzór zmienisz poniżej.',
  house:
    'Złóż ściany na podstawie. Dwie połacie przyklej wzdłuż skosów szczytów, stykając dolne krawędzie przy kalenicy.',
  dino: 'Wsuń obie pary nóg od dołu do połowy nacięć tułowia. Szersza para jest z tyłu.',
  free: 'Dodaj ściany. Ustaw je przyciskiem „Dołącz” lub przesuń strzałkami. Włącz krzyżowanie, aby zrobić nacięcia.',
  box: 'Zacznij od podstawy, potem wsuń ściany i dopasuj narożniki.'
}
