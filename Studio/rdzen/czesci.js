function part(name, w, h, x, y, z, r, shape = 'Prosta') {
  return { id: id(), name, w, h, x, y, z, r, shape, holes: [], rx: 0, ry: 0, rz: 0 }
}
function customPanel(name, pts, x, y, z, r) {
  let m = limits([pts]),
    o = part(name, m.w, m.h, x, y, z, r, 'Własna')
  o.points = pts.map(([u, v]) => [((u - m.l) * 100) / m.w, ((v - m.b) * 100) / m.h])
  return o
}
function roofs(w, d, rise, peak, t, over, x = 0, y = 0) {
  let half = w / 2,
    a = Math.atan2(rise, half),
    L = (half + over) / Math.cos(a)
  return [-1, 1].map((side) => {
    let o = part(
      side === 1 ? 'Dach prawy' : 'Dach lewy',
      L,
      d + 2 * over,
      x + half + side * ((half + over) / 2 + (t * Math.sin(a)) / 2) - L / 2,
      y - over,
      peak - (L * Math.sin(a)) / 2 + (t * (Math.cos(a) - 1)) / 2,
      'Płasko'
    )
    o.ry = (side * a * 180) / Math.PI
    o.glue = true
    return o
  })
}
function adjustHoles(o, w, h) {
  let a = w / o.w,
    b = h / o.h
  for (let v of o.holes) {
    v.x *= a
    v.y *= b
    if (!v.fixed) {
      v.size *= v.height ? a : Math.min(a, b)
      if (v.height) v.height *= b
    }
  }
}
function mates(o) {
  let set = new Set([o.id])
  if (o.ntGroup) for (let a of p.parts) if (a.ntGroup === o.ntGroup) set.add(a.id)
  for (let pass = 0; pass < p.parts.length; pass++)
    for (let pair of p.locks) if (pair.some((x) => set.has(x))) pair.forEach((x) => set.add(x))
  return p.parts.filter((a) => set.has(a.id))
}
function lockPair(j) {
  let ids = [q.id, p.parts[j].id].sort()
  push()
  let pos = p.locks.findIndex((a) => a.join() === ids.join())
  if (pos < 0) p.locks.push(ids)
  else p.locks.splice(pos, 1)
  ui()
}
function moveGroup(o, k, d) {
  for (let b of mates(o)) if (o !== b) b[k] += d
}
function acceptsFrameThickness(value) {
  if (!p.parts.some(o=>o.frameCode) || Math.abs(value-3*(p.unit||1))<1e-6) return true
  alert('Wpusty walcowni są zaprojektowane dla sklejki 3 mm. Zmień rozmiar przez „Wymiary i skala”.')
  return false
}
function edit(o, key, v) {
  if (o===p && key==='t' && !acceptsFrameThickness(v)) return ui()
  if (typeof v === 'number' && !Number.isFinite(v)) return
  if (o===p && key==='t' && (v<.1 || v>projectLimits.thickness)) {
    alert('Podaj grubość od 0,1 do 100 mm.')
    return ui()
  }
  if (key === 'power') v = Math.min(100, v)
  if (key === 'kerf') v = Math.min(2, v)
  if (key === 'passes') v = Math.max(1, Math.round(v))
  if (p.survey16 && o === p && key === 't') {
    if (!confirm('Odtworzyć warstwy z pomiarów bez ręcznych edycji?')) return ui()
    try {
      let parts = ntMake(p.survey16.rows, p.survey16.scale, v)
      push()
      restore({ ...p, parts, t: v, locks: [] })
    } catch (e) {
      alert(e.message)
      ui()
    }
    return
  }
  if (p.niet && o === p && key === 't') return nietNew(p.niet, v)
  if (p.bx && o === p && key === 't' && v !== p.t) {
    ui()
    bxEdit()
    {
      let idx = bxRow.fields.findIndex((a) => a[0] === 'thickness')
      if (idx >= 0) {
        let a = $('bxF' + idx)
        a.value = fmt(v)
        bxChange(idx, a)
      }
    }
    return
  }
  if (p.kind === 'latarnia' && o === p) {
    if (key === 'diamonds') v = Math.max(2, Math.min(6, Math.round(v)))
    if (key === 'tower') v = Math.max(24, v)
    if (key === 'w' || key === 'd') v = Math.max(v, 60, 14 * p.t)
    if (key === 't' && v > Math.min(p.w, p.d) / 14) {
      alert('Do grubszej sklejki zwiększ szerokość i głębokość korpusu.')
      ui()
      return
    }
  }
  if (o !== p && o.locked && key !== 'locked') return ui()
  push()
  if (key === 'r' && v !== 'Płasko') v = +v
  if (o === p && ['t', 'w', 'd', 'h', 'over', 'style', 'diamonds', 'tower'].includes(key))
    updateKit(key, v)
  else {
    if (o !== p && ['x', 'y', 'z'].includes(key)) {
      if (magnet && Math.abs(v - o[key]) < 0.03 && links.some((l) => l.a === o || l.b === o)) v = o[key]
      moveGroup(o, key, v - o[key])
    }
    if (o !== p && ['w', 'h'].includes(key)) adjustHoles(o, key === 'w' ? v : o.w, key === 'h' ? v : o.h)
    o[key] = ['rx', 'ry', 'rz'].includes(key) ? v % 360 : v
  }
  p.g = Math.max(0.05 - p.t, p.g)
  ui()
}
function removePart() {
  if (!q || q.locked) return
  push()
  p.locks = p.locks.filter((pair) => !pair.includes(q.id))
  p.parts.splice(i, 1)
  i = Math.max(0, i - 1)
  ui()
}
function add(copy = true) {
  if (!q || !canAddParts()) return
  if (q.frameCode) return duplicateFramePanel(q)
  push()
  resetView()
  let o = structuredClone(q)
  delete o.role
  delete o.ntGroup
  delete o.ntKey
  delete o.ntProfile
  delete o.ntEnds
  delete o.ntDecor
  delete o.ntLaminate
  delete o.ntHome
  delete o.ntIndex
  delete o.ntBase
  delete o.ntLive
  delete o.bxHome
  delete o.bxIndex
  delete o.hinge
  o.id = id()
  o.name += ' +'
  o.locked = false
  o.hidden = false
  o.x =
    Math.max(...p.parts.map((a) => Math.max(xyz(a, 0, 0)[0], xyz(a, a.w, 0)[0]))) +
    15 +
    (o.r === 180 ? o.w : 0)
  p.parts.push(o)
  i = p.parts.length - 1
  ui()
}
function roof() {
  if (!q || q.shape !== 'Domek' || tilted(q) || bearing(q) % 180 !== 0)
    return alert('Wybierz ścianę typu Szczyt skierowaną do przodu lub do tyłu.')
  if (!canAddParts(2)) return
  push()
  resetView()
  let a = q
  let x = raw(a, bearing(a) === 180 ? a.w : 0, 0)[0]
  let pieces = roofs(
    a.w,
    p.d,
    a.h * 0.25,
    a.z + a.h,
    p.t,
    p.over,
    x,
    raw(a, 0, 0)[1] - (bearing(a) === 180 ? p.d - p.t : p.t)
  )
  p.parts.push(...pieces)
  i = p.parts.length - 2
  ui()
}

// desktop
