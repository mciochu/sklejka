let sketch = null,
  view = null,
  snap = null,
  magnet = true,
  mouse = null,
  pan = [0, 0]
const render = draw
function spawn(j) {
  if (!canAddParts()) return
  push()
  let o = part(
    'Panel ' + (p.parts.length + 1),
    100,
    j === 3 ? 100 : 140,
    q ? q.x + q.w + 20 : 0,
    0,
    0,
    j === 3 ? 'Płasko' : 0,
    ['Prosta', 'Domek', 'Łuk', 'Prosta'][j]
  )
  p.parts.push(o)
  i = p.parts.length - 1
  resetView()
  ui()
}
function resetView() {
  hingePanel = false
  patternOpen = false
  studio = false
  slice = 100
  page = 0
  selectedHole = -1
  tool2 = 'move'
  drag = null
  solo = xray = false
  view = null
  pan = [0, 0]
  spread = 0
  mode = 0
  zoom = 1
  sketch = null
}
function rotatePart() {
  if (q) edit(q, 'rz', ((q.rz || 0) + 90) % 360)
}
function line(a, b, color, width = 1) {
  ctx.beginPath()
  ctx.moveTo(...a)
  ctx.lineTo(...b)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function dot(a, r, color) {
  ctx.beginPath()
  ctx.arc(...a, r, 0, 7)
  ctx.fillStyle = color
  ctx.fill()
}
function projectPoint([x, y, z]) {
  let r = x * Math.sin(yaw) + y * Math.cos(yaw)
  return [
    W / 2 + pan[0] + S * (x * Math.cos(yaw) - y * Math.sin(yaw) - view[0]),
    H / 2 + pan[1] + S * (-z * Math.cos(pitch) - r * Math.sin(pitch) - view[1])
  ]
}
function grid() {
  if (!view) return
  let m = 10 * Math.max(1, Math.ceil(10 / S))
  for (let j = -50; j <= 50; j++)
    for (let k of [0, 1]) {
      let pt = (a) => projectPoint(k ? [a, j * m, 0] : [j * m, a, 0])
      line(pt(-50 * m), pt(50 * m), j ? '#202934' : '#3e5164')
    }
}
let unit
draw = function () {
  if (!sketch) {
    render()
    live()
    if (!mode) worldLabels()
    return
  }
}

// editor
function editorForm() {
  let h = q.holes[selectedHole]
  let inputs = h
    ? ['x', 'y', 'size', ...(h.height ? ['height'] : [])]
        .map(
          (k, j) =>
            '<label>' +
            ['X', 'Y', 'Szer.', 'Wys.'][j] +
            '<input type=number step=any value="' +
            fmt(h[k]) +
            '" onchange="setHole(\'' +
            k +
            '\',+this.value)"></label>'
        )
        .join('')
    : ''
  return (
    (q.locked
      ? ''
      : '<button class="draftEdit" onclick="startSketch(true)">✎ Rysuj wycięcia i grawer</button>') +
    '<h3>Szybkie otwory</h3><fieldset ' +
    (q.locked ? 'disabled' : '') +
    '>' +
    row(...['Koło', 'Kwadrat', 'Romb'].map((k) => btn(k, "tool2='" + k + "';ui()", tool2 === k))) +
    row(...['Prostokąt', 'Gwiazda'].map((k) => btn(k, "tool2='" + k + "';ui()", tool2 === k))) +
    row(btn('Napis do graweru', 'inscription()')) +
    row(
      btn('Przesuń', "tool2='move';ui()", tool2 === 'move'),
      btn('Punkty', "tool2='node';ui()", tool2 === 'node')
    ) +
    '<small>' +
    (tool2 === 'node'
      ? 'Przeciągnij punkt własnego obrysu. Dwuklik dodaje wierzchołek.'
      : 'Wybierz kształt i kliknij na płytce. Punkt zerowy jest w lewym dolnym rogu.') +
    '</small>' +
    (h
      ? '<h3>' +
        (h.engrave ? 'Grawer ' : 'Otwór ') +
        (selectedHole + 1) +
        '</h3><div class="row">' +
        inputs +
        '</div>' +
        (h.contours ? '' : tick('Grawer zamiast cięcia', h.engrave, 'toggleMark()')) +
        tick('Stały rozmiar', h.fixed, 'push();q.holes[selectedHole].fixed=this.checked') +
        row(
          btn('Kopiuj', 'copyHole()'),
          btn('Siatka', 'arrayHole()'),
          btn('W okręgu', 'polarArray()'),
          btn('Usuń', 'delHole()')
        )
      : '') +
    '</fieldset>'
  )
}
function setHole(k, v) {
  if (!Number.isFinite(v) || v > 5000 || v < 0 || (!v && k !== 'x' && k !== 'y')) return
  push()
  if (q.holes[selectedHole].motifSource) q.holes[selectedHole].motifSource=false
  q.holes[selectedHole][k] = v
  ui()
}
function delHole() {
  if (selectedHole < 0 || q.locked) return
  push()
  q.holes.splice(selectedHole, 1)
  selectedHole = -1
  ui()
}
function copyHole() {
  if (!q || q.locked || !q.holes[selectedHole]) return
  if (!canAddHoles(q)) return
  let a = structuredClone(q.holes[selectedHole])
  a.motifSource=false
  push()
  a.x += a.size + 2
  q.holes.push(a)
  selectedHole = q.holes.length - 1
  ui()
}
function editorPaint(tr, m) {
  flatMap = {
    from: ([x, y]) => tr([x - m.l, m.t - y]),
    to: (e) => {
      let [x, y] = tr([0, 0])
      return [(e.offsetX - x) / S + m.l, m.t - (e.offsetY - y) / S]
    }
  }
  let map = flatMap.from
  if (tool2 === 'node' && q.shape === 'Własna')
    for (let [x, y] of q.points || []) dot(map([(x * q.w) / 100, (y * q.h) / 100]), 4, '#e1fff2')
  if (q.frameCode || q.ntKey) {
    ctx.strokeStyle = '#633719'
    ctx.lineWidth = Math.min(1.6, Math.max(.65, S * .14))
    ctx.stroke(new Path2D(path(millInk(q).concat(features.get(q).numbers || []).map(l => l.map(map)))))
  }
  for (let [j, a] of q.holes.entries()) {
    let l = new Path2D(path(markPaths(a).map((l) => l.map(map))))
    ctx.strokeStyle = j === selectedHole ? '#fbbb59' : a.engrave ? '#9ccfff' : '#a9ddd1'
    ctx.lineWidth = j === selectedHole ? 3 : 1
    ctx.stroke(l)
    dot(map([a.x, a.y]), 3, '#e7e5df')
  }
  let [x, y] = map([0, 0])
  ctx.font = '12px Segoe UI'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#cee1ef'
  ctx.fillText(fmt(m.w) + ' × ' + fmt(m.h) + ' mm', W / 2, Math.min(H - 36, y + 24))
}
function flatStart(e) {
  if (patternOpen) return
  if (!q || !flatMap || q.locked) return
  let [x, y] = flatMap.to(e),
    round = (v) => Math.round(v * 10) / 10
  x = round(x)
  y = round(y)
  if (tool2 === 'node') {
    if (q.shape !== 'Własna' || !q.points) return
    let k = q.points.findIndex(([u, v]) => Math.hypot((u * q.w) / 100 - x, (v * q.h) / 100 - y) * S < 10)
    if (k >= 0) {
      drag = { node: k, flat: true }
      c.setPointerCapture(e.pointerId)
    }
    return
  }
  if (tool2 !== 'move') {
    if (!inside([x, y], geom(q)[0]) || !canAddHoles(q)) return
    push()
    let d = fmt(Math.min(q.w, q.h) * 0.14)
    q.holes.push({ type: tool2, x, y, size: d, ...(tool2 === 'Prostokąt' ? { height: d * 0.62 } : {}) })
    selectedHole = q.holes.length - 1
    tool2 = 'move'
    ui()
    return
  }
  selectedHole = q.holes.findIndex((a) =>
    a.contours
      ? Math.abs(x - a.x) <= a.size / 2 && Math.abs(y - a.y) <= a.height / 2
      : inside([x, y], opening(a))
  )
  if (selectedHole >= 0) {
    let a = q.holes[selectedHole]
    drag = { flat: true, dx: a.x - x, dy: a.y - y }
    c.setPointerCapture(e.pointerId)
  }
  ui()
}
function flatMove(e) {
  if (!drag?.flat) return
  if (!drag.active) {
    push()
    drag.active = true
  }
  let [x, y] = flatMap.to(e)
  if (drag.node != null)
    q.points[drag.node] = [x / q.w, y / q.h].map((v) => Math.max(0, Math.min(100, v * 100)))
  else Object.assign(q.holes[selectedHole], { motifSource:false, x: fmt(x + drag.dx), y: fmt(y + drag.dy) })
  draw()
}
c.ondblclick = (e) => {
  if (sketch) return
  if (mode === 2 && q && !q.locked && tool2 === 'node' && q.points) {
    let [x, y] = flatMap.to(e),
      d = 12 / S,
      k = -1
    let a = q.points.map(([u, v]) => [(u * q.w) / 100, (v * q.h) / 100])
    a.forEach((v, j) => {
      let r = distanceTo([[x, y]], [v, a[(j + 1) % a.length]])
      if (r < d) {
        d = r
        k = j
      }
    })
    if (k >= 0) {
      push()
      q.points.splice(k + 1, 0, [(100 * x) / q.w, (100 * y) / q.h])
      ui()
    }
  } else if ((!mode && q) || (mode === 1 && q)) go(2)
}
function polarArray() {
  let h = q?.holes[selectedHole]
  if (!h || q.locked) return
  let raw = prompt(
    'Liczba elementów i środek okręgu X Y w mm. Pierwszym elementem jest zaznaczony kształt.',
    [6, fmt(q.w / 2), fmt(q.h / 2)].join(' ')
  )
  if (!raw) return
  let [n, x, y] = raw.trim().replaceAll(',', '.').split(/\s+/).map(Number)
  if (
    !Number.isInteger(n) ||
    n < 2 ||
    n > 100 ||
    q.holes.length + n - 1 > projectLimits.holes ||
    !Number.isFinite(x + y) ||
    Math.hypot(x - h.x, y - h.y) < 0.01
  )
    return alert('Wybierz od 2 do 100 elementów oraz środek inny niż środek kształtu.')
  let a = h.x - x,
    b = h.y - y
  push()
  for (let j = 1; j < n; j++) {
    let t = (2 * Math.PI * j) / n,
      u = Math.cos(t),
      v = Math.sin(t)
    q.holes.push({ ...structuredClone(h), motifSource:false, x: x + a * u - b * v, y: y + a * v + b * u })
  }
  ui()
}
