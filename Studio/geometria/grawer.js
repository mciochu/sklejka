function toggleMark() {
  if (selectedHole < 0 || q.locked) return
  push()
  let v = q.holes[selectedHole]
  v.engrave = !v.engrave
  v.motifSource=false
  ui()
}
function inscription() {
  if (!q || q.locked) return
  if (!canAddHoles(q)) return
  let value = prompt('Napis do grawerowania (do 40 znaków)', 'LAS')
  if (!value?.trim()) return
  let canvas = document.createElement('canvas'),
    g = canvas.getContext('2d')
  let font = 'bold 92px Segoe UI, sans-serif'
  g.font = font
  let w = (canvas.width = Math.ceil(g.measureText(value.slice(0, 40)).width) + 24),
    h = (canvas.height = 148)
  g.font = font
  g.fillStyle = 'black'
  g.fillText(value.slice(0, 40), 12, 105)
  let img = g.getImageData(0, 0, w, h).data
  let paths = traceMask(
    Uint8Array.from({ length: w * h }, (_, k) => img[k * 4 + 3] > 130),
    w,
    h
  )
  if (!paths.length) return
  let m = limits([paths.flat()]),
    s = Math.min((0.76 * q.w) / m.w, (0.23 * q.h) / m.h)
  let contours = paths.map((l) => l.map(([u, v]) => [(u - m.l) / m.w - 0.5, (v - m.b) / m.h - 0.5]))
  push()
  q.holes.push({
    type: 'Napis',
    x: q.w / 2,
    y: q.h / 2,
    size: m.w * s,
    height: m.h * s,
    contours,
    engrave: true
  })
  selectedHole = q.holes.length - 1
  tool2 = 'move'
  ui()
}
function markPaths(a) {
  return a.contours
    ? a.contours.map((l) => l.map(([x, y]) => [a.x + x * a.size, a.y + y * a.height]))
    : [opening(a)]
}
function marksOf(o) {
  let a = o.holes.filter((h) => h.engrave).flatMap(markPaths)
  if (o.frameCode) return a.concat(millInk(o), features.get(o)?.numbers || [])
  return o.ntKey ? a.concat(millInk(o)) : a
}
function arrayHole() {
  if (selectedHole < 0 || q.locked) return
  let a = q.holes[selectedHole],
    input = prompt('Liczba w kolumnie i wierszu, odstęp między krawędziami w mm', '1 3 4')
  if (!input) return
  let [rows, cols, gap] = input.trim().split(/\s+/).map(Number)
  if (
    !Number.isInteger(rows) ||
    !Number.isInteger(cols) ||
    rows < 1 ||
    cols < 1 ||
    rows * cols > 100 ||
    !(gap >= 0)
  )
    return alert('Podaj dwie dodatnie liczby całkowite i odstęp. Maksymalnie 100 elementów.')
  if (!canAddHoles(q,rows*cols-1)) return
  push()
  for (let n = 0; n < rows; n++)
    for (let m = 0; m < cols; m++)
      if (n || m)
        q.holes.push({
          ...structuredClone(a), motifSource:false,
          x: a.x + m * (a.size + gap),
          y: a.y + n * ((a.height || a.size) + gap)
        })
  ui()
}
function svg(w, h, items, marks = [], nested = 0) {
  let group = (color, paths) =>
    '<g stroke="' + color + '">' + paths.map((l) => '<path d="' + path([l]) + '"/>').join('') + '</g>'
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
    group('#0000ff', marks) +
    group(
      '#ff0000',
      items.flatMap((a, j) => j < nested ? [...a.slice(1), a[0]] : a.slice(1))
    ) +
    group(
      '#000000',
      items.slice(nested).map((a) => a[0])
    ) +
    '</svg>'
  )
}
let slice = 100
function worldLabels() {
  if (studio || !q || spread || q.hidden || slice < 100) return
  let [x, y] = projectPoint(showXYZ(q, q.w / 2, q.h, p.t / 2))
  if (y < 95 || y > H - 25 || x < 70 || x > W - 70) return
  let text = fmt(q.w) + ' × ' + fmt(q.h) + ' mm',
    size = text.length * 7 + 14
  ctx.fillStyle = '#101822ed'
  ctx.fillRect(x - size / 2, y - 31, size, 21)
  ctx.fillStyle = '#bbefe3'
  ctx.textAlign = 'center'
  ctx.font = '12px Segoe UI'
  ctx.fillText(text, x, y - 16)
}
function fastPaint(rows, img, buf, outline) {
  let depth = new Float32Array(W).fill(-Infinity)
  for (let y = 0; y < H; y++) {
    depth.fill(-Infinity)
    let offset = y * W
    for (let [l, r, z, s, x, j, color] of rows[y]) {
      let v = z + (l + 0.5 - x) * s + (xray && i === j ? 1e6 : 0)
      for (let n = l; n < r; n++, v += s)
        if (v > depth[n]) {
          depth[n] = v
          buf[n + offset] = color
          owners[n + offset] = j
        }
    }
    for (let x = 1; x < W; x++) {
      let k = x + offset
      if (owners[k] >= 0 && (owners[k] !== owners[k - 1] || owners[k] !== owners[k - W]))
        buf[k] = outline
    }
  }
  ctx.putImageData(img, 0, 0)
}
