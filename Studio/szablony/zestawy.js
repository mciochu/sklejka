function makeKit(cfg) {
  let { kind, w, h, d, t, over } = cfg
  if (kind === 'latarnia') return lanternKit(cfg)
  if (kind === 'free') return []
  let result = []
  if (kind === 'dino') {
    let profile = [
      [0, 27],
      [9, 27],
      [30, 30],
      [48, 30],
      [63, 22],
      [133, 22],
      [145, 29],
      [153, 38],
      [166, 36],
      [178, 39],
      [181, 45],
      [166, 46],
      [182, 49],
      [180, 57],
      [172, 62],
      [161, 63],
      [151, 60],
      [139, 51],
      [128, 58],
      [135, 72],
      [126, 78],
      [116, 64],
      [108, 83],
      [96, 85],
      [92, 66],
      [79, 82],
      [68, 77],
      [71, 61],
      [55, 70],
      [48, 63],
      [54, 51],
      [37, 56],
      [32, 50],
      [39, 42],
      [23, 40],
      [14, 45],
      [16, 37],
      [5, 34]
    ]
    let body = customPanel('Tułów', profile, 0, t / 2, (h * 22) / 85, 0)
    body.w = w
    body.h = (h * 63) / 85
    body.cross = 'down'
    body.holes = [
      { type: 'Koło', x: (w * 166) / 182, y: (h * 33) / 85, size: Math.min(w / 182, h / 85) * 4.5 }
    ]
    result.push(body)
    for (let [j, u] of [81, 122].entries()) {
      let width = d * (j ? 0.88 : 1),
        leg = customPanel(
          j ? 'Nogi przednie' : 'Nogi tylne',
          [
            [0, 0],
            [16, 0],
            [19, 4],
            [19, 14],
            [23, 19],
            [33, 19],
            [37, 14],
            [37, 4],
            [40, 0],
            [56, 0],
            [55, 6],
            [51, 9],
            [51, 28],
            [46, 39],
            [39, 46],
            [17, 46],
            [10, 39],
            [5, 28],
            [5, 9],
            [1, 6]
          ],
          (w * u) / 182 - t / 2,
          -width / 2,
          0,
          90
        )
      leg.w = width
      leg.h = (h * 46) / 85
      leg.cross = 'up'
      result.push(leg)
    }
  } else {
    let house = kind === 'house',
      eave = house ? h * 0.75 : h
    result = [
      part('Przód', w, h, 0, t, t, 0),
      part('Prawa', d, eave, w - t, 0, t, 90),
      part('Tył', w, h, w, d - t, t, 180),
      part('Lewa', d, eave, t, d, t, 270),
      part(
        'Podstawa',
        w + 2 * (cfg.baseRim ?? 8),
        d + 2 * (cfg.baseRim ?? 8),
        -(cfg.baseRim ?? 8),
        -(cfg.baseRim ?? 8),
        0,
        'Płasko'
      )
    ]
    if (house) {
      result[0].shape = result[2].shape = 'Domek'
      for (let [j, o] of result.slice(0, 4).entries()) {
        let u = o.w,
          a = Math.min(u * 0.16, eave * 0.22)
        for (let k of [0.23, 0.77])
          for (let f of [0.37, 0.62]) o.holes.push({ type: 'Kwadrat', size: a, x: u * k, y: eave * f })
        if (!j)
          o.holes.push({
            type: 'Prostokąt',
            size: w * 0.22,
            height: eave * 0.56,
            x: w / 2,
            y: eave * 0.34
          })
        if (j % 2 === 0)
          o.holes.push({ type: 'Koło', size: Math.min(w, h) * 0.097, x: w / 2, y: h * 0.833 })
      }
      result.push(...roofs(w, d, h - eave, h + t, t, over))
    } else if (kind === 'lamp') {
      result.slice(0, 4).forEach((o) => {
        o.holes = ornament(o, cfg.style).map(h=>({...h,motifSource:true}))
      })
    }
  }
  result.forEach((o, j) => (o.role = j))
  return result
}
function ornament(o, type) {
  let u = o.w,
    h = o.h,
    a = Math.min(u, h)
  if (type === 'Pusta') return []
  if (type === 'Rozeta')
    return [
      { type: 'Koło', x: u / 2, y: h / 2, size: a * 0.17 },
      ...Array.from({ length: 10 }, (_, k) => ({
        type: 'Koło',
        size: a * 0.115,
        x: u / 2 + Math.cos((k * Math.PI) / 5) * a * 0.27,
        y: h / 2 + Math.sin((k * Math.PI) / 5) * a * 0.27
      }))
    ]
  return [
    { type, x: u / 2, y: h * 0.54, size: a * 0.62 },
    ...[0.15, 0.85].flatMap((y) =>
      [0.23, 0.5, 0.77].map((x) => ({ type: 'Romb', x: x * u, y: y * h, size: a * 0.09 }))
    )
  ]
}
function init(empty = false) {
  kit(empty ? 'free' : 'latarnia')
}
function kit(kind) {
  exactScale = false
  let old = p || {}
  push()
  resetView()
  yaw = -0.58
  pitch = kind === 'dino' ? 0.25 : 0.42
  patternOpen = kind === 'latarnia'
  if (kind === 'latarnia') {
    studio = true
    yaw = -0.79
    pitch = 0.122
  }
  let [w, d, h] = {
    latarnia: [110, 110, 176],
    dino: [182, 56, 85],
    house: [116, 96, 132],
    lamp: [120, 100, 170],
    box: [145, 90, 70],
    free: [120, 100, 170]
  }[kind]
  p = {
    version: 9,
    kerf: old.kerf ?? 0.2,
    kind,
    w,
    d,
    h,
    diamonds: 3,
    tower: 42,
    over: 6,
    style: 'Gwiazda',
    parts: [],
    locks: []
  }
  for (let [k, v] of Object.entries({
    t: 3,
    g: 0,
    n: 9,
    bw: 400,
    bh: 400,
    gap: kind === 'latarnia' ? 3 : 4,
    power: 0,
    rate: 0,
    speed: 0,
    sheetPrice: 0,
    passes: 1,
    grain: false
  }))
    p[k] = old[k] ?? v
  p.parts = makeKit(p)
  i = 0
  ui()
}
// Starsze pliki nie zawierają znacznika motywu. Rozpoznajemy wyłącznie
// wpisy identyczne z pierwotnym wzorem. Ręczne otwory, napisy i kopie zostają.
function replaceOrnament(o,style,previous) {
  const pattern=ornament(o,previous)
  const keep=o.holes.filter(h=>{
    if(h.engrave || h.fixed || h.motifSource===false)return true
    const index=pattern.findIndex(a=>Object.keys(a).every(k=>
      typeof a[k]==='number'?Math.abs(a[k]-h[k])<1e-6:a[k]===h[k]))
    if(index<0)return !h.motifSource
    pattern.splice(index,1)
    return false
  })
  return ornament(o,style).map(h=>({...h,motifSource:true})).concat(keep)
}
function updateKit(key, v) {
  if(key==='style' && p.kind==='lamp'){
    const changes=p.parts.filter(o=>o.role!=null&&o.role<4&&!o.locked)
      .map(o=>[o,replaceOrnament(o,v,p.style)])
    if(changes.some(([,holes])=>holes.length>projectLimits.holes))
      return alert('Po zmianie motywu przekroczono by limit 500 otworów i grawerów.')
    p.style=v
    for(const [o,holes] of changes)o.holes=holes
    selectedHole=-1
    return
  }
  let old = makeKit(p),
    orig = p.t
  p[key] = v
  let next = makeKit(p)
  for (let o of p.parts) {
    let a = old[o.role],
      b = next[o.role]
    if (!a || !b) continue
    let w = b.w * (o.w / a.w),
      h = b.h * (o.h / a.h)
    if (JSON.stringify(o.holes) === JSON.stringify(a.holes))
      o.holes = b.holes
    else adjustHoles(o, w, h)
    for (let k of ['x', 'y', 'z', 'ry']) o[k] = +(b[k] + (o[k] - a[k])).toFixed(8)
    if (o.hoop && JSON.stringify(o.points) === JSON.stringify(a.points)) o.points = b.points
    o.w = w
    o.h = h
  }
  if (key === 't') {
    let delta = p.t - orig
    for (let o of p.parts)
      if (o.role == null) {
        if (o.r !== 'Płasko' && !tilted(o)) {
          let floor = p.parts.find(
            (b) => b.r === 'Płasko' && !tilted(b) && Math.abs(b.z + orig - o.z) < 1e-5
          )
          if (floor) o.z += delta
        }
      }
    for (let l of links)
      if (l.a.role == null && l.b.role == null && l.type.startsWith('Ząbki')) {
        let a = l.a,
          b = l.b
        let [u] = local(a, ...l.line[0]),
          [v] = local(b, ...l.line[0])
        let A = raw(a, u < a.w / 2 ? p.t / 2 : a.w - p.t / 2, 0, p.t / 2),
          B = raw(b, v < b.w / 2 ? p.t / 2 : b.w - p.t / 2, 0, p.t / 2)
        b.x += A[0] - B[0]
        b.y += A[1] - B[1]
      }
  }
  view = null
}
