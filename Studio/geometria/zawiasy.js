let hingePanel = false
function pivotSettings(side = 'left') {
  return { side, angle: 0, pin: 3.6, gap: 0.4, play: 0.45 }
}
function support(o) {
  return o.r === 'Płasko' && !tilted(o) && o.shape === 'Prosta'
}
function doorOK(o) {
  return (
    o &&
    o.r !== 'Płasko' &&
    !tilted(o) &&
    !o.hoop &&
    !o.ntWall &&
    !o.bxHome &&
    ((o.shape === 'Prosta' && !o.radius) || (o.shape === 'Własna' && !!o.points))
  )
}
function pivotEdge(o, side, pin) {
  if (o.shape !== 'Własna') return true
  let index = side === 'right' ? 1 : 0
  return (
    Math.abs(cornerHeight(o, index) - o.h) < 0.001 &&
    [0, o.h].every((y) =>
      customEdges(o, 1, y).some(([a, b]) =>
        index ? b >= o.w - 0.001 && a < o.w - pin - 0.1 : a < 0.001 && b > pin + 0.1
      )
    )
  )
}
function pinData(o) {
  let h = o.hinge,
    sign = h.side === 'left' ? 1 : -1,
    x = sign > 0 ? h.pin / 2 : o.w - h.pin / 2
  return { h, x, sign, d: Math.hypot(h.pin, p.t) + h.play, axis: raw(o, x, 0, p.t / 2) }
}
function swing(o, pt, deg = o.hinge.angle) {
  let {
      axis: [a, b],
      sign
    } = pinData(o),
    r = (-sign * deg * Math.PI) / 180,
    u = pt[0] - a,
    v = pt[1] - b
  return [a + u * Math.cos(r) - v * Math.sin(r), b + u * Math.sin(r) + v * Math.cos(r), pt[2]]
}
function showXYZ(o, u, v, s = 0) {
  let pt = xyz(o, u, v, s)
  return o.hinge && doorOK(o) && o.hinge.angle ? swing(o, pt) : pt
}
function doorOutline(o) {
  let { h, sign } = pinData(o),
    w = o.w,
    z = o.h
  let inset = h.gap + 0.1 * (p.unit || 1)
  if (o.shape === 'Własna') {
    let src = outline2.base(o)
    if (!pivotEdge(o, h.side, h.pin)) return src
    let near = (x) => (sign === 1 ? x : w - x)
    let result = []
    for (let j = 0; j < src.length; j++) {
      let [x, y] = src[j],
        [u, v] = src[(j + 1) % src.length]
      let top = y > z - 0.0001,
        base = top ? z - h.gap : h.gap,
        end = top ? z + p.t - inset : -p.t + inset
      if (!top && y > 0.0001) {
        result.push([x, h.gap + y * (1 - (2 * h.gap) / z)])
        continue
      }
      result.push([x, near(x) < 0.0001 ? end : base])
      if (
        Math.abs(y - v) < 0.0001 &&
        Math.min(near(x), near(u)) < 0.0001 &&
        Math.max(near(x), near(u)) > h.pin
      ) {
        let pair = [
          [near(h.pin), end],
          [near(h.pin), base]
        ]
        result.push(...(near(x) < near(u) ? pair : pair.reverse()))
      }
    }
    return result
  }
  let a = [
    [0, -p.t + inset],
    [h.pin, -p.t + inset],
    [h.pin, h.gap],
    [w, h.gap],
    [w, z - h.gap],
    [h.pin, z - h.gap],
    [h.pin, z + p.t - inset],
    [0, z + p.t - inset]
  ]
  return sign === 1 ? a : a.map(([x, y]) => [w - x, y]).reverse()
}
function solveDoors() {
  let t = p.t
  for (let o of p.parts.filter((a) => a.hinge)) {
    let f = features.get(o),
      { h, x, sign, d, axis } = pinData(o)
    f.fault = []
    if (!pivotEdge(o, h.side, h.pin)) {
      f.fault.push('Brak prostego boku oraz miejsca na oba trzpienie.')
      continue
    }
    if (
      !doorOK(o) ||
      o.h <= 2 * h.gap + 6 * (p.unit || 1) ||
      o.w < h.pin + 6 * (p.unit || 1) ||
      t <= 3 * h.gap + 0.4 * (p.unit || 1)
    ) {
      f.fault.push('Potrzebna zgodna pionowa ścianka i luz mniejszy niż połowa grubości.')
      continue
    }
    if (p.auto === false || o.auto === false) {
      f.fault.push('Włącz automatyczne złącza zawiasu.')
      continue
    }
    for (let top of [false, true]) {
      let level = top ? o.z + o.h : o.z - t,
        r = d / 2,
        matched = false
      let ref = top ? h.upper : h.lower
      for (let b of p.parts.filter(
        (b) => support(b) && b.auto !== false && Math.abs(b.z - level) < 0.0001 && (!ref || ref === b.id)
      )) {
        let [u, v] = local(b, ...axis)
        if (Math.min(u, v, b.w - u, b.h - v) < r + 3 * (p.unit || 1) + kerf()) continue
        features.get(b).slots.push(opening({ type: 'Koło', size: d, x: u, y: v }))
        let z = top ? o.h : 0
        links.push({
          a: o,
          b,
          type: top ? 'Oś górna' : 'Oś dolna',
          line: [raw(o, x, z, t / 2), raw(o, x, z + (top ? t : -t), t / 2)]
        })
        matched = true
        break
      }
      if (!matched)
        f.fault.push(
          (top ? 'Górna' : 'Dolna') + ' płyta nie podpiera osi. Sprawdź wysokość i margines gniazda.'
        )
    }
    // A fixed return wall stops the closed door. Leave a swept clearance on the pivot side.
    for (let b of p.parts) {
      if (
        b === o ||
        b.hinge ||
        !doorOK(b) ||
        b.shape !== 'Prosta' ||
        bearing(o) % 180 === bearing(b) % 180 ||
        Math.min(o.z + o.h, b.z + b.h) - Math.max(o.z, b.z) < 0.001
      )
        continue
      for (let side of [0, 1]) {
        let u = side ? b.w : 0,
          [pos, s] = local(o, ...raw(b, u, 0, t / 2)),
          inward = local(o, ...raw(b, u + (side ? -1 : 1), 0, t / 2))[1]
        if (inward >= s || s < -t || s > t + 0.001 || pos < 0 || pos > o.w) continue
        let near = Math.abs(pos - x) <= t / 2 + d / 2,
          trim = Math.max(0, s + (near ? d / 2 - t / 2 + 0.55 * (p.unit || 1) : 0))
        if (trim < 0.001) continue
        let fb = features.get(b)
        if (trim >= b.w * 0.2 || fb.sides[side].length || b.locked) {
          f.fault.push('Brak miejsca na obrót przy części ' + b.name)
          continue
        }
        fb.trim ??= [0, 0]
        fb.trim[side] = Math.max(trim, fb.trim[side])
      }
    }
  }
}
function footprint(o, deg) {
  let [a, b] = features.get(o).trim || [0, 0]
  return [
    [a, 0],
    [o.w - b, 0],
    [o.w - b, p.t],
    [a, p.t]
  ].map(([u, s]) => {
    let pt = raw(o, u, 0, s)
    return o.hinge ? swing(o, pt, deg) : pt
  })
}
function intersectsDoor(a, b) {
  for (let poly of [a, b])
    for (let k = 0; k < 2; k++) {
      let x = poly[k + 1][1] - poly[k][1],
        y = poly[k][0] - poly[k + 1][0],
        pr = (v) => x * v[0] + y * v[1],
        A = a.map(pr),
        B = b.map(pr)
      if (Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B)) <= 0.00001)
        return false
    }
  return true
}
function checkDoors(issue) {
  for (let o of p.parts.filter((a) => a.hinge)) {
    let f = features.get(o)
    if (!f.fault) {
      issue(o, 'Włącz automatyczne złącza dla zawiasu.')
      continue
    }
    for (let msg of f.fault) issue(o, msg)
    if (f.fault.length) continue
    let others = p.parts.filter(
      (a) =>
        a !== o &&
        !tilted(a) &&
        Math.min(a.z + (support(a) ? p.t : a.h), o.z + o.h - o.hinge.gap) >
          Math.max(o.z + o.hinge.gap, a.z) + 0.0001
    )
    for (let b of others) {
      let shape = support(b)
        ? [
            [0, 0],
            [b.w, 0],
            [b.w, b.h],
            [0, b.h]
          ].map(([u, v]) => raw(b, u, v))
        : footprint(b, b.hinge?.angle)
      for (let angle = 0; angle <= 100; angle++) {
        if (intersectsDoor(footprint(o, angle), shape)) {
          let msg = 'Przeszkoda przy ' + angle + '° · ' + b.name
          f.fault.push(msg)
          issue(o, msg, b.shape === 'Prosta' && !b.hinge)
          break
        }
      }
    }
  }
}
function openHinge() {
  if (!q) return
  patternOpen = false
  hingePanel = true
  sketch = null
  mode = 0
  spread = 0
  solo = false
  slice = 100
  right.scrollTop = 0
  ui()
}
function installDoor(side, add = false) {
  if (!doorOK(q) || q.locked) return
  if (!pivotEdge(q, side, q.hinge?.pin || 3.6))
    return alert('Po stronie osi potrzebny jest pełny prosty bok oraz płaskie końce przy trzpieniach.')
  let lower = p.parts.find((o) => o.id === $('mountLo')?.value),
    upper = p.parts.find((o) => o.id === $('mountHi')?.value)
  if (add) {
    let points = [
      [0, 0],
      [0, p.t],
      [q.w, 0],
      [q.w, p.t]
    ].map(([u, s]) => raw(q, u, 0, s))
    let box = limits([points]),
      pad = Math.max(9, p.t + 6)
    let plate = (name, z) =>
      part(name, box.w + 2 * pad, box.h + 2 * pad, box.l - pad, box.b - pad, z, 'Płasko')
    if (!lower) lower = plate('Podpora dolna', q.z - p.t)
    if (!upper) upper = plate('Podpora górna', q.z + q.h)
  }
  if (!lower || !upper || lower === upper || upper.z - lower.z - p.t < 10)
    return alert('Wybierz dwie różne płyty poziome. Górna musi leżeć nad dolną.')
  if (!canAddParts([lower,upper].filter(a=>!p.parts.includes(a)).length)) return
  push()
  for (let a of [lower, upper]) {
    if (!p.parts.includes(a)) p.parts.push(a)
    a.auto = true
  }
  q.z = lower.z + p.t
  adjustHoles(q, q.w, upper.z - q.z)
  q.h = upper.z - q.z
  q.auto = true
  p.auto = true
  q.cross = ''
  q.hinge = { ...(q.hinge || pivotSettings()), side, lower: lower.id, upper: upper.id }
  view = null
  ui()
}
function changeDoor(k, v) {
  if (!q.hinge || q.locked || !Number.isFinite(v)) return
  push()
  q.hinge[k] =
    k === 'pin'
      ? Math.max(3.3, Math.min(12, v))
      : k === 'gap'
      ? Math.min(p.t * 0.25, Math.max(0.15, v))
      : Math.max(0.2, Math.min(1.5, v))
  ui()
}
function swingTo(v) {
  if (!q?.hinge) return
  q.hinge.angle = Math.min(100, Math.max(0, Math.round(v)))
  if ($('angleOut')) $('angleOut').textContent = fmt(q.hinge.angle) + '°'
  draw()
}
function doorControls() {
  if (!q?.hinge) return ''
  return (
    '<div class="hingePlay"><div class="row"><b>Drzwiczki</b><strong id="angleOut">' +
    fmt(q.hinge.angle) +
    '°</strong></div><input aria-label="Otwarcie drzwi" type=range min=0 max=100 value="' +
    q.hinge.angle +
    '" oninput="swingTo(+this.value)">' +
    row(
      btn('Zamknij', 'swingTo(0);ui()'),
      btn('Uchyl', 'swingTo(35);ui()'),
      btn('Otwórz', 'swingTo(90);ui()')
    ) +
    '</div>'
  )
}
function hingeForm() {
  let title = '<div class="patTitle">' + esc(q.name) + '</div>'
  if (!doorOK(q) || q.locked)
    return (
      title +
      '<p>Wybierz pionowy prostokąt lub własny obrys z prostym bokiem. Oś biegnie od podstawy do górnej płyty.</p>' +
      (q.hinge && !q.locked ? btn('Usuń zawias', 'push();delete q.hinge;ui()') : '')
    )
  let h = q.hinge,
    plates = p.parts.filter(support)
  function pick(top) {
    let id = top ? 'mountHi' : 'mountLo',
      selected =
        (top ? h?.upper : h?.lower) ||
        plates.find((b) => Math.abs(b.z - (top ? q.z + q.h : q.z - p.t)) < 0.001)?.id
    return (
      '<label>' +
      (top ? 'Górna płyta' : 'Dolna płyta') +
      '<select id="' +
      id +
      '"><option value="">Brak</option>' +
      plates
        .map(
          (b) =>
            '<option value="' +
            esc(b.id) +
            '" ' +
            (b.id === selected ? 'selected' : '') +
            '>' +
            esc(b.name) +
            ' · ' +
            fmt(b.z) +
            '</option>'
        )
        .join('') +
      '</select></label>'
    )
  }
  function field(k, name) {
    return (
      '<label>' +
      name +
      '<input type="number" step=".05" value="' +
      fmt(h[k]) +
      '" onchange="changeDoor(\'' +
      k +
      '\',this.valueAsNumber)"></label>'
    )
  }
  return (
    title +
    doorControls() +
    '<h3>Osadzenie osi</h3>' +
    pick(false) +
    pick(true) +
    '<small>Wybierz płyty i kliknij stronę zawiasu. Wysokość skrzydła dopasuje się do płyt.</small>' +
    row(
      btn('Lewa', "installDoor('left')", h?.side === 'left'),
      btn('Prawa', "installDoor('right')", h?.side === 'right')
    ) +
    row(btn('Dodaj brakujące podpory', "installDoor(q.hinge?.side||'left',true)")) +
    (h
      ? '<h3>Wymiary · mm</h3>' +
        field('pin', 'Szer. czopa') +
        field('gap', 'Luz góra / dół') +
        field('play', 'Luz średnicy') +
        row(btn('Próbka zawiasu SVG', 'hingeCoupon()')) +
        '<p>Otwory Ø ' +
        fmt(pinData(q).d) +
        ' mm · 2 szt.</p><div id="doorInfo"></div><h3>Montaż</h3><small>Wsuń dolny czop w podstawę. Załóż górną płytę na drugi czop i zamocuj ją na stałych bokach. Nie klej osi ani skrzydła. Otwieraj za ażur.</small>' +
        row(btn('Usuń zawias', 'push();delete q.hinge;ui()'))
      : '')
  )
}
function hingeCoupon() {
  if (!q?.hinge) return
  let h = q.hinge,
    { d } = pinData(q),
    r = Math.ceil(d / 2 + 5),
    height = Math.max(40, 5 * p.t)
  let sample = { hinge: { ...h, side: 'left' }, w: 32, h: height }
  let x = 40 + r,
    y = 4 + r,
    plate = (dy) => [rect(40, dy - r, 2 * r + 13, 2 * r), opening({ type: 'Koło', size: d, x, y: dy })]
  save(
    'Proba-zawiasu-' + p.t + 'mm.svg',
    svg(57 + 2 * r, Math.max(8 + height + 2 * p.t, 12 + 4 * r), [
      [doorOutline(sample).map(([u, v]) => [4 + u, 4 + p.t + v])],
      plate(y),
      plate(y + 2 * r + 4)
    ])
  )
}
