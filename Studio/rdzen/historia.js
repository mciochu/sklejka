let redoList = [],
  serial = 1,
  page = 0,
  inspect = false,
  findings = [],
  bill = {},
  currentLayout,
  tool2 = 'move',
  flatMap,
  selectedHole = -1
const id = () => 'p' + Date.now().toString(36) + '_' + serial++
const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function identify() {
  for (let o of p.parts) {
    o.id ??= id()
    o.rx ??= 0
    o.ry ??= 0
    o.rz ??= 0
  }
  p.locks ??= []
  p.kind ??= 'free'
  p.over ??= 6
  p.style ??= 'Gwiazda'
  p.power ??= 0
  p.rate ??= 0
  p.sheetPrice ??= 0
  p.speed ??= 0
  p.passes ??= 1
}
function push() {
  if (p) {
    hist.push(JSON.stringify(p))
    if (hist.length > 60) hist.shift()
  }
  redoList = []
}
function restore(x) {
  exactScale = !!x.unit
  resetView()
  p = x
  i = 0
  identify()
  if (p.niet && p.parts.some((o) => o.ntKey)) {
    studio = true
    yaw = isFlight() ? -0.28 : -0.69
    pitch = isFlight() ? 0.55 : 0.325
  }
  if (p.kind === 'latarnia') {
    patternOpen = !!q?.pattern || !!p.parts[0]?.pattern
    studio = true
    yaw = -0.79
    pitch = 0.122
  }
  ui()
}
function undo() {
  if (hist.length) {
    redoList.push(JSON.stringify(p))
    restore(JSON.parse(hist.pop()))
  }
}
function redo() {
  if (redoList.length) {
    hist.push(JSON.stringify(p))
    restore(JSON.parse(redoList.pop()))
  }
}
