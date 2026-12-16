// Rzut techniczny z aktualnych części. Położenie kodów dostosowane do układu z filmu.
function flightPlan() {
  const k = (p.niet / 680) * (p.unit || 1),
    s = (v) => Number((v / k).toFixed(3))
  const coords = (o, u, d) => {
    let [x, y] = o.r === 'Płasko' ? xyz(o, u, d, 0) : xyz(o, u, 0, d)
    return [s(x - 344 * k), s(324 * k - y)]
  }
  const pieces = p.parts.filter((o) => o.ntKey && o.ntWall === 22)
  const xy = pieces.flatMap((o) =>
    (o.r === 'Płasko'
      ? outline2.base(o)
      : [
          [0, 0],
          [0, p.t],
          [o.w, 0],
          [o.w, p.t]
        ]
    ).map(([u, d]) => coords(o, u, d))
  )
  const minX = Math.min(-374, ...xy.map((a) => a[0] - 26)),
    maxX = Math.max(366, ...xy.map((a) => a[0] + 26))
  const minY = Math.min(-66, ...xy.map((a) => a[1] - 26)),
    maxY = Math.max(393, ...xy.map((a) => a[1] + 26))
  let walls = '',
    labels = ''
  const positions = {
    A1: [0, -13],
    R1: [0, -13],
    B1: [0, 18],
    C: [0, 16],
    D: [-10, 17],
    W: [-15, -22],
    V: [15, -22],
    E: [-29, -13],
    F: [15, -31],
    L1: [-36, 16],
    P1: [36, 16],
    L2: [-38, -15],
    P2: [39, -15],
    L3: [-18, 0],
    P3: [18, 0],
    L4: [-19, 0],
    L5: [-16, 0],
    P4: [16, 4],
    S: [-4, -14]
  }
  if (millDuo())
    Object.assign(positions, {
      L5: [-18, 0],
      P4: [18, 0],
      S: [0, 14],
      F: [20, -21],
      C: [0, 15],
      W: [-15, 62],
      V: [15, 62]
    })
  for (let o of pieces) {
    let d = o.ntDecor,
      n = o.ntKey
    let poly = (l, r, c) =>
      '<polygon fill="' +
      c +
      '" points="' +
      [
        [l, 0],
        [r, 0],
        [r, p.t],
        [l, p.t]
      ]
        .map(([u, v]) => coords(o, u, v).join(','))
        .join(' ') +
      '"><title>' +
      esc(o.name) +
      '</title></polygon>'
    let color = features.get(o)?.millError
      ? '#ff5151'
      : /^[ABR]/.test(n)
      ? '#fcba76'
      : /^[FE]/.test(n)
      ? '#6bd9e8'
      : '#f1e2c7'
    if (n === 'EF' && o.r === 'Płasko') {
      let pts = outline2
        .base(o)
        .map(([u, v]) => coords(o, u, v).join(','))
        .join(' ')
      walls +=
        '<polygon fill="' +
        color +
        '" points="' +
        pts +
        '"><title>Kanał EF · jedna płaska część</title></polygon>'
      for (let [letter, u, v] of [
        ['E', o.w / 2 - 29 * k, 46 * k],
        ['F', o.w / 2 + 17 * k, 104 * k]
      ]) {
        let [x, y] = coords(o, u, v)
        labels +=
          '<text x="' +
          x +
          '" y="' +
          y +
          '" text-anchor="middle" fill="' +
          color +
          '" font-weight="700" font-size="10">' +
          letter +
          '</text>'
      }
      continue
    }
    let web = d.rail || ['L3', 'P3', 'L4', 'L5'].includes(n) || (millFlat() && n === 'P4')
    walls += poly(0, o.w, web ? '#51af94' : color)
    if (web) {
      let pts = outline2.base(o)
      for (let j = 0; j < pts.length; j++) {
        let [a, z] = pts[j],
          [b, h] = pts[(j + 1) % pts.length]
        if (Math.min(z, h) > 4.01 * (p.unit || 1) && Math.abs(b - a) > 0.001) walls += poly(a, b, color)
      }
    }
    if (!Object.hasOwn(positions, n)) continue
    let [x, y] = coords(o, o.w / 2, p.t / 2),
      [a, b] = positions[n],
      key = n.replace(/^([ABR])1$/, '$1')
    labels +=
      '<text x="' +
      (x + a) +
      '" y="' +
      (y + b + 3.4) +
      '" text-anchor="middle" fill="' +
      color +
      '" font-weight="700" font-size="10" stroke="#131e29" stroke-width="2" paint-order="stroke">' +
      key +
      '</text>'
  }
  const size = bounds3().map(fmt).join(' × ')
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rzut makiety od strony drogi" viewBox="${minX} ${minY} ${
    maxX - minX
  } ${maxY - minY}" width="${(maxX - minX) * 2}" height="${
    (maxY - minY) * 2
  }" font-family="Segoe UI, Arial, sans-serif">
 <rect x="${minX}" y="${minY}" width="${maxX - minX}" height="${maxY - minY}" fill="#131e29"/>
 <text x="-347" y="-42" fill="#f3f5f8" font-size="15" font-weight="bold">Nietulisko Duże  /  Rzut makiety</text>
 <text x="332" y="-42" fill="#e1e9ef" font-size="11" text-anchor="end">${size} mm  ·  ${
    pieces.length
  } części</text>
 <path d="M-347 -32H332 M-347 355H332" stroke="#405061" stroke-width=".8"/>
 <g fill="#a5b7c8" font-size="8" letter-spacing="1.5" text-anchor="middle"><text y="-15">DRZEWA</text><text x="0" y="342">DROGA</text></g>
 <path d="M0 0V75" stroke="#4e8498" stroke-dasharray="3,4"/>
 ${
   millDuo()
     ? `<g stroke="#6891a7" stroke-width="1.35" stroke-dasharray="3,2" fill="#192d3e">
 <path d="M-75 216H-85V205H-154V192H-85V129H-154V116H-85V102H-75Z M-89 173h-10v-12h10Z"/>
 <path d="M71 307H82V297H162V286H82V205H166V197H82V135H71Z M77 143H56V136H71V110H77Z"/>
 <path d="M-226 190h-45v-13h45Z"/></g>`
     : '<g stroke="#6891a7" stroke-width="1.8" stroke-dasharray="4,3" fill="none" opacity=".8"><path d="M-81 225V93H-150M-81 196H-150M81 297V94H149M81 196H150M81 286H146"/></g>'
 }
 ${walls}${labels}
 <g font-size="9.5"><text x="-347" y="375" fill="#fcba76">A, R, B  ·  szczyty</text>
 <text x="-218" y="375" fill="#91ebd0">Zielone odcinki  ·  ściągi</text>
 <text x="-55" y="375" fill="#6bd9e8">${millFlat() ? 'EF · płaski kanał' : 'E, F  ·  kanał'}</text>
 <text x="51" y="375" fill="#acc6d9">Kreski  ·  przybliżony ślad zagłębień</text>
 <text x="332" y="375" text-anchor="end" fill="#f3f5f8">Poza cięciem</text></g></svg>`
}
function savePlan() {
  rebuild()
  save('Nietulisko-plan.svg', flightPlan())
}
