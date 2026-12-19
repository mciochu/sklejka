function commonLines(parts) {
  let lines = new Map(),
    edges = [],
    shared = [],
    saved = 0
  for (let obj of parts) {
    // Obrys części w otworze musi być wycięty przed otworem gospodarza.
    if (obj.depth) continue
    let loop = obj.poly[0].map((p) => p.map(round5))
    loop.forEach((a, j) => {
      let b = loop[(j + 1) % loop.length],
        axis = a[0] === b[0] ? 0 : a[1] === b[1] ? 1 : -1
      if (axis === -1) {
        edges.push([a, b])
        return
      }
      let key = axis + '|' + a[axis]
      if (!lines.has(key)) lines.set(key, new Map())
      let events = lines.get(key),
        u = Math.min(a[1 - axis], b[1 - axis]),
        v = Math.max(a[1 - axis], b[1 - axis])
      events.set(u, (events.get(u) || 0) + 1)
      events.set(v, (events.get(v) || 0) - 1)
    })
  }
  for (let [key, events] of lines) {
    let [axis, fixed] = key.split('|').map(Number),
      point = (t) => (axis ? [t, fixed] : [fixed, t])
    let prev = 0,
      num = 0
    for (let v of [...events.keys()].sort((a, b) => a - b)) {
      if (num && v > prev) {
        let edge = [point(prev), point(v)]
        edges.push(edge)
        if (num > 1) {
          shared.push(edge)
          saved += (v - prev) * (num - 1)
        }
      }
      num += events.get(v)
      prev = v
    }
  }
  if (!shared.length) return { saved, shared, paths: null }
  let nodes = new Map()
  function node(a) {
    let k = a.join()
    if (!nodes.has(k)) nodes.set(k, { a, list: [] })
    return nodes.get(k)
  }
  function connect(a, b) {
    let e = { used: false }
    a.list.push([b, e])
    b.list.push([a, e])
  }
  for (let [a, b] of edges) connect(node(a), node(b))
  let hub = { list: [] }
  for (let n of nodes.values()) if (n.list.length % 2) connect(n, hub)
  let paths = []
  for (let start of [hub, ...nodes.values()]) {
    if (!start.list.length) continue
    let stack = [start],
      walk = []
    while (stack.length) {
      let v = stack.at(-1),
        pair = v.list.pop()
      if (!pair) {
        walk.push(stack.pop())
        continue
      }
      if (!pair[1].used) {
        pair[1].used = true
        stack.push(pair[0])
      }
    }
    let trail = []
    for (let v of walk.concat(hub)) {
      if (v === hub) {
        if (trail.length > 1) paths.push(trail)
        trail = []
      } else trail.push(v.a)
    }
  }
  return { shared, saved, paths }
}
function svgShared(w, h, objects, cut) {
  let points = (loop) => loop.map((a) => a.map(round5).join(',')).join('L')
  let render = (color, loops, close) =>
    '<g stroke="' +
    color +
    '">' +
    loops
      .map((l) => {
        let closed = close || l[0].join() === l.at(-1).join()
        let a = !close && closed ? l.slice(0, -1) : l
        return '<path d="M' + points(a) + (closed ? 'Z' : '') + '"/>'
      })
      .join('') +
    '</g>'
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    'mm" height="' +
    h +
    'mm" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" fill="none" stroke-width="0.05">' +
    render(
      '#0000ff',
      objects.flatMap((a) => a.marks),
      true
    ) +
    render(
      '#ff0000',
      objects.slice().sort((a,b)=>(b.depth||0)-(a.depth||0))
        .flatMap(a=>a.depth ? [...a.poly.slice(1),a.poly[0]] : a.poly.slice(1)),
      true
    ) +
    render('#000000', cut.paths, false) +
    '</svg>'
  )
}
