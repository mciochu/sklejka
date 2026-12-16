// Szkic jest transakcją. Anulowanie nie zmienia modelu ani historii projektu.
function startSketch(editing = false, op = 'cut', supplied = null) {
  if (editing && (!q || q.locked)) return alert('Wybierz odblokowaną część.')
  const d = $('draft'),
    G = outline2,
    source = editing ? q : null
  const { tools, roles, help } = sketchForm
  const val = (k) => $('ds' + k).valueAsNumber
  let items = editing
    ? [
        { pts: G.base(q), role: 'outer' },
        ...q.holes
          .filter((a) => !a.contours)
          .map((a) => ({ pts: opening(a), role: a.engrave ? 'mark' : 'cut', original: a }))
      ]
    : []
  let fixed = editing ? q.holes.filter((a) => a.contours) : []
  let sel = 0,
    node = -1,
    pen = [],
    tool = editing ? 'pick' : 'poly',
    history = [],
    future = [],
    hold = null,
    preview = null,
    mouse = null,
    unit = 2,
    ox = 0,
    oy = 0,
    ww,
    hh
  let original = JSON.stringify(items[0]?.pts)
  let noOuter = editing && (source.hinge || source.ntWall || source.ntBase || source.hoop)
  sketchForm.open(d, source, editing)
  const canvas = $('dsCanvas'),
    g = canvas.getContext('2d'),
    role = $('dsRole'),
    snap = d.querySelector('input[type=checkbox]')
  role.value = op
  if (noOuter) for (let el of role.options) el.disabled = !['cut', 'mark'].includes(el.value)
  const active = () => items[sel],
    step = () => Math.min(500, Math.max(0.05, val('grid') || 1)),
    screen = ([x, y]) => [ox + x * unit, oy - y * unit]
  const msg = (s = '', err = false) => {
    let el = $('dsMsg')
    el.textContent = s || 'Wymiary w mm · Kontury ' + items.length
    el.style.color = err ? '#ffaf86' : '#89dec9'
  }
  function trap(fn) {
    try {
      msg()
      fn()
    } catch (e) {
      msg(e.message, true)
      paint()
    }
  }
  function snapshot() {
    return structuredClone({ items, sel, node, pen })
  }
  function remember(state = snapshot()) {
    history.push(state)
    if (history.length > 60) history.shift()
    future = []
  }
  function back(a, b) {
    if (!a.length) return
    b.push(snapshot())
    let t = a.pop()
    items = t.items
    sel = t.sel
    node = t.node
    pen = t.pen
    hold = preview = null
    tool = pen.length ? 'poly' : 'pick'
    panel()
  }
  function fitView() {
    ww = canvas.width = canvas.clientWidth
    hh = canvas.height = canvas.clientHeight
    let all = items.flatMap((o) => o.pts).concat(pen)
    let m = limits([
      all.length > 1
        ? all
        : [
            [0, 0],
            [150, 130]
          ]
    ])
    unit = Math.max(0.02, Math.min(150, (ww - 88) / (m.w || 50), (hh - 88) / (m.h || 50)))
    ox = ww / 2 - (unit * (m.r + m.l)) / 2
    oy = hh / 2 + (unit * (m.t + m.b)) / 2
    paint()
  }
  function zoomAt(x, y, f) {
    let next = Math.min(300, Math.max(0.01, unit * f))
    ox = x - ((x - ox) * next) / unit
    oy = y - ((y - oy) * next) / unit
    unit = next
    paint()
  }

  function panel() {
    sketchForm.sync({
      d,
      active,
      tool,
      history,
      future,
      role,
      items,
      noOuter,
      sel,
      pen,
      node,
      msg,
      paint
    })
  }
  function paint() {
    paintSketch({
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
    })
  }
  function addLoop(pts) {
    pts = G.clean(pts)
    G.validate(pts)
    let r = role.value
    if (!items.length) {
      remember()
      items = [{ pts, role: 'outer' }]
      sel = 0
    } else if (r === 'cut' || r === 'mark') {
      remember()
      items.push({ pts, role: r })
      sel = items.length - 1
    } else merge(pts, r, false)
    pen = []
    node = -1
    tool = 'pick'
    panel()
  }
  function merge(pts, op, drop) {
    if (noOuter) throw Error('Obrys specjalny jest chroniony.')
    let [outer, ...holes] = G.combine(items[0].pts, pts, op)
    remember()
    items[0] = { pts: outer, role: 'outer' }
    if (drop) items.splice(sel, 1)
    items.push(...holes.map((pts) => ({ role: 'cut', pts })))
    sel = 0
    node = -1
  }
  function change(l) {
    if (!active() || (!sel && noOuter)) return
    G.validate(l)
    remember()
    active().pts = l
    delete active().original
    panel()
  }
  function point(v) {
    if (!v.every(Number.isFinite)) throw Error('Podaj obie współrzędne.')
    if (pen.length > 2 && G.dist(v, pen[0]) < 0.001) return addLoop(pen)
    if (pen.some((w) => G.dist(v, w) < 0.001)) return
    remember()
    pen.push(v)
    panel()
  }
  function figure(A, B) {
    return G.shape(
      tool,
      A,
      B,
      Math.min(60, Math.max(3, Math.round(val('sides') || 6))),
      Math.max(0.1, val('radius') || 5)
    )
  }
  function commit() {
    if (pen.length) addLoop(pen)
    commitSketch({ items, original, noOuter, source, editing, fixed, d, G })
  }
  function act(k) {
    if (k === 'cancel') return d.close()
    if (k === 'ok') return commit()
    if (k === 'undo' || k === 'redo') return k === 'undo' ? back(history, future) : back(future, history)
    if (k === 'in' || k === 'out') return zoomAt(ww / 2, hh / 2, k === 'in' ? 1.3 : 1 / 1.3)
    if (k === 'fit') return fitView()
    let a = active(),
      l = a?.pts,
      m = l && limits([l]),
      xy = l && G.center(l)
    if (k === 'point') return point([val('px'), val('py')])
    if (k === 'close') return addLoop(pen)
    if (pen.length) throw Error('Zamknij łamaną Enterem lub porzuć ją klawiszem Esc.')
    if (k in tools) {
      tool = k
      node = -1
      panel()
      return
    }
    if (k.startsWith('sel')) {
      sel = +k.slice(3)
      node = -1
      tool = 'pick'
      panel()
      return
    }
    if (k === 'place' || k === 'scale') {
      let [x, y, w, h] = ['x', 'y', 'w', 'h'].map(val)
      if (!Number.isFinite(x + y + w + h) || w <= 0 || h <= 0)
        throw Error('Sprawdź położenie oraz dodatnie wymiary.')
      if (k === 'place') {
        addLoop(figure([x, y], [x + w, y + h]))
        fitView()
      } else change(G.mapBox(l, x, y, w, h))
      return
    }
    if (!a || (!sel && noOuter)) return
    if (k === 'center') {
      let [x, y] = sel ? G.center(items[0].pts) : [(ww / 2 - ox) / unit, (oy - hh / 2) / unit]
      return change(l.map(([u, v]) => [u + x - xy[0], v + y - xy[1]]))
    }
    if (k === 'rotate') {
      let angle = (val('deg') * Math.PI) / 180,
        c = Math.cos(angle),
        s = Math.sin(angle)
      return change(
        l.map(([x, y]) => [
          xy[0] + (x - xy[0]) * c - (y - xy[1]) * s,
          xy[1] + (x - xy[0]) * s + (y - xy[1]) * c
        ])
      )
    }
    if (k === 'flipX' || k === 'flipY')
      return change(
        l.map((v) => v.map((x, j) => (j === (k === 'flipX' ? 0 : 1) ? 2 * xy[j] - x : x))).reverse()
      )
    if (k === 'nodeSet' && node >= 0)
      return change(l.map((v, j) => (j === node ? [val('u'), val('v')] : v)))
    if (k === 'smooth' && node >= 0) {
      change(G.fillet(l, node, Math.max(0.1, val('radius') || 5)))
      node = -1
    }
    if (k === 'dropNode' && node >= 0) {
      change(l.filter((_, j) => j !== node))
      node = -1
    }
    if (k === 'remove' && sel) {
      remember()
      items.splice(sel, 1)
      sel = 0
      node = -1
    }
    if (k === 'mark' && sel) {
      remember()
      a.role = a.role === 'cut' ? 'mark' : 'cut'
      delete a.original
    }
    if (k === 'dup' && sel) {
      remember()
      items.push({ role: a.role, pts: l.map(([x, y]) => [x + m.w + 4, y]) })
      sel = items.length - 1
    }
    if ((k === 'union' || k === 'minus') && sel) merge(l, k, true)
    panel()
  }
  function pos(e) {
    let v = [(e.offsetX - ox) / unit, (oy - e.offsetY) / unit]
    let u = snap.checked && !e.altKey ? step() : 0.001
    return v.map((x) => fmt(Math.round(x / u) * u))
  }
  function rigid(A, B, axis) {
    let dx = B[0] - A[0],
      dy = B[1] - A[1]
    if (axis) return Math.abs(dx) > Math.abs(dy) ? [B[0], A[1]] : [A[0], B[1]]
    let d = Math.max(Math.abs(dx), Math.abs(dy))
    return [A[0] + (Math.sign(dx) || 1) * d, A[1] + (Math.sign(dy) || 1) * d]
  }
  function edge(l, v) {
    let k = -1,
      d = 12 / unit
    l.forEach((a, j) => {
      let r = distanceTo([v], [a, G.at(l, j + 1)])
      if (r < d) {
        d = r
        k = j
      }
    })
    return k
  }
  d.onclick = (e) => {
    let k = e.target.dataset.do
    if (k) trap(() => act(k))
  }
  d.oncancel = (e) => {
    if (pen.length) {
      e.preventDefault()
      remember()
      pen = []
      panel()
    }
  }
  d.onchange = (e) => {
    if (e.target.id === 'dsgrid' || e.target === snap) paint()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015))
  }
  canvas.onpointerdown = (e) =>
    trap(() => {
      canvas.setPointerCapture(e.pointerId)
      let v = pos(e),
        raw = [(e.offsetX - ox) / unit, (oy - e.offsetY) / unit]
      if (e.button) {
        hold = { pan: true, x: e.offsetX, y: e.offsetY, ox, oy }
        return
      }
      if (tool === 'poly') {
        if (pen.length > 2 && G.dist(raw, pen[0]) * unit < 10) return addLoop(pen)
        point(e.shiftKey && pen.length ? rigid(pen.at(-1), v, true) : v)
        return
      }
      if (tool === 'pick') {
        let j = items.findLastIndex((a) => inside(raw, a.pts) || edge(a.pts, raw) >= 0)
        if (j < 0) return
        sel = j
        node = -1
        panel()
      }
      let l = active()?.pts
      if (help[tool] && tool !== 'pencil' && (!l || (!sel && noOuter))) return
      if (tool === 'node') {
        node = l.findIndex((a) => G.dist(a, raw) * unit < 8)
        panel()
        if (node < 0) return
      }
      let index = tool === 'curve' ? edge(l, raw) : -1
      if (tool === 'curve' && index < 0) throw Error('Kliknij bok zaznaczonej figury i przeciągnij.')
      hold = { start: v, l, index, x: e.offsetX, y: e.offsetY }
      if (tool === 'pencil') preview = [raw]
    })
  canvas.onpointermove = (e) => {
    let v = (mouse = pos(e))
    if (!hold) {
      if (tool === 'poly' && e.shiftKey && pen.length) mouse = rigid(pen.at(-1), v, true)
      paint()
      return
    }
    let { start, l, index, x, y } = hold
    if (hold.pan) {
      ox = hold.ox + e.offsetX - x
      oy = hold.oy + e.offsetY - y
      paint()
      return
    }
    if (Math.hypot(e.offsetX - x, e.offsetY - y) < 2) return
    if (tool === 'pick') {
      if (e.shiftKey) v = rigid(start, v, true)
      preview = l.map((a) => a.map((z, j) => z + v[j] - start[j]))
    } else if (tool === 'node') preview = l.map((a, j) => (j === node ? v : a))
    else if (tool === 'curve') {
      let a = l[index],
        b = G.at(l, index + 1),
        control = v.map((x, j) => 2 * x - (a[j] + b[j]) / 2)
      preview = l.slice()
      preview.splice(index + 1, 0, ...G.curve(a, control, b).slice(1, -1))
    } else if (tool === 'pencil') {
      let pt = [(e.offsetX - ox) / unit, (oy - e.offsetY) / unit]
      if (G.dist(pt, preview.at(-1)) * unit > 2 && preview.length < 5000) preview.push(pt)
    } else preview = figure(start, e.shiftKey ? rigid(start, v, false) : v)
    paint()
  }
  canvas.onpointerup = (e) =>
    trap(() => {
      let l = preview
      hold = preview = null
      if (!l) return
      if (tool === 'pencil') addLoop(simplify(l, Math.max(0.05, 0.9 / unit)))
      else if (help[tool]) change(l)
      else addLoop(l)
    })
  canvas.onpointercancel = () => {
    hold = preview = null
    paint()
  }
  canvas.ondblclick = (e) =>
    trap(() => {
      if (tool !== 'node' || !active() || (!sel && noOuter)) return
      let v = pos(e),
        l = active().pts,
        j = edge(l, [(e.offsetX - ox) / unit, (oy - e.offsetY) / unit])
      if (j < 0) return
      let copy = l.slice()
      copy.splice(j + 1, 0, v)
      change(copy)
      node = j + 1
      panel()
    })
  d.onkeydown = (e) => {
    e.stopPropagation()
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Enter') {
        e.preventDefault()
        let id = e.target.id
        if (['dspx', 'dspy'].includes(id)) trap(() => act('point'))
        else if (['dsu', 'dsv'].includes(id)) trap(() => act('nodeSet'))
        else if (id === 'dsdeg') trap(() => act('rotate'))
        else if (['dsx', 'dsy', 'dsw', 'dsh'].includes(id))
          trap(() => act(help[tool] ? 'scale' : 'place'))
      }
      return
    }
    if (e.key === 'Escape') return
    let k = e.key.toLowerCase(),
      dir = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] }[k]
    let cmd = e.ctrlKey
      ? { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', d: 'dup' }[k]
      : {
          delete: node >= 0 ? 'dropNode' : 'remove',
          backspace: 'undo',
          enter: pen.length ? 'close' : null
        }[k]
    if (cmd || dir) {
      e.preventDefault()
      trap(() => {
        if (cmd) return act(cmd)
        if (active())
          change(
            active().pts.map((v, j) =>
              node < 0 || node === j ? v.map((a, k) => a + dir[k] * (e.shiftKey ? step() : 0.1)) : v
            )
          )
      })
    }
  }
  const resize = () => {
    if (d.open) fitView()
  }
  window.addEventListener('resize', resize)
  d.onclose = () => {
    window.removeEventListener('resize', resize)
    if (!d.open) {
      d.innerHTML = ''
      d.onclick = d.onkeydown = d.onchange = d.oncancel = d.onclose = null
    }
  }
  if (supplied) {
    let loops = supplied.map((pts) => ({ pts, role: op }))
    if (!editing) {
      loops[0].role = 'outer'
      items = loops
    } else items.push(...loops)
    sel = editing ? items.length - 1 : 0
    tool = 'pick'
  }
  fitView()
  panel()
}
function nextX() {
  return p.parts.length ? Math.max(...p.parts.map((o) => planeBounds(o, geom(o))[0][1])) + 12 : 0
}
