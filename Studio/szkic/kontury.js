// Geometria 2D w milimetrach. Wszystkie pętle są domknięte niejawnie.
const outline2 = (() => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t)
  const at = (a, j) => a[(j + a.length) % a.length]
  const center = (l) => {
    let m = limits([l])
    return [(m.l + m.r) / 2, (m.b + m.t) / 2]
  }
  const mapBox = (l, x, y, w, h) => {
    let m = limits([l])
    return l.map(([a, b]) => [x + ((a - m.l) * w) / m.w, y + ((b - m.b) * h) / m.h])
  }
  function clean(l) {
    let r = []
    for (let v of l) if (!r.length || dist(v, r.at(-1)) > 1e-5) r.push(v)
    if (r.length > 1 && dist(r[0], r.at(-1)) < 1e-5) r.pop()
    return r.filter((v, j) => {
      let a = at(r, j - 1),
        b = at(r, j + 1)
      return Math.abs(orient(a, v, b)) > 1e-8 || dist(a, b) < Math.max(dist(v, a), dist(v, b))
    })
  }
  function validate(l) {
    if (
      !l ||
      l.length < 3 ||
      l.length > 6000 ||
      l.some((a) => a.some((x) => !Number.isFinite(x) || Math.abs(x) > 50000))
    )
      throw Error('Potrzeba od 3 do 6000 poprawnych punktów.')
    if (area(l) < 0.01 || collide(l, l) || l.some((a, i) => dist(a, at(l, i + 1)) < 1e-6))
      throw Error('Obrys przecina się, ma powtórzone punkty lub nie ma powierzchni.')
  }
  function shape(key, A, B, n = 6, r = 5) {
    let x = Math.min(A[0], B[0]),
      y = Math.min(A[1], B[1]),
      w = Math.abs(A[0] - B[0]),
      h = Math.abs(A[1] - B[1])
    if (!w || !h) return []
    if (key === 'rect') return rect(x, y, w, h)
    if (key === 'round') return roundRect(w, h, r).map(([a, b]) => [a + x, b + y])
    if (key === 'arch') {
      let b = Math.min(w / 2, h * 0.75)
      return [
        [x, y],
        [x + w, y],
        ...Array.from({ length: 41 }, (_, j) => [
          x + w / 2 + (w / 2) * Math.cos((j * Math.PI) / 40),
          y + h - b + b * Math.sin((j * Math.PI) / 40)
        ])
      ]
    }
    if (key === 'house')
      return [
        [x, y],
        [x + w, y],
        [x + w, y + h * 0.68],
        [x + w / 2, y + h],
        [x, y + h * 0.68]
      ]
    let m = key === 'oval' ? 96 : key === 'star' ? 2 * n : n
    let ring = Array.from({ length: m }, (_, j) => {
      let a = (j * 2 * Math.PI) / m,
        d = key === 'star' && j % 2 ? 0.46 : 1
      return [d * Math.sin(a), d * Math.cos(a)]
    })
    return mapBox(ring, x, y, w, h)
  }
  function curve(a, c, b) {
    let count = Math.min(80, Math.max(8, Math.ceil(Math.sqrt((dist(a, c) + dist(c, b)) * 6))))
    return Array.from({ length: count + 1 }, (_, i) => {
      let t = i / count
      return mix(mix(a, c, t), mix(c, b, t), t)
    })
  }
  function fillet(pts, i, r) {
    let v = pts[i],
      a = at(pts, i - 1),
      b = at(pts, i + 1)
    let cut = (x) => mix(v, x, Math.min(0.48, r / dist(x, v)))
    let copy = pts.slice()
    copy.splice(i, 1, ...curve(cut(a), v, cut(b)))
    return copy
  }
  // Dziel krawędzie na wszystkich przecięciach, także na końcach wspólnego odcinka.
  // Kierunek wyznacza strona materiału, dzięki czemu kolejność punktów nie ma znaczenia.
  function combine(A, B, op) {
    validate(A)
    validate(B)
    if (A.length + B.length > 1800) throw Error('Uprość kształty przed łączeniem (maks. 1800 punktów).')
    let edges = new Map(),
      key = (a) => a.map((v) => Math.round(v * 1e6)).join(',')
    function kept(v) {
      let a = inside(v, A),
        b = inside(v, B)
      return op === 'union' ? a || b : op === 'intersect' ? a && b : a && !b
    }
    function split(L, M) {
      L.forEach((a, i) => {
        let b = at(L, i + 1),
          len = dist(a, b),
          dx = (b[0] - a[0]) / len,
          dy = (b[1] - a[1]) / len,
          T = [0, 1]
        M.forEach((u, j) => {
          let v = at(M, j + 1),
            d = orient(a, b, u),
            e = orient(a, b, v)
          if (Math.abs(d) < 1e-8) T.push(((u[0] - a[0]) * dx + (u[1] - a[1]) * dy) / len)
          if (d * e < 0 && orient(u, v, a) * orient(u, v, b) <= 1e-9) {
            let z = orient(u, v, a)
            T.push(z / (z - orient(u, v, b)))
          }
        })
        T = T.filter((t) => t >= 0 && t <= 1).sort((a, b) => a - b)
        for (let j = 1; j < T.length; j++) {
          if ((T[j] - T[j - 1]) * len < 1e-6) continue
          let u = mix(a, b, T[j - 1]),
            v = mix(a, b, T[j]),
            [x, y] = mix(u, v, 0.5)
          let left = kept([x - dy * 1e-5, y + dx * 1e-5]),
            right = kept([x + dy * 1e-5, y - dx * 1e-5])
          if (left === right) continue
          if (!left) [u, v] = [v, u]
          let k = key(u)
          if (edges.has(k) && key(edges.get(k)[1]) !== key(v))
            throw Error('Punkt styku bez powierzchni. Przesuń kształt.')
          edges.set(k, [u, v])
        }
      })
    }
    split(A, B)
    split(B, A)
    let loops = []
    while (edges.size) {
      let start = edges.keys().next().value,
        k = start,
        l = []
      do {
        if (!edges.has(k)) throw Error('Nie udało się domknąć krawędzi. Przesuń kształt.')
        let [u, v] = edges.get(k)
        l.push(u)
        edges.delete(k)
        k = key(v)
      } while (k !== start)
      l = clean(l)
      validate(l)
      loops.push(l)
    }
    loops.sort((a, b) => area(b) - area(a))
    if (!loops.length || loops.slice(1).some((l) => !inside(l[0], loops[0])))
      throw Error('Wynik musi być jedną spójną częścią.')
    return loops
  }
  function hole(l, engrave = false) {
    let m = limits([l]),
      [x, y] = center(l)
    return {
      type: 'Obrys',
      x,
      y,
      size: m.w,
      height: m.h,
      engrave,
      points: l.map(([u, v]) => [(u - x) / m.w, (v - y) / m.h])
    }
  }
  function base(o) {
    let { w, h } = o
    if (o.shape === 'Własna' && o.points) return o.points.map(([x, y]) => [(x * w) / 100, (y * h) / 100])
    if (o.shape === 'Domek')
      return [
        [0, 0],
        [w, 0],
        [w, 0.75 * h],
        [w / 2, h],
        [0, 0.75 * h]
      ]
    if (o.shape === 'Łuk')
      return [
        [0, 0],
        [w, 0],
        ...Array.from({ length: 41 }, (_, i) => [
          w / 2 + (w / 2) * Math.cos((i * Math.PI) / 40),
          0.75 * h + 0.25 * h * Math.sin((i * Math.PI) / 40)
        ])
      ]
    return o.radius ? roundRect(w, h, o.radius) : rect(0, 0, w, h)
  }
  return { dist, at, mix, clean, center, mapBox, shape, curve, fillet, combine, hole, validate, base }
})()
