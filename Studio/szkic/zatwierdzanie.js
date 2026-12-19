// Do historii trafia tylko poprawna, kompletna część.
function commitSketch({ items, original, noOuter, source, editing, fixed, d, G }) {
  if (!items.length) throw Error('Najpierw narysuj obrys.')
  let outer = items[0].pts,
    m = limits([outer])
  if (m.w < 3 || m.h < 3 || m.w > 5000 || m.h > 5000)
    throw Error('Wymiary obrysu muszą mieścić się w zakresie 3–5000 mm.')
  let changed = original !== JSON.stringify(outer)
  if (noOuter && changed) throw Error('Ten obrys jest generowany automatycznie.')
  if (changed) G.validate(outer)
  if (
    changed &&
    source?.bxHome &&
    !confirm(
      'Edycja obrysu może zmienić dopasowanie złączy Boxes.py. Ponowne generowanie przywróci pierwotny kształt. Kontynuować?'
    )
  )
    return
  if (!editing && p.parts.length >= projectLimits.parts) throw Error('Limit 300 części.')
  let o = source
    ? structuredClone(source)
    : customPanel(
        'Szkic ' + (p.parts.length + 1),
        outer,
        nextX(),
        0,
        0,
        $('dsPlane').selectedIndex ? 'Płasko' : 0
      )
  if (changed) {
    delete o.radius
    o.w = m.w
    o.h = m.h
    let isRect = outer.length === 4 && Math.abs(area(outer) - m.w * m.h) < 1e-6
    o.shape = isRect ? 'Prosta' : 'Własna'
    if (isRect) delete o.points
    else o.points = outer.map(([x, y]) => [(100 * (x - m.l)) / m.w, (100 * (y - m.b)) / m.h])
  }
  let dx = changed ? m.l : 0,
    dy = changed ? m.b : 0
  let holes = [],
    cut = []
  for (let [j, a] of items.entries()) {
    if (!j) continue
    let l = a.pts
    if (!a.original) G.validate(l)
    if (!inside(l[0], outer) || collide(l, outer))
      throw Error('Kontur ' + j + ' wychodzi poza część. Do wykonania wcięcia użyj „Odejmij”.')
    if (a.role === 'cut') {
      for (let b of [outer, ...cut]) {
        if (b !== outer && (inside(l[0], b) || inside(b[0], l) || collide(l, b)))
          throw Error('Otwory nakładają się przy konturze ' + j + '.')
        if (Math.min(distanceTo(l, b), distanceTo(b, l)) < 3 + kerf() - 1e-6)
          throw Error(
            'Kontur ' + j + ' zostawia mniej niż 3 mm drewna. Odsuń otwór lub zmień na grawer.'
          )
      }
      cut.push(l)
    }
    holes.push(a.original ? structuredClone(a.original) : G.hole(l, a.role === 'mark'))
  }
  holes.push(...structuredClone(fixed))
  for (let h of holes) {
    h.x -= dx
    h.y -= dy
  }
  if(holes.length>projectLimits.holes) throw Error('Limit 500 otworów i grawerów na część.')
  o.holes = holes
  parseProject(JSON.stringify({ ...p, parts: [o] }))
  push()
  if (editing) p.parts[i] = o
  else {
    p.parts.push(o)
    i = p.parts.length - 1
  }
  d.close()
  resetView()
  ui()
}
