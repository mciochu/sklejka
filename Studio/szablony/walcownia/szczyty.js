function millGables({ wall, duo, T, k, skin }) {
  function rim(x, z, r, a, b, count = 32) {
    return Array.from({ length: count + 1 }, (_, j) => {
      let v = ((a + ((b - a) * j) / count) * Math.PI) / 180
      return [x + r * Math.cos(v), z + r * Math.sin(v)]
    })
  }
  // Otwory trzech ścian szczytowych zweryfikowane od obu stron, 00:20, 00:34, 00:50, 01:52.
  const arch = [
    [35, 19, 9.3],
    [61, 19, 9.4],
    [87, 19, 9.2]
  ]
  const gables = [
    [
      'A',
      'Lewy szczyt',
      -176,
      [
        [0, 30],
        [8, 31],
        [14, 34],
        [19, 34],
        [31, 39],
        [35, 39.5],
        [47, 45],
        [49, 47],
        ...rim(64, 53, 15, 180, 4),
        [88, 51],
        [97, 47],
        [108, 45],
        [114, 43],
        [129, 40]
      ],
      arch,
      [64, 53, 9.5]
    ],
    [
      'R',
      'Prawy szczyt',
      47,
      [
        [0, 41],
        [9, 42],
        [17, 44],
        [23, 44],
        [35, 48],
        [47, 50],
        ...rim(64, 53, 15, 184, 1),
        [83, 48],
        [87, 44],
        [90, 42],
        [97, 35],
        [101, 34],
        [108, 28],
        [117, 24],
        [129, 23]
      ],
      [
        [35, 18, 9.3],
        [61, 18, 9.2],
        [87, 18, 9.25]
      ],
      [64, 53, 9.5]
    ],
    [
      'B',
      'Urwany okulus',
      -132,
      [
        [0, 27],
        [4, 30],
        [8, 33],
        [14, 37],
        [17, 42],
        [19, 46],
        [19, 47.5],
        ...rim(19, 59, 10.5, -85, 44, 22),
        [27, 68],
        [30, 72],
        [35, 71],
        [41, 67],
        [46, 62],
        [49, 57],
        [55, 52],
        [60, 49],
        [69, 45],
        [75, 44],
        [80, 42],
        [85, 41]
      ],
      [
        [17, 18, 9.2],
        [45, 18, 9.2]
      ],
      null
    ]
  ]
  if (duo) {
    // Na obu szczytach po trzy arkady. Przy drodze pozostał również początek kolejnego łuku.
    gables[0][4] = [37, 64, 91].map((x) => [x, 19, 9.5])
    gables[1][4] = [35, 62, 89].map((x) => [x, 18.5, 9.5])
    gables[2][3].splice(0, 4, [0, 26.8], [2.5, 26], [4, 24], [6.5, 29.3], [9.5, 32.4], [14, 36.3])
    gables[2][4] = [
      [17.8, 18.5, 9.5],
      [45.2, 18.5, 9.5]
    ]
  }
  for (let [key, title, x, crest, open, eye] of gables) {
    let face
    for (let i = 0; i < 2; i++) {
      let o = wall(
        key + (i + 1),
        title + (i ? ' · wewnętrzny' : ' · zewnętrzny'),
        crest,
        x,
        key === 'B' ? (1 + i) * T : 324 - i * T,
        0,
        open,
        { eye, remnant: key === 'B', reverse: key === 'B' ? !!i : !i }
      )
      if (eye)
        o.holes.push({ type: 'Koło', x: k * eye[0], y: k * eye[1], size: 2 * k * eye[2], ntEye: true })
      if (i) skin(o, face)
      else face = o
    }
  }
}
