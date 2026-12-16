c.oncontextmenu = (e) => e.preventDefault()
c.onpointerdown = (e) => {
  if (mode === 2) return flatStart(e)
  let handle = !mode && !e.button && !spread && q && handleAt(e)
  let hit = mode
    ? hits
        .slice()
        .reverse()
        .find(([l]) => ctx.isPointInPath(l, e.offsetX, e.offsetY, 'evenodd'))
    : null
  let id = mode ? hit?.[1] : q ? owners?.[Math.floor(e.offsetY) * W + Math.floor(e.offsetX)] : -1
  if (!handle && id >= 0 && !e.button && !studio) {
    i = id
    q = p.parts[i]
    selectedHole = -1
  }
  drag = {
    pick: id,
    x: e.offsetX,
    y: e.offsetY,
    a: yaw,
    b: pitch,
    handle,
    orig: { ...q },
    pan: [...pan],
    scroll: e.button === 1
  }

  c.setPointerCapture(e.pointerId)
}
c.onpointermove = (e) => {
  if (!drag && !sketch && !mode) {
    c.style.cursor = q && !spread && handleAt(e) ? 'move' : 'grab'
    return
  }
  if (mode === 2) return flatMove(e)
  if (!drag || mode) return
  let x = e.offsetX - drag.x,
    y = e.offsetY - drag.y
  if (!drag.active && Math.hypot(x, y) < 3) return
  if (drag.scroll) {
    pan = [drag.pan[0] + x, drag.pan[1] + y]
  } else if (drag.handle) {
    if (!drag.active) {
      push()
    }
    let { k, d, len } = drag.handle,
      key = (turn ? 'r' : '') + axes[k].toLowerCase(),
      amount = (x * d[0] + y * d[1]) / (turn ? 1 : S * len),
      step = e.shiftKey ? (turn ? 15 : 5) : e.ctrlKey ? 0.1 : 1
    let prev = q[key] || 0
    q[key] = (drag.orig[key] || 0) + Math.round(amount / step) * step
    if (!turn && !e.altKey && !solo) assist(key)
    if (!turn) moveGroup(q, key, q[key] - prev)
    else {
      q[key] %= 360
      if (magnet && !e.altKey && Math.abs(q[key] - 90 * Math.round(q[key] / 90)) <= 2)
        q[key] = 90 * Math.round(q[key] / 90)
    }
    let input = right.querySelectorAll('fieldset.pose .row input')[k + (turn ? 3 : 0)]
    if (input) input.value = fmt(q[key])
  } else {
    yaw = drag.a + x * 0.009
    pitch = Math.max(0.16, Math.min(1.42, drag.b + y * 0.009))
    view = null
  }
  drag.active = true
  schedulePaint()
}
c.onpointerup = () => {
  if (!drag) return
  let pick = drag.pick,
    clicked = studio && !drag.active && pick >= 0
  drag = null
  if (clicked) {
    choose(pick)
    return
  }
  ui()
}
c.onpointercancel = () => {
  drag = snap = null
  ui()
}
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')?.open || /INPUT|SELECT/.test(e.target.tagName)) return
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault()
    saveProject()
    return
  }
  if (e.ctrlKey && e.key === 'd') {
    e.preventDefault()
    if (mode === 2 && selectedHole >= 0) copyHole()
    else add()
    return
  }
  if (!e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'r') rotatePart()
  if (!e.ctrlKey && !e.altKey && e.key.toLowerCase() === 's') startSketch()
  if (!e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'e' && q) startSketch(true)
  if (e.ctrlKey && e.key === 'z') {
    e.preventDefault()
    undo()
  }
  if (e.ctrlKey && e.key === 'y') {
    e.preventDefault()
    redo()
  }
  if (
    !mode &&
    q &&
    !q.locked &&
    !studio &&
    !spread &&
    !drag &&
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(e.key)
  ) {
    e.preventDefault()
    let k = e.key.startsWith('Page') ? 'z' : ['ArrowLeft', 'ArrowRight'].includes(e.key) ? 'x' : 'y'
    let sign = ['ArrowUp', 'ArrowRight', 'PageUp'].includes(e.key) ? 1 : -1
    let field = turn ? 'r' + k : k
    edit(q, field, fmt((q[field] || 0) + sign * (e.shiftKey ? (turn ? 15 : 5) : e.ctrlKey ? 0.1 : 1)))
    return
  }
  if (e.key === 'Delete' && q) {
    if (mode === 2) delHole()
    else removePart()
  }
  if (e.key === 'Escape') {
    tool2 = 'move'
    selectedHole = -1
    ui()
  }
})

let pendingPaint = 0
function schedulePaint() {
  if (pendingPaint) return
  pendingPaint = requestAnimationFrame(() => {
    pendingPaint = 0
    if (drag) draw()
  })
}
