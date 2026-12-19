function applyCrosses() {
  let upright = p.parts.filter((o) => !o.hinge && o.r !== 'Płasko' && !tilted(o) && o.auto !== false)
  let t = p.t,
    half = (t + p.g) / 2
  for (let [j, a] of upright.entries())
    for (let b of upright.slice(j + 1)) {
      if (
        bearing(a) % 180 === bearing(b) % 180 ||
        (!a.cross && !b.cross) ||
        (a.cross && b.cross && a.cross === b.cross)
      )
        continue
      let up = a.cross === 'up' || b.cross === 'down' ? a : b,
        down = up === a ? b : a
      let u = local(up, ...raw(down, 0, 0, t / 2))[0],
        v = local(down, ...raw(up, 0, 0, t / 2))[0]
      if (Math.min(u, up.w - u, v, down.w - v) <= half + t) continue
      function entry(o, x, top) {
        let pts = geom(o)[0],
          candidates = []
        pts.forEach(([l, y], k) => {
          let [r, h] = pts[(k + 1) % pts.length]
          if (Math.abs(y - h) < 1e-6 && Math.min(l, r) < x - half && Math.max(l, r) > x + half)
            candidates.push(y)
        })
        return top ? Math.max(...candidates) : Math.min(...candidates)
      }
      let upper = entry(up, u, true) + up.z,
        lower = entry(down, v, false) + down.z
      if (
        !Number.isFinite(upper - lower) ||
        upper - lower < 2 * t ||
        upper > down.z + down.h + 0.001 ||
        lower < up.z - 0.001
      )
        continue
      let mid = (upper + lower) / 2
      for (let [o, x, z] of [
        [up, u, upper],
        [down, v, lower]
      ])
        features.get(o).cuts.push({ x, y: z - o.z, mid: mid - o.z, half })
      links.push({
        a: up,
        b: down,
        type: 'Krzyż · ' + fmt(t + p.g) + ' mm',
        line: [raw(up, u, lower - up.z, t / 2), raw(up, u, upper - up.z, t / 2)]
      })
    }
}
function notch(outer, cuts) {
  if (!cuts.length) return outer
  return outer.flatMap(([x, y], k) => {
    let [r, v] = outer[(k + 1) % outer.length],
      s = Math.sign(r - x)
    if (Math.abs(y - v) > 0.00001) return [[x, y]]
    return [
      [x, y],
      ...cuts
        .filter((a) => Math.abs(a.y - y) < 0.00001 && a.x > Math.min(x, r) && a.x < Math.max(x, r))
        .sort((a, b) => s * (a.x - b.x))
        .flatMap(({ x, mid, half: h }) => [
          [x - s * h, y],
          [x - s * h, mid],
          [x + s * h, mid],
          [x + s * h, y]
        ])
    ]
  })
}
function opening({ type, x, y, size: s, height: h, points }) {
  if (points) return points.map(([u, v]) => [x + u * s, y + v * (h || s)])
  if (type === 'Kwadrat' || type === 'Prostokąt') return rect(x - s / 2, y - (h || s) / 2, s, h || s)
  let n = type === 'Romb' ? 4 : type === 'Gwiazda' ? 10 : 72
  return Array.from({ length: n }, (_, j) => {
    let r = (Math.PI * 2 * j) / n,
      d = type === 'Gwiazda' && j % 2 ? 0.23 : 0.5
    return [x + s * d * Math.sin(r), y + (h || s) * d * Math.cos(r)]
  })
}
const eps2 = 1e-6
function orient(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}
function seg(a, b, c, d) {
  for (let k = 0; k < 2; k++)
    if (
      Math.max(a[k], b[k]) + eps2 < Math.min(c[k], d[k]) ||
      Math.max(c[k], d[k]) + eps2 < Math.min(a[k], b[k])
    )
      return false
  return orient(a, b, c) * orient(a, b, d) <= eps2 && orient(c, d, a) * orient(c, d, b) <= eps2
}
function inside([x, y], a) {
  let hit = false
  for (let j = 0, k = a.length - 1; j < a.length; k = j++) {
    let [u, v] = a[k],
      [l, h] = a[j]
    if (v > y !== h > y && x < ((l - u) * (y - v)) / (h - v) + u) hit = !hit
  }
  return hit
}
function collide(a, b) {
  for (let k = 0; k < a.length; k++)
    for (let j = a === b ? k + 2 : 0; j < b.length; j++) {
      if (a === b && k === 0 && j === a.length - 1) continue
      if (seg(a[k], a[(k + 1) % a.length], b[j], b[(j + 1) % b.length])) return true
    }
  return false
}
function distanceTo(a, b) {
  let best = Infinity
  for (let [x, y] of a)
    for (let k = 0; k < b.length; k++) {
      let [u, v] = b[k],
        [l, h] = b[(k + 1) % b.length],
        dx = l - u,
        dy = h - v
      let t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)))
      best = Math.min(best, (x - u - t * dx) ** 2 + (y - v - t * dy) ** 2)
    }
  return Math.sqrt(best)
}
function area(a) {
  return (
    Math.abs(
      a.reduce((s, [x, y], k) => {
        let [u, v] = a[(k + 1) % a.length]
        return s + x * v - y * u
      }, 0)
    ) / 2
  )
}
// Przeciwległe krawędzie jednego konturu również mogą tworzyć wąski mostek.
// Wklęsłe końce oraz przekrój w materiale odróżniają szyjkę od otwartego
// wcięcia, ostrego czubka i swobodnego końca czopa.
function narrowBridge(loop,limit){
  const n=loop.length
  if(n<6)return false
  const side=Math.sign(loop.reduce((s,[x,y],j)=>{
    const [u,v]=loop[(j+1)%n]
    return s+x*v-y*u
  },0))
  const reflex=loop.map((pt,j)=>side*orient(loop[(j+n-1)%n],pt,loop[(j+1)%n]) < -1e-6)
  const edges=[]
  loop.forEach(([x,y],i)=>{
    const j=(i+1)%n
    const [u,v]=loop[j],length=Math.hypot(u-x,v-y)
    if(length<.1||(!reflex[i]&&!reflex[j]))return
    edges.push({x,y,u,v,i,j,length,dx:(u-x)/length,dy:(v-y)/length})
  })
  for(const a of edges)for(const b of edges){
    if(b.i<=a.i||b.i===a.j||b.j===a.i||a.dx*b.dx+a.dy*b.dy>-.985)continue
    const project=(x,y)=>(x-a.x)*a.dx+(y-a.y)*a.dy
    const lower=Math.max(0,project(b.u,b.v)),upper=Math.min(a.length,project(b.x,b.y))
    if(upper-lower<.2)continue
    const t=(lower+upper)/2
    const x=a.x+t*a.dx,y=a.y+t*a.dy
    const d=side*((b.x-x)*b.dy-(b.y-y)*b.dx)
    if(d<=1e-6||d>=limit-1e-6)continue
    const mid=[x+side*b.dy*d/2,y-side*b.dx*d/2]
    if(inside(mid,loop))return true
  }
  return false
}
function geometryCheck(o, rings, issue) {
  let [outer, ...holes] = rings
  for (let l of marksOf(o))
    if (!inside(l[0], outer) || collide(l, outer) || holes.some((a) => collide(a, l) || inside(l[0], a)))
      issue(o, 'Grawer wychodzi poza materiał')
  let thin = false,
    threshold = 3 * (p.unit || 1) + kerf(),
    boxes = holes.map((l) => limits([l]))
  if (features.get(o).millError) issue(o, features.get(o).millError)
  if (o.ntWall && p.parts.some((b) => b.ntLive) && !links.some((l) => l.a === o && l.b.ntLive))
    issue(o, 'Czopy poza podstawą. Sprawdź obrót i wysokość ściany.')
  if (o.pattern?.enabled && !features.get(o).stats?.paths.length)
    issue(o, 'Ażur nie mieści się na ściance. Zmień ustawienia lub wyłącz wzór.')
  if (o.pattern?.enabled && features.get(o).stats?.skipped)
    issue(o, 'Pominięto otwory przy złączach, innych otworach lub krawędzi.', false)
  for (let [k, a] of rings.entries()) {
    if (
      a.length < 3 ||
      area(a) < 0.001 ||
      a.some(
        ([x, y], j) =>
          !Number.isFinite(x + y) ||
          Math.hypot(x - a[(j + 1) % a.length][0], y - a[(j + 1) % a.length][1]) < eps2
      ) ||
      collide(a, a)
    )
      issue(o, k ? 'Niepoprawny otwór ' + k : 'Obrys przecina się lub zawiera powtórzone punkty')
    if (k && (!inside(a[0], outer) || collide(outer, a)))
      issue(o, 'Otwór ' + k + ' wychodzi poza obrys lub dotyka brzegu')
    if (k && Math.min(distanceTo(a, outer), distanceTo(outer, a)) < threshold - 1e-6) thin = true
    for (let j = 0; j < k - 1; j++) {
      if (separation(boxes[k - 1], boxes[j]) > threshold) continue
      let b = holes[j]
      if (collide(a, b) || inside(a[0], b) || inside(b[0], a)) issue(o, 'Nachodzące otwory lub wpusty')
      else if (Math.min(distanceTo(a, b), distanceTo(b, a)) < threshold - 1e-6) thin = true
    }
  }
  if (narrowBridge(outer,threshold))
    issue(o, 'Przewężenie obrysu zostawia mniej niż 3 mm drewna. Poszerz mostek.',
      !(o.frameCode && !o.frameReinforced && ['B1','V','D','S','P1','L1','P2'].includes(o.frameCode)))
  if (thin)
    issue(o, 'Mniej niż 3 mm drewna między cięciami po uwzględnieniu rzazu. Sprawdź otwory i wpusty.')

  if (tilted(o) && !o.glue) issue(o, 'Pochylenie bez automatycznych wpustów', false)
  if (o.cross && !features.get(o).cuts.length) issue(o, 'Brak pasującego nacięcia krzyżowego', false)
  if (features.get(o).bottom.length === 1 && !(o.framePost && o.w <= 17*(o.frameScale||1) && p.parts.some(b=>b.frameDetail))) issue(o, 'Tylko jeden czop w podstawie', false)
}
function planeBounds(o, rings) {
  let m = limits(rings),
    a = [raw(o, m.l, m.b), raw(o, m.r, m.t, p.t)]
  return [0, 1, 2].map((k) => [Math.min(a[0][k], a[1][k]), Math.max(a[0][k], a[1][k])])
}
// Dwa przeciwległe czopy mogą wejść w jeden mur na różnych wysokościach.
// Dla równoległych płyt porównaj rzeczywiste przekroje pomiędzy wierzchołkami.
function millOverlap(a, b, A, B) {
  const pts = (o, poly) => poly.map(([x, z]) => [local(a, ...raw(o, x, z))[0], z + o.z])
  return millProfileOverlap(pts(a,A),pts(b,B))
}
function millProfileOverlap(l,r) {
  let heights = [...new Set([...l, ...r].map((v) => v[1]))].sort((a, b) => a - b)
  function runs(shape, z) {
    let hits = []
    shape.forEach(([x, y], j) => {
      let [u, v] = shape[(j + 1) % shape.length]
      if (y > z !== v > z) hits.push(x + ((u - x) * (z - y)) / (v - y))
    })
    return hits.sort((a, b) => a - b)
  }
  for (let j = 1; j < heights.length; j++) {
    let lo = heights[j - 1],
      hi = heights[j]
    if (hi - lo < 0.001) continue
    for (let f of [0.00001, 0.5, 0.99999]) {
      let z = lo + (hi - lo) * f,
        x = runs(l, z),
        y = runs(r, z)
      for (let q = 0; q < x.length; q += 2)
        for (let k = 0; k < y.length; k += 2)
          if (Math.min(x[q + 1], y[k + 1]) - Math.max(x[q], y[k]) > 0.001) return true
    }
  }
  return false
}
// Rzut obrysu leżącego kanału. Wąski rozdzielacz F nie zajmuje
// całego prostokąta ograniczającego poprzeczkę E.
function touchesFlatChannel(plate, outline, box) {
  let poly = outline.map(([u, v]) => raw(plate, u, v).slice(0, 2))
  let [[x0, x1], [y0, y1]] = box,
    eps = 0.0001
  let wall = rect(x0 + eps, y0 + eps, x1 - x0 - 2 * eps, y1 - y0 - 2 * eps)
  return inside(wall[0], poly) || inside(poly[0], wall) || collide(poly, wall)
}
function scanAssembly(items, issue) {
  checkDoors(issue)
  if (p.kind === 'latarnia' && p.auto !== false) {
    for (let o of p.parts)
      if (o.role != null && (o.butt || o.hoop) && links.filter((l) => l.a === o || l.b === o).length < 2)
        issue(o, 'Sprawdź połączenie z obiema płytami', false)
  }
  if (p.auto !== false && ['lamp', 'house', 'box'].includes(p.kind)) {
    let expected = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4]
    ]
    for (let [x, y] of expected) {
      let a = p.parts.find((o) => o.role === x),
        b = p.parts.find((o) => o.role === y)
      if (
        a &&
        b &&
        !a.hinge &&
        !b.hinge &&
        a.auto !== false &&
        b.auto !== false &&
        !links.some((l) => [l.a, l.b].includes(a) && [l.a, l.b].includes(b))
      )
        issue(a, 'Brak styku z częścią „' + b.name + '”', false)
    }
  }

  let standalone = []
  for (let [j, a] of p.parts.entries()) {
    if (!a.bxHome && !a.glue && p.parts.length > 1 && !links.some((l) => l.a === a || l.b === a))
      standalone.push(a)
    if (tilted(a)) continue
    let box = planeBounds(a, items[j])
    for (let k = 0; k < j; k++) {
      let b = p.parts[k]
      if ((a.hinge || b.hinge) && !tilted(b)) continue
      if (tilted(b) || links.some((l) => (l.a === a && l.b === b) || (l.b === a && l.a === b))) continue
      if (
        a.bxHome &&
        b.bxHome &&
        [a, b].every((o) => o.bxHome.every((n, j) => n === o[['x', 'y', 'z', 'r'][j]]))
      )
        continue
      let m = planeBounds(b, items[k])
      let ab =
        a.hoop && m[2][1] <= a.z + 2 * p.t + 0.001
          ? planeBounds(a, [rect(0.375 * a.w, 0, 0.25 * a.w, 2 * p.t)])
          : box
      if (ab.every(([u, v], d) => Math.min(v, m[d][1]) - Math.max(u, m[d][0]) > 0.001)) {
        if (a.frameCode && b.frameCode && (a.frameFloor || b.frameFloor) &&
            !millPlateContact(a,b,items[j][0],items[k][0])) continue
        if (a.ntKey === 'EF' && a.r === 'Płasko' && !touchesFlatChannel(a, items[j][0], m)) continue
        if (b.ntKey === 'EF' && b.r === 'Płasko' && !touchesFlatChannel(b, items[k][0], ab)) continue
        if (
          a.ntWall === 22 &&
          b.ntWall === 22 &&
          bearing(a) % 180 === bearing(b) % 180 &&
          !millOverlap(a, b, items[j][0], items[k][0])
        )
          continue
        let simple = [a, b].every(
          (o, idx) =>
            o.shape === 'Prosta' && items[idx ? k : j].length === 1 && items[idx ? k : j][0].length === 4
        )
        issue(a, 'Możliwe przenikanie z „' + b.name + '”', simple)
      }
    }
  }
  for (let a of standalone) issue(a, 'Bez połączeń montażowych', false)
  for (let pair of p.locks)
    if (!links.some((l) => pair.includes(l.a.id) && pair.includes(l.b.id)))
      issue(
        p.parts.find((o) => o.id === pair[0]),
        'Zablokowane złącze utracone',
        true
      )
}
