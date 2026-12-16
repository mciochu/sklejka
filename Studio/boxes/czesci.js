function bxAllowed(m) {
  return (
    m.parts.length > 0 &&
    m.parts.length <= 300 &&
    m.parts.every(
      (r) => r[2].length <= 6000 && r[3].length <= 500 && r[3].every((h) => h.length <= 3000)
    )
  )
}
function bxParts(row, model) {
  let arr = model.parts.map(([x, y, line, holes, cuts], j) => {
    let o = customPanel('Panel ' + (j + 1), line, x, y, 0, 'Płasko')
    o.bxIndex = j
    o.auto = false
    if (cuts) o.bxCuts = cuts.map((l) => l.map(([u, v]) => [u / o.w, v / o.h]))
    o.holes = holes.map((l) => {
      let m = limits([l])
      return {
        type: 'Własny',
        size: m.w,
        height: m.h,
        x: m.l + m.w / 2,
        y: m.b + m.h / 2,
        points: l.map(([u, v]) => [(u - m.l) / m.w - 0.5, (v - m.b) / m.h - 0.5]),
        bxHole: true
      }
    })
    return o
  })
  if (row.name === 'OpenBox' && arr.length === 4) {
    let [back, side, base, other] = arr.slice().sort((a, b) => a.y - b.y || a.x - b.x)
    let t = model.t,
      W = base.w,
      D = base.h
    if (Math.abs(back.w - W) < 0.01 && Math.abs(side.w - D) < 0.01) {
      Object.assign(back, { name: 'Tył', x: W, y: D - t, r: 180 })
      Object.assign(side, { name: 'Lewa', x: t, y: D, r: 270 })
      Object.assign(other, { name: 'Prawa', x: W, y: D, r: 270 })
      Object.assign(base, { name: 'Podstawa', x: 0, y: 0 })
      arr = [back, side, other, base]
    }
  }
  if (row.name === 'BasedBox' && arr.length === 6) {
    let [left, right, base, lid, front, back] = arr.slice().sort((a, b) => a.y - b.y)
    let t = model.t,
      W = lid.w,
      D = lid.h,
      H = front.h
    if (Math.abs(front.w - W) < 0.01 && Math.abs(left.w - D) < 0.01) {
      Object.assign(front, { name: 'Przód', x: 0, y: t, r: 0 })
      Object.assign(back, { name: 'Tył', x: W, y: D - t, r: 180 })
      Object.assign(left, { name: 'Lewa', x: t, y: D, r: 270 })
      Object.assign(right, { name: 'Prawa', x: W - t, y: 0, r: 90 })
      Object.assign(base, { name: 'Podstawa', x: (W - base.w) / 2, y: (D - base.h) / 2 })
      Object.assign(lid, { name: 'Pokrywa', x: 0, y: 0, z: H - t })
      arr = [front, right, back, left, base, lid]
    }
  }
  if (['ClosedBox', 'ABox', 'UniversalBox'].includes(row.name) && [5, 6].includes(arr.length)) {
    let layers = arr.slice().sort((a, b) => a.y - b.y || a.x - b.x)
    let [front, right, back, left, base, lid] = layers,
      t = model.t,
      W = base.w,
      D = base.h,
      H = front.h
    if (Math.abs(front.w - W) < 0.01 && Math.abs(right.w - D) < 0.01 && Math.abs(left.h - H) < 0.01) {
      let set = (o, name, x, y, z, r) => Object.assign(o, { name, x, y, z, r })
      set(front, 'Przód', 0, t, 0, 0)
      set(back, 'Tył', W, D - t, 0, 180)
      set(right, 'Prawa', W - t, 0, 0, 90)
      set(left, 'Lewa', t, D, 0, 270)
      set(base, 'Podstawa', 0, 0, 0, 'Płasko')
      if (lid) set(lid, 'Pokrywa', 0, 0, H - t, 'Płasko')
      arr = [front, right, back, left, base, ...(lid ? [lid] : [])]
    }
  }
  arr.forEach((o, j) => {
    o.bxIndex = j
    o.bxHome = [o.x, o.y, o.z, o.r]
  })
  return arr
}
function bxApplyModel() {
  if (!bxModel || !bxAllowed(bxModel)) return
  if (
    bxEditing &&
    !confirm(
      'Przeliczenie odtworzy wygenerowane obrysy i otwory. Przy tej samej liczbie paneli zachowam przesunięcia według kolejności części. Kontynuować?'
    )
  )
    return
  if (
    bxModel.issues.length &&
    !confirm(
      'Wczytujesz uproszczony model. Sprawdź różnice z SVG generatora przed cięciem. Uwagi · ' +
        bxModel.issues.join(', ') +
        '. Kontynuować?'
    )
  )
    return
  let parts = bxParts(bxRow, bxModel)
  let before = p
  if (bxEditing) {
    let old = p.parts.filter((a) => a.bxHome)
    if (
      old.length !== parts.length ||
      old.some((o) => o.bxIndex >= parts.length || o.bxHome[3] !== parts[o.bxIndex].bxHome[3])
    ) {
      if (
        !confirm('Zmieniła się liczba części. Utworzyć nowy układ? Cofnij przywróci poprzedni projekt.')
      )
        return
    } else {
      for (let o of old) {
        let a = parts[o.bxIndex]
        for (let [j, k] of ['x', 'y', 'z'].entries()) a[k] += o[k] - o.bxHome[j]
        for (let k of ['id', 'name', 'r', 'rx', 'ry', 'rz', 'hidden', 'locked', 'pattern'])
          if (o[k] !== undefined) a[k] = structuredClone(o[k])
        a.holes.push(...o.holes.filter((h) => !h.bxHole))
      }
      parts.push(...p.parts.filter((o) => !o.bxHome))
    }
  }
  let next = {
    ...before,
    kind: 'free',
    niet: undefined,
    survey16: undefined,
    parts,
    t: bxModel.t,
    bx: { name: bxRow.name, values: { ...bxValues }, issues: bxModel.issues },
    locks: [],
    auto: true,
    unit: undefined,
    w: 120,
    h: 100,
    d: 100,
    over: 6
  }
  try {
    parseProject(JSON.stringify(next))
  } catch (e) {
    return alert('Zbyt złożone części dla edytora. Możesz pobrać SVG generatora.')
  }
  push()
  resetView()
  patternOpen = hingePanel = exactScale = false
  i = 0
  p = next
  pitch = parts.every((o) => o.r === 'Płasko') ? 1.26 : 0.45
  yaw = pitch > 1 ? 0 : -0.62
  try {
    ui()
    bxClose()
  } catch (e) {
    hist.pop()
    restore(before)
    alert('Nie udało się otworzyć modelu. ' + e.message)
  }
}

function bxLines(o) {
  return (o.bxCuts || []).map((l) => l.map(([u, v]) => [u * o.w, v * o.h]))
}
function bxInk(o, map) {
  if (!o.bxCuts?.length) return
  ctx.save()
  ctx.strokeStyle = '#743e28'
  ctx.lineWidth = 1.25
  ctx.beginPath()
  for (let l of bxLines(o))
    l.forEach((v, j) => {
      let [x, y] = map(v)
      if (j) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
  ctx.stroke()
  ctx.restore()
}
