function ntMake(rows, scale, t) {
  if (!rows.length || !(scale > 0 && t >= 2 && t <= 6))
    throw Error('Sprawdź skalę, grubość i listę elementów.')
  let parts = [],
    k = 1000 / scale
  for (let r of rows) {
    let w = k * r.length,
      h = r.h * k,
      count = Math.max(1, Math.round((r.th * k) / t)),
      u = r.dx / r.length,
      v = r.dy / r.length
    if (
      parts.length + count > 300 ||
      Math.min(w, h, ...r.top.map((z) => z * k)) < 3.2 ||
      Math.max(w, h) > 5000
    )
      throw Error(r.id + ' · zmień skalę lub liczbę części.')
    let top = r.top.length ? r.top : [r.h, r.h]
    for (let j = 0; j < count; j++) {
      let shift = (j - (count - 1) / 2) * t,
        x = k * (r.x + r.dx / 2) - v * shift,
        y = k * (r.y + r.dy / 2) + u * shift
      let shape = [[0, 0], [w, 0], ...top.map((z, m) => [(w * m) / (top.length - 1), k * z]).reverse()]
      let a = customPanel(r.id + ' · ' + (j + 1) + '/' + count, shape, x - w / 2, y + t / 2, r.z * k, 0)
      Object.assign(a, { rz: (Math.atan2(v, u) * 180) / Math.PI, glue: true, auto: false, ntId: r.id })
      parts.push(a)
    }
  }
  return parts
}
function ntSheet() {
  rebuild()
  let data = p.parts.map((o) => {
    let lines = geom(o),
      m = limits(lines),
      marks = marksOf(o)
    return { lines, marks, m, label: esc(o.name) + ' · ' + fmt(m.w) + ' × ' + fmt(m.h) + ' mm' }
  })
  let width = Math.max(220, ...data.map((a) => a.m.w + 20)),
    y = 12
  let body = data
    .map(({ lines, marks, m, label }) => {
      let coords = (l) => l.map(([x, v]) => [x - m.l, m.t - v])
      let g =
        '<g transform="translate(10 ' +
        (y + 14) +
        ')"><text font-size="5" y="-3">' +
        label +
        '</text><path fill="#dec398" stroke="#483621" stroke-width=".25" fill-rule="evenodd" d="' +
        path(lines.map(coords)) +
        '"/><path fill="none" stroke="#855636" stroke-width=".14" d="' +
        path(marks.map(coords)) +
        '"/></g>'
      y += m.h + 18
      return g
    })
    .join('')
  save(
    'Nietulisko-elewacje-techniczne.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      'mm" height="' +
      y +
      'mm" viewBox="0 0 ' +
      width +
      ' ' +
      y +
      '" font-family="sans-serif"><text x="10" y="10" font-size="4.2">Nietulisko Duże · Widok od przodu części · Do identyfikacji, nie do cięcia</text>' +
      body +
      '</svg>'
  )
}
function millPresets(){
  return '<div class="millPresets"><strong>Nietulisko Duże</strong>'+
    '<button onclick="newDividedMill()">Podział płyty <span>55 części</span></button>'+
    '<button onclick="newFrame()">Cała płyta środkowa <span>52 części</span></button>'+
    '<button onclick="nietNew()">Bez podstawy <span>30 części</span></button></div>'
}
function nietPanel() {
  return (
    (p.niet
      ? `<div id="ntInfo"><small>${
          isFlight()
            ? (millFlat()
                ? 'Płaski kanał · do 2 warstw · '
                : millDuo()
                ? 'Dwa filmy · '
                : 'Układ z filmu · ') +
              p.parts.filter((o) => o.ntKey).length +
              ' części bez płyty. Wymiary szacunkowe.'
            : p.parts.some((o) => o.ntKey)
            ? 'Mury bez podstawy · ' +
              p.parts.filter((o) => o.ntKey).length +
              ' części. Układ przestrzenny szacunkowy.'
            : 'Starsza wersja z podstawą.'
        }</small>
${
  isFlight()
    ? '<div class="row"><button onclick="nietView(-.04,.62)">Od drogi 0:45</button><button onclick="savePlan()">Plan SVG ↓</button></div>'
    : ''
}
${
  millDuo()
    ? '<div class="row"><button onclick="nietView(-Math.PI/2,.84)">Z boku 0:01</button><button onclick="nietChannel()">' +
      (millFlat() ? 'Kanał EF' : 'Przepusty E') +
      '</button></div>'
    : ''
}
<div class="row"><button onclick="nietView(0,0)">Przód</button><button onclick="nietView(Math.PI,0)">Tył</button><button onclick="nietView(0,Math.PI/2)">Rzut</button></div>
<div class="row"><button onclick="nietView(-Math.PI/2,0)">Lewo</button><button onclick="nietView(Math.PI/2,0)">Prawo</button></div>
<div class="row"><button onclick="nietView(-.785,.615)">Izometria A</button><button onclick="nietView(2.356,.615)">Izometria B</button></div>
<div class="row"><button onclick="ntSheet()">Ściany SVG ↓</button><button onclick="millGuide()">Montaż i źródła</button></div></div>`
      : '')
  )
}
function nietView(a, b) {
  camera(a, b)
  studio = true
  ui()
}
function nietChannel() {
  nietView(millFlat() ? -0.16 : Math.PI, millFlat() ? 1.16 : 0.33)
  zoom = 2.55
  pan = [0, 0]
  draw()
}
function nietLinks() {
  if (!p.niet) return
  if (p.parts.some((o) => o.ntKey)) return millLinks()
  let b = p.parts.find((o) => o.ntBase === 17 && o.r === 'Płasko' && (o.ntLive || !o.rz) && !tilted(o))
  if (!b) return
  if (b.ntLive) return dynamicMortises(b)
  for (let a of p.parts.filter(
    (o) => o.ntWall === 17 && o.points && !tilted(o) && Math.abs(o.z - b.z) < 0.001
  )) {
    let vs = a.points.map(([u, v]) => [(u * a.w) / 100, (v * a.h) / 100]),
      tabs = []
    vs.forEach(([x, z], j) => {
      let [u, h] = vs[(j + 1) % vs.length]
      if (Math.abs(z) < 1e-5 && Math.abs(h) < 1e-5 && u > x) tabs.push([x, u])
    })
    if (
      tabs.length &&
      tabs.every((pair) =>
        b.holes.some(
          (h) =>
            h.type === 'Prostokąt' &&
            pair.every((u) =>
              [0, p.t].every((s) => {
                let [x, y] = raw(a, u, 0, s)
                return (
                  Math.abs(b.x + h.x - x) <= h.size / 2 + 0.001 &&
                  Math.abs(b.y + h.y - y) <= h.height / 2 + 0.001
                )
              })
            )
        )
      )
    )
      links.push({ a, b, type: 'Czopy × ' + tabs.length, line: [raw(a, 0, p.t), raw(a, a.w, p.t)] })
  }
}
