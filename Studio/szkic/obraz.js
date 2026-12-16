function simplify(a, t) {
  if (a.length <= 2) return a
  let ends = [a[0], a.at(-1)],
    best = t,
    k = 0
  for (let j = 1; j < a.length - 1; j++) {
    let d = distanceTo([a[j]], ends)
    if (d > best) {
      best = d
      k = j
    }
  }
  if (!k) return ends
  return [...simplify(a.slice(0, k + 1), t).slice(0, -1), ...simplify(a.slice(k), t)]
}
function traceMask(pixels, w, h) {
  let edges = new Map(),
    on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && pixels[y * w + x],
    stride = w + 1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (on(x, y)) {
        let j = y * stride + x
        if (!on(x, y - 1)) edges.set(j, j + 1)
        if (!on(x + 1, y)) edges.set(j + 1, j + stride + 1)
        if (!on(x, y + 1)) edges.set(j + stride + 1, j + stride)
        if (!on(x - 1, y)) edges.set(j + stride, j)
      }
  let loops = []
  while (edges.size) {
    let k = edges.keys().next().value,
      m = k,
      a = []
    do {
      a.push([m % stride, h - Math.floor(m / stride)])
      let next = edges.get(m)
      edges.delete(m)
      m = next
    } while (m !== k && edges.has(m))
    if (k === m && a.length > 10 && area(a) > 16) {
      let mid = Math.floor(a.length / 2)
      let pts = [
        ...simplify(a.slice(0, mid + 1), 0.85).slice(0, -1),
        ...simplify([...a.slice(mid), a[0]], 0.85).slice(0, -1)
      ]
      if (pts.length > 2) loops.push(pts)
    }
  }
  return loops.sort((a, b) => area(b) - area(a))
}
