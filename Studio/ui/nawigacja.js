function btn(label, action, on = false) {
  return '<button class="' + (on ? 'on' : '') + '" onclick="' + action + '">' + label + '</button>'
}
function row(...a) {
  return '<div class="row">' + a.join('') + '</div>'
}
function tick(label, val, action) {
  return (
    '<label>' +
    label +
    '<input type="checkbox" ' +
    (val ? 'checked' : '') +
    ' onchange="' +
    action +
    '"></label>'
  )
}
function choose(j, flat = false) {
  if (flat) hingePanel = false
  studio = false
  i = j
  selectedHole = -1
  tool2 = 'move'
  sketch = null
  inspect = false
  if (flat) {
    mode = 2
    zoom = 1
    patternOpen = false
  }
  if (mode === 1 && currentLayout?.placed[j]) page = currentLayout.placed[j].num
  if (p.parts[j]?.hidden) p.parts[j].hidden = false
  ui()
}
function go(m) {
  hingePanel = false
  if (m === 1) patternOpen = false
  studio = false
  mode = m
  zoom = 1
  sketch = null
  selectedHole = -1
  tool2 = 'move'
  inspect = m === 1
  ui()
}
function camera(a, b) {
  studio = false
  yaw = a
  pitch = b
  view = null
  zoom = 1
  pan = [0, 0]
  spread = 0
  mode = 0
  sketch = null
  ui()
}
function fit() {
  view = null
  pan = [0, 0]
  zoom = 1
  draw()
}
function tool(v) {
  hingePanel = false
  patternOpen = false
  studio = false
  turn = v
  mode = 0
  sketch = null
  spread = 0
  ui()
}

function toggleHide(j) {
  let o = p.parts[j]
  o.hidden = !o.hidden
  if (o.hidden && j === i) {
    let k = p.parts.findIndex((a) => !a.hidden)
    if (k >= 0) i = k
    else o.hidden = false
  }
  ui()
}
function rename() {
  let name = prompt('Nazwa elementu', q.name)
  if (name?.trim()) edit(q, 'name', name.trim())
}
function mirror() {
  if (!q || q.locked) return
  push()
  if (q.bxCuts) q.bxCuts = q.bxCuts.map((l) => l.map(([x, y]) => [1 - x, y]))
  if (q.points) q.points = q.points.map(([x, y]) => [100 - x, y]).reverse()
  for (let a of q.holes) {
    a.x = q.w - a.x
    if (a.contours) a.contours = a.contours.map((l) => l.map(([x, y]) => [-x, y]))
    if (a.points) a.points = a.points.map(([x, y]) => [-x, y]).reverse()
  }
  ui()
}
function icon(k) {
  let strokes = {
    latarnia:
      'M3 8H21M5 8V21H19V8M3 21H21M8 8V5H16V8M7 5H17M10 3A2 2 0 1 1 14 3M5 14L12 8L19 14L12 21Z M5 8L19 21M19 8L5 21',
    lamp: 'M5 8L12 5 19 8V19L12 22 5 19Z M5 8L12 11 19 8M12 11V22M9 6V4Q12 0 15 4V6M8 12V17M16 12V17',
    house: 'M2 12L9 4 17 12M4 10V20H15V10M9 4H16L22 11V18L15 20M8 20V14H11V20',
    box: 'M2 7L13 3 22 7 11 12Z M2 7V17L11 22 22 17V7M11 12V22M13 3V9',
    dino: 'M1 14L5 12 4 9 8 10 8 6 11 8 14 5 15 9 18 10 21 9 23 12 21 14 18 14 17 20 14 20 14 16 10 16 9 20 6 20 6 15Z'
  }
  return (
    '<svg viewBox="0 0 24 24" width="24" height="24"><path d="' +
    strokes[k] +
    '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  )
}
