// Nietulisko Duże. Lokalny układ makiety (nie geodezyjny):
// X – kierunek hal, Y – kierunek układu wodnego, Z – wysokość.
// Profile A i B: Nietulisko_elewacje_szkic.svg (galeria powiatu 12.10.2026,
// zdjęcia 1, 8, 15, 16). Odwracamy oś pionową szkicu do współrzędnych modelu.
// NID, założenie przestrzenno-poprzemysłowe, oraz M. Marchewka, 2021,
// s.121,125: oś kanału, dwa skrzydła, rozdział wody. Nie dodajemy wylotu
// przy moście ani nie odtwarzamy zaginionych żeliwnych kolumn.
// Odstępy, wzajemne ustawienie szczytów, liczba filarów i niskie ściany
// to interpretacja makietowa. Pionowe ściągi u dołu to części techniczne.
const millSize = { x: 480, y: 180, z: 109 }
function millMin(t) {
  return isFlight() ? flightMinimum(t) : Math.max(288, Math.ceil(((t / 2 + 3.3) * 480) / 8.5))
}
function millProfiles() {
  const arc = Array.from({ length: 35 }, (_, j) => {
    let a = ((j + 1) * Math.PI) / 36
    return [110 - 22 * Math.cos(a), 25 - 22 * Math.sin(a)]
  })
  let A = [
    [0, 49],
    [12, 48],
    [12, 45],
    [26, 44],
    [31, 41],
    [45, 40],
    [56, 34],
    [68, 33],
    [78, 27],
    [88, 25],
    ...arc,
    [132, 25],
    [136, 29],
    [141, 35],
    [146, 40],
    [151, 44],
    [155, 50],
    [164, 55],
    [171, 62],
    [180, 67],
    [188, 73],
    [200, 76]
  ]
  let B = [
    [0, 64],
    [2, 57],
    [8, 54],
    [14, 53],
    [20, 48],
    [26, 45],
    [34, 43],
    [40, 36],
    [48, 31],
    [53, 26],
    ...outline2.curve([60, 28], [75, 25], [76, 12]),
    [74, 6],
    [79, 1],
    [85, 3],
    [91, 8],
    [97, 17],
    [102, 26],
    [108, 34],
    [116, 40],
    [125, 46],
    [136, 50],
    [145, 54],
    [153, 56],
    [157, 59]
  ]
  return [
    {
      crest: A.map(([x, y]) => [x, 112 - y]),
      arches: [68, 113, 158].map((x) => [x, 34, 16]),
      eye: [110, 87, 16]
    },
    { crest: B.map(([x, y]) => [x, 102 - y]), arches: [55, 107].map((x) => [x, 37, 19]), broken: true }
  ]
}
function millBuild(w, t) {
  const k = w / 480,
    d = 180 * k,
    parts = [],
    A = 180.5 * k,
    B = 320 * k
  function wall(code, name, points, x, y, r, details = {}) {
    let o = customPanel(
      code + ' · ' + name,
      points.map(([u, v]) => [u * k, v * k]),
      x,
      y,
      0,
      r
    )
    Object.assign(o, {
      ntWall: 21,
      ntKey: code,
      ntProfile: structuredClone(o.points),
      ntHome: [x, y, 0, o.w, o.h],
      ntIndex: parts.length,
      auto: false,
      glue: true,
      ntDecor: details
    })
    parts.push(o)
    return o
  }
  // Gniazda wyłącznie w wewnętrznych warstwach szczytów. Zewnętrzne lica zasłaniają czopy.
  for (let [j, profile] of millProfiles().entries()) {
    let { crest, arches, eye, broken } = profile,
      group = id(),
      code = j ? 'B' : 'A'
    for (let layer = 0; layer < 2; layer++) {
      let face = layer === 0
      let o = wall(
        code + (layer + 1),
        (j ? 'Dwie arkady · ubytek' : 'Trzy arkady · okulus') + (face ? ' · lico' : ' · rewers'),
        millOutline(crest, arches),
        (j ? 172 : 137) * k,
        j ? d - layer * t : (1 + layer) * t,
        0,
        { arches, eye, broken, face: true }
      )
      o.ntGroup = group
      if (eye)
        o.holes.push({ type: 'Koło', x: k * eye[0], y: k * eye[1], size: 2 * k * eye[2], ntEye: true })
    }
  }
  // Niezależnie od skali materiału ścianki oporowe dochodzą do wewnętrznych lic.
  function profileWall(code, name, X, Y, r, length, pts, details = {}) {
    return wall(
      code,
      name,
      millOutline(pts.map(([u, h]) => [((length / k) * u) / 100, h])),
      X,
      Y,
      r,
      details
    )
  }
  const west = profileWall('C', 'Komora · lewy mur', A - t / 2, 2 * t, 90, d - 4 * t, [
    [0, 49],
    [4, 48],
    [6, 44],
    [10, 44],
    [11, 39],
    [25, 38],
    [26, 32],
    [32, 30],
    [37, 30],
    [39, 24],
    [53, 24],
    [58, 27],
    [63, 28],
    [64, 34],
    [72, 34],
    [76, 38],
    [87, 38],
    [89, 42],
    [95, 42],
    [97, 46],
    [100, 46]
  ])
  const east = profileWall('D', 'Komora · prawy mur', B - t / 2, 2 * t, 90, d - 4 * t, [
    [0, 39],
    [7, 38],
    [10, 34],
    [23, 34],
    [24, 29],
    [31, 28],
    [35, 25],
    [40, 25],
    [49, 23],
    [55, 24],
    [60, 27],
    [67, 27],
    [69, 32],
    [82, 32],
    [85, 36],
    [93, 36],
    [95, 39],
    [100, 39]
  ])
  // Czopy wychodzą na zewnątrz bocznej krawędzi, nigdy w dół.
  const pair = [
      [7, 15],
      [23, 31]
    ],
    single = [[6, 14]]
  function tenon(o, side, hosts, bands) {
    o.ntEnds ??= []
    o.ntEnds.push({ side, hosts, bands })
  }
  for (let o of [west, east]) {
    tenon(o, 0, ['A2'], pair)
    tenon(o, 1, ['B2'], pair)
  }
  const levels = [44, 92, 143]
  const wingProfiles = [
    [
      [
        [0, 35],
        [6, 35],
        [10, 29],
        [13, 28],
        [15, 21],
        [21, 20],
        [23, 14],
        [26, 14],
        [29, 10],
        [39, 9],
        [42, 8],
        [59, 8],
        [62, 11],
        [69, 11],
        [70, 16],
        [74, 17],
        [76, 21],
        [82, 23],
        [84, 29],
        [88, 29],
        [91, 34],
        [100, 34]
      ],
      [
        [0, 29],
        [10, 29],
        [12, 21],
        [16, 21],
        [17, 15],
        [20, 12],
        [30, 11],
        [32, 8],
        [66, 8],
        [68, 12],
        [72, 12],
        [75, 14],
        [83, 15],
        [85, 22],
        [92, 22],
        [93, 28],
        [100, 28]
      ]
    ],
    [
      [
        [0, 28],
        [8, 28],
        [9, 26],
        [14, 24],
        [16, 19],
        [23, 19],
        [25, 13],
        [37, 12],
        [40, 8],
        [68, 8],
        [72, 11],
        [76, 12],
        [77, 15],
        [80, 15],
        [82, 20],
        [85, 20],
        [89, 26],
        [100, 26]
      ],
      [
        [0, 34],
        [6, 34],
        [9, 30],
        [12, 30],
        [15, 24],
        [26, 23],
        [30, 19],
        [38, 17],
        [40, 12],
        [49, 11],
        [52, 8],
        [72, 8],
        [76, 11],
        [81, 12],
        [85, 18],
        [88, 23],
        [90, 28],
        [95, 31],
        [100, 31]
      ]
    ]
  ]
  for (let j = 0; j < 2; j++) {
    let prefix = j ? 'P' : 'L',
      zone = j ? 'Prawa hala' : 'Lewa hala',
      X = j ? B + t / 2 : 0,
      L = j ? w - X : A - t / 2
    let endX = j ? w - 14 * k : 14 * k
    for (let n = 0; n < 2; n++) {
      let o = profileWall(
        prefix + (n + 1),
        zone + (n ? ' · mur tylny' : ' · niski mur'),
        X,
        levels[n * 2] * k + t / 2,
        0,
        L,
        wingProfiles[j][n]
      )
      tenon(o, 1 - j, [j ? 'D' : 'C'], single)
    }
    let end = profileWall(
      prefix + '3',
      zone + ' · powrót muru',
      endX - t / 2,
      44 * k + t / 2,
      90,
      99 * k - t,
      j
        ? [
            [0, 24],
            [11, 24],
            [14, 17],
            [21, 17],
            [24, 13],
            [32, 12],
            [37, 18],
            [40, 21],
            [56, 21],
            [58, 18],
            [63, 18],
            [70, 23],
            [76, 23],
            [80, 28],
            [96, 28],
            [100, 27]
          ]
        : [
            [0, 32],
            [9, 32],
            [11, 28],
            [16, 28],
            [23, 23],
            [33, 22],
            [36, 21],
            [45, 21],
            [55, 22],
            [61, 22],
            [68, 22],
            [72, 16],
            [82, 15],
            [84, 19],
            [93, 22],
            [100, 22]
          ]
    )
    tenon(end, 0, [prefix + '1'], single)
    tenon(end, 1, [prefix + '2'], single)
    // Filary: cienkie ściągi w płaszczyźnie pionowej utrzymują rozstaw.
    // Wysokości i liczba filarów są poglądowe, nie wynikają z liczby dawnych kolumn.
    const start = j ? X : endX + t / 2,
      len = j ? endX - t / 2 - X : A - endX - t
    const gapH = 5 / k,
      span = len / k,
      piers = [],
      crest = [
        [0, 20],
        [9, 20],
        [9, gapH]
      ]
    for (let [z, h] of (j ? [42, 33, 26] : [26, 39, 47]).entries()) {
      let cx = (span * (z + 1)) / 4,
        l = cx - 7,
        r = cx + 7
      crest.push(
        [l, gapH],
        [l, h - 3],
        [l + 2, h - 3],
        [l + 2, h],
        [r - 3, h],
        [r - 3, h - 2],
        [r, h - 2],
        [r, gapH]
      )
      piers.push([l, r, h])
    }
    crest.push([span - 9, gapH], [span - 9, 20], [span, 20])
    let rail = wall(
      prefix + '4',
      zone + ' · filary i ściąg 5 mm',
      millOutline(crest),
      start,
      92 * k + t / 2,
      0,
      { piers, rail: true }
    )
    tenon(rail, j, [prefix + '3'], single)
    tenon(rail, 1 - j, [j ? 'D' : 'C'], single)
    let group = id()
    rail.ntGroup = group
    for (let [m, [l, r, h]] of piers.entries()) {
      for (let face of [-1, 1]) {
        let o = wall(
          prefix + (5 + 2 * m + (face > 0 ? 1 : 0)),
          zone + ' · filar ' + (m + 1) + (face < 0 ? ' przód' : ' tył'),
          millOutline([
            [0, h - 3],
            [2, h - 3],
            [2, h],
            [11, h],
            [11, h - 2],
            [14, h - 2]
          ]),
          start + l * k,
          92 * k + t / 2 + face * t,
          0,
          { pier: true }
        )
        o.ntGroup = group
        o.ntLaminate = rail.ntKey
      }
    }
  }
  return parts
}
