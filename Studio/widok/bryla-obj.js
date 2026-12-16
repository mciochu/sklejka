// Podgląd brył w OBJ, jednostka 1 mm. Rozcinanie w pasach między wysokościami
// wierzchołków działa też dla wklęsłych ścian z dowolną liczbą prześwitów.
function modelOBJ() {
  rebuild()
  let rows = ['# Sklejka Studio | 1 unit = 1 mm | Z up'],
    n = 0
  const round = (v) => Math.round(v * 1e6) / 1e6
  for (let [index, o] of p.parts.entries()) {
    let loops = geom(o),
      edges = [],
      levels = new Set(),
      ids = new Map()
    rows.push('o ' + (index + 1) + '_' + o.name.replace(/[^\p{L}0-9_-]+/gu, '_'))
    function vertex([x, y], s) {
      let pos = showXYZ(o, x, y, s).map(round).join(' ')
      if (!ids.has(pos)) {
        if (n > 800000) throw Error('Zbyt wiele wierzchołków do eksportu.')
        rows.push('v ' + pos)
        ids.set(pos, ++n)
      }
      return ids.get(pos)
    }
    function face(indexes) {
      let order = [...new Set(indexes)]
      if (order.length >= 3) rows.push('f ' + order.join(' '))
    }
    for (let [k, l] of loops.entries()) {
      let ccw =
        l.reduce((s, [x, y], i) => {
          let [a, b] = l[(i + 1) % l.length]
          return s + x * b - y * a
        }, 0) > 0
      for (let [i, a] of l.entries()) {
        let b = l[(i + 1) % l.length]
        if (!Number.isFinite(a[0] + a[1])) throw Error('Sprawdź obrys części ' + o.name)
        levels.add(round(a[1]))
        let side = [vertex(a, 0), vertex(b, 0), vertex(b, p.t), vertex(a, p.t)]
        face(ccw === (k === 0) ? side : side.reverse())
        if (round(a[1]) !== round(b[1])) {
          let [u, v] = a[1] < b[1] ? [a, b] : [b, a]
          edges.push({
            low: round(u[1]),
            high: round(v[1]),
            x: (y) =>
              Math.abs(y - u[1]) < 0.0000006
                ? u[0]
                : Math.abs(y - v[1]) < 0.0000006
                ? v[0]
                : u[0] + ((v[0] - u[0]) * (y - u[1])) / (v[1] - u[1])
          })
        }
      }
    }
    edges.sort((a, b) => a.low - b.low)
    let active = [],
      start = 0,
      ys = [...levels].sort((a, b) => a - b)
    for (let i = 1; i < ys.length; i++) {
      let y = ys[i - 1],
        z = ys[i],
        mid = (y + z) / 2
      active = active.filter((e) => e.high > y)
      while (start < edges.length && edges[start].low <= y) active.push(edges[start++])
      active.sort((a, b) => a.x(mid) - b.x(mid))
      if (active.length % 2) throw Error('Otwarty obrys części ' + o.name)
      for (let j = 0; j < active.length; j += 2) {
        let a = active[j],
          b = active[j + 1]
        let quad = [
          [a.x(y), y],
          [b.x(y), y],
          [b.x(z), z],
          [a.x(z), z]
        ]
        face(quad.map((v) => vertex(v, p.t)))
        face(quad.map((v) => vertex(v, 0)).reverse())
      }
    }
  }
  return rows.join('\n') + '\n'
}
function saveModel() {
  if (!p.parts.length) return
  try {
    save(projectName() + '-podglad.obj', modelOBJ())
  } catch (e) {
    alert(e.message)
  }
}

function saveView() {
  let target = document.createElement('canvas')
  target.width = c.width
  target.height = c.height
  let g = target.getContext('2d')
  g.fillStyle = studio ? '#262c34' : '#101620'
  g.fillRect(0, 0, target.width, target.height)
  g.drawImage(c, 0, 0)
  target.toBlob((blob) => {
    if (blob) save(projectName() + '-widok.png', blob)
  }, 'image/png')
}
