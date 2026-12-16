function paintSketch({
  g,
  ww,
  hh,
  step,
  unit,
  screen,
  ox,
  oy,
  items,
  sel,
  fixed,
  active,
  pen,
  preview,
  tool,
  noOuter,
  node,
  mouse,
  G
}) {
  g.clearRect(0, 0, ww, hh)
  let s = step() * unit
  while (s < 10) s *= 2
  function line(a, b, color, w = 1) {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(...a)
    g.lineTo(...b)
    g.stroke()
  }
  function dot(v, color, r) {
    g.fillStyle = color
    g.beginPath()
    g.arc(...screen(v), r, 0, 2 * Math.PI)
    g.fill()
  }
  g.font = '11px Segoe UI'
  g.fillStyle = '#849ab0'
  for (let k = Math.floor(-ox / s); k * s + ox <= ww; k++) {
    let x = k * s + ox
    line([x, 0], [x, hh], !k ? '#488a82' : k % 5 ? '#1e2b39' : '#304254')
    if (!(k % 5)) g.fillText(fmt((k * s) / unit), x + 3, 14)
  }
  for (let k = Math.floor((oy - hh) / s); oy - k * s >= 0; k++) {
    let y = oy - k * s
    line([0, y], [ww, y], !k ? '#488a82' : k % 5 ? '#1e2b39' : '#304254')
    if (!(k % 5)) g.fillText(fmt((k * s) / unit), 4, y - 4)
  }
  function loop(pts, stroke, fill, weight = 1.5, close = true) {
    if (!pts.length) return
    g.beginPath()
    pts.forEach((v, j) => (j ? g.lineTo(...screen(v)) : g.moveTo(...screen(v))))
    if (close) g.closePath()
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    g.strokeStyle = stroke
    g.lineWidth = weight
    g.stroke()
  }
  items.forEach(({ pts, role: r }, k) =>
    loop(
      pts,
      k === sel ? '#ffd18c' : r === 'outer' ? '#65ddbb' : r === 'mark' ? '#86baff' : '#f18a86',
      r === 'outer' ? '#b9d1c52b' : r === 'cut' ? '#101824bd' : null,
      k === sel ? 2.3 : 1.4
    )
  )
  for (let h of fixed) for (let l of markPaths(h)) loop(l, '#7292ba', null, 1)
  let a = active()
  if (a && !pen.length && !preview) {
    if (tool === 'node' && (!noOuter || sel))
      a.pts.forEach((v, j) => dot(v, j === node ? '#fff' : '#ffb467', j === node ? 6 : 3.5))
    if (tool === 'pick' || tool === 'node') {
      let m = limits([a.pts]),
        [x, y] = screen([m.l, m.t])
      g.fillStyle = '#ffe2ab'
      g.font = 'bold 12px Segoe UI'
      g.fillText(fmt(m.w) + ' × ' + fmt(m.h) + ' mm', x, Math.max(28, y - 10))
    }
  }
  if (preview?.length) loop(preview, '#75f5d2', '#54e2b51c', 2)
  if (pen.length) {
    loop(mouse ? [...pen, mouse] : pen, '#7cf2d6', null, 2, false)
    pen.forEach((v, j) => dot(v, j ? '#8aebd5' : '#ffb76d', j ? 3 : 6))
  }
  if (mouse && tool !== 'pick') dot(mouse, '#d7f8ff', 3)
  let span = preview?.length && limits([preview]),
    last = pen.at(-1)
  $('dsPos').textContent =
    (mouse ? 'X ' + fmt(mouse[0]) + '   Y ' + fmt(mouse[1]) : '') +
    (span
      ? '   ·   ' + fmt(span.w) + ' × ' + fmt(span.h)
      : last && mouse
      ? '   ·   ' + fmt(G.dist(mouse, last))
      : '') +
    ' mm'
}
