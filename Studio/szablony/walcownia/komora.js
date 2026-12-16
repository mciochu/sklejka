function millChamber({ wall, roundTop, pin, skin, duo, T, k, t, parts }) {
  // Komora. Przęsła przy ziemi są częścią obwodu, podmurowane mają własny otwór.
  const two = [
    [6, 12],
    [19, 25]
  ]
  let y0 = 2 * T,
    end = 324 - 2 * T
  // Kamienne wypełnienia W. Po stronie drzew podmurowano dwa prześwity
  // niemal do nasady łuku (02:20,5). Od drogi wypełniono środkowy (01:59,9).
  let west = wall(
    'W',
    'Mur podłużny · sześć przęseł',
    [
      [y0, 39],
      [16, 39],
      [20, 38],
      [38, 39],
      [57, 38],
      [68, 39],
      [93, 38],
      [109, 39],
      [110, 31],
      [111, 20],
      [122, 20],
      [125, 17.6],
      [156, 17.6],
      [160, 14],
      [177, 14],
      [182, 17],
      [194, 16],
      [198, 19],
      [203, 28],
      [212, 36],
      [218, 37],
      [260, 37],
      [281, 38],
      [305, 37],
      [end, 38]
    ].map(([u, z]) => [u - y0, z]),
    -56 - T / 2,
    y0,
    90,
    duo
      ? [
          [26 - y0, 18.5, 9],
          [83 - y0, 18.5, 9],
          [268 - y0, 19, 9.8]
        ]
      : [
          [24 - y0, 18, 7.8],
          [83 - y0, 18, 8.7],
          [268 - y0, 18, 8.7]
        ],
    { reverse: true }
  )
  for (let u of [239, 297]) roundTop(west, u - y0, duo ? 19 : 18, duo ? 9.5 : 8.3, duo ? 18 : 17)
  // Środkowe pole od drogi jest wypełnione do samego łuku.
  west.ntDecor.arches.push(duo ? [53 - y0, 18.5, 9] : [49 - y0, 18, 8])
  pin(west, 0, 'B2', two)
  pin(west, 1, 'A2', two)
  const bank = [
    [0, 21],
    [8, 21],
    [10, 19],
    [24, 19],
    [25, 8],
    [33, 8],
    [35, 26],
    [40, 34],
    [45, 37],
    [77, 38],
    [106, 39],
    [109, 39],
    [110, 27],
    [113, 18],
    [124, 18],
    [133, 17.6],
    [151, 17.6],
    [154, 12],
    [162, 10],
    [180, 10],
    [187, 8],
    [196, 8],
    [196, 13],
    [205, 13],
    [205, 8],
    [213, 8],
    [216, 18],
    [235, 18],
    [237, 8],
    [256, 8],
    [256, 27],
    [266, 27],
    [266, 8],
    [279, 8],
    [279, 17],
    [289, 17],
    [289, 8],
    [296, 8],
    [302, 16],
    [end, 19]
  ]
  let east = wall(
    'V',
    'Prawy mur z przerwanym zwieńczeniem',
    duo
      ? bank
      : [
          [0, 30],
          [7, 30],
          [7, 21],
          [18, 21],
          [19, 19],
          [24, 19],
          [27, 31],
          [35, 37],
          [64, 39],
          [88, 38],
          [108, 39],
          [110, 23],
          [116, 19],
          [122, 19],
          [130, 17.6],
          [152, 17.6],
          [162, 14],
          [190, 14],
          [201, 15],
          [210, 14],
          [216, 18],
          [235, 18],
          [236, 13],
          [246, 13],
          [246, 33],
          [256, 33],
          [256, 13],
          [274, 13],
          [274, 32],
          [284, 32],
          [284, 13],
          [294, 14],
          [301, 18],
          [end, 19]
        ],
    56 - T / 2,
    0,
    90,
    duo
      ? [
          [49, 18.5, 8.5],
          [83, 18.5, 9]
        ]
      : [
          [49, 18, 8.1],
          [83, 18, 8.7]
        ]
  )
  pin(east, 1, 'R2')
  const span = 112 - T,
    left = -span / 2,
    mid = span / 2
  let C = wall(
    'C',
    'Poprzeczna · trzy arkady',
    [
      [0, 39],
      [16, 39],
      [26, 38],
      [55, 39],
      [69, 38],
      [93, 39],
      [span, 39]
    ],
    left,
    102 + T / 2,
    0,
    [-27, 0, 27].map((u) => [mid + u, 20, duo ? 9.5 : 8.7])
  )
  let D = wall(
    'D',
    'Poprzeczna · wyrwa i okno',
    duo
      ? [
          [0, 34],
          [6, 33],
          [11, 29],
          [16, 23],
          [18, 10],
          [18, 6],
          [33, 6],
          [33, 20],
          [35, 31],
          [38, 37],
          [41, 39],
          [82, 39],
          [92, 38],
          [span, 39]
        ]
      : [
          [0, 32],
          [8, 29],
          [12, 27],
          [16, 21],
          [18, 10],
          [19, 6],
          [32, 6],
          [32.5, 23],
          [35, 32],
          [39, 39],
          [58, 40],
          [70, 39],
          [87, 39],
          [span, 40]
        ],
    left,
    66 + T / 2,
    0,
    [[mid, 22, duo ? 8.7 : 8]]
  )
  roundTop(D, mid + 28, 21, duo ? 7.2 : 6.4, 7)
  if (duo) {
    // Dodatkowe lico po stronie drogi. Czopy pozostają wyłącznie w rdzeniu.
    for (let core of [C, D]) {
      core.ntDecor.reverse = true
      let cover = structuredClone(core)
      cover.id = id()
      cover.y -= t
      cover.ntHome[1] = cover.y
      cover.ntDecor.reverse = false
      cover.ntKey += '2'
      cover.name = cover.ntKey + ' · Lico od drogi'
      cover.ntIndex = parts.length
      skin(cover, core)
      parts.push(cover)
    }
  }
  // Rzędy L1/P1 w osi C. Ich czopy są niżej, aby nie weszły w czopy C.
  for (let o of [C, D]) {
    let bands = o === C ? [[19, 26]] : two
    pin(o, 0, 'W', bands)
    pin(o, 1, 'V', bands)
  }
  return { end, mid, span, left }
}
