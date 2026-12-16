function millWings({ wall, pin, skin, duo, flat, T, k, parts, railH }, { end }) {
  // Powroty szczytów i krótkie szeregi podpór. Ściąg leży w pionie, bez płyty poziomej.
  // Stare zapisy miały dodatkowe warstwy na podporach i przyporach.
  function cheeks(core, num, at, profile) {
    if (flat) return
    for (let dir of [-1, 1]) {
      let x = core.x / k - 344 + T * dir,
        tag = core.ntKey + num + (dir < 0 ? 'a' : 'b')
      let extra = wall(tag, 'Okładzina · ' + core.ntKey + ' / ' + num, profile, x, at, 90, [], {
        reverse: dir < 0
      })
      skin(extra, core)
    }
  }
  for (let s of [-1, 1]) {
    let a = 226 + 1.5 * T,
      L = end - a,
      h = s < 0 ? 9 : 22,
      key = s < 0 ? 'L3' : 'P3'
    let crest = [
      [0, 18],
      [9, 18],
      [9, railH]
    ]
    let stations = duo
      ? s < 0
        ? [
            [260, 10],
            [285, 9]
          ]
        : [
            [260, 23],
            [285, 22]
          ]
      : s < 0
      ? [
          [264, 10],
          [284, 9]
        ]
      : [
          [257, 21],
          [284, 21]
        ]
    for (let [at, z] of stations)
      crest.push([at - a - 5, railH], [at - a - 5, z], [at - a + 5, z], [at - a + 5, railH])
    if (duo)
      crest.push(
        [L - 18, railH],
        [L - 18, 9],
        [L - 13, 12],
        [L - 8, s < 0 ? 21 : 17],
        [L - 4, s < 0 ? 29 : 22],
        [L, s < 0 ? 29 : 22]
      )
    else crest.push([L - 22, railH], [L - 22, 12], [L - 15, 17], [L - 8, h + 9], [L, h + 9])
    let o = wall(key, 'Powrót szczytu i filary', crest, 165 * s - T / 2, a, 90, [], { reverse: s < 0 })
    if (duo) {
      cheeks(
        o,
        1,
        end - 18,
        crest.slice(-5).map(([v, z]) => [v - L + 18, z])
      )
      if (s > 0)
        stations.forEach(([at, z], i) =>
          cheeks(o, i + 2, at - 5, [
            [0, z],
            [10, z]
          ])
        )
    }
    pin(o, 0, s < 0 ? 'L21b' : 'P21b')
    pin(o, 1, s < 0 ? 'A2' : 'R2')
  }
  // Przy drodze zachowały się krótki odcinek przy B i skośna przypora w prawej hali.
  if (duo) {
    // Krótkie mury przy B oraz przy wjeździe. Wolny kraniec S kończy się
    // przed arkadą W. Nie prowadzimy czopa przez światło przejścia.
    let l4 = wall(
      'L4',
      'Relikt z lewej strony B',
      [
        [0, 23],
        [7, 23],
        [9, 21],
        [21, 21],
        [23, 23],
        [30, 23],
        [30, railH],
        [42, railH],
        [42, 14],
        [53, 14],
        [53, railH],
        [82, railH],
        [82, 18],
        [102 - 1.5 * T, 18]
      ],
      -173 - T / 2,
      0,
      90,
      [],
      { reverse: true }
    )
    pin(l4, 1, 'L11a')
    cheeks(l4, 1, 0, [
      [0, 23],
      [7, 23],
      [9, 21],
      [21, 21],
      [23, 23],
      [30, 23]
    ])
    let s = wall(
      'S',
      'Niski mur przy drodze',
      [
        [0, 7],
        [14, 7],
        [15, 6],
        [32, 6],
        [36, 8],
        [51, 8],
        [53, 6],
        [77, 6],
        [81, 10],
        [90, 14],
        [101 - T / 2, 18]
      ],
      56 - T / 2 - (101 - T / 2),
      17 + T / 2,
      0,
      [],
      { rail: true, piers: [] }
    )
    pin(s, 1, 'V')
    let a = 102 + 1.5 * T,
      b = 226 - 1.5 * T
    function endwall(key, name, x, crest, near, far) {
      let u = wall(
        key,
        name,
        crest.map(([y, z]) => [y - a, z]),
        x - T / 2,
        a,
        90,
        [],
        { reverse: x < 0 }
      )
      pin(u, 0, near)
      pin(u, 1, far)
      return u
    }
    let l5 = endwall(
      'L5',
      'Zachowane podpory skrajne',
      -334,
      [
        [a, 18],
        [128, 18],
        [129, 11],
        [133, 11],
        [133, railH],
        [147, railH],
        [147, 27],
        [157, 27],
        [157, railH],
        [174, railH],
        [174, 9],
        [184, 9],
        [184, railH],
        [197, railH],
        [197, 13],
        [206, 17],
        [b, 18]
      ],
      'L13b',
      'L25a'
    )
    cheeks(l5, 1, 147, [
      [0, 27],
      [10, 27]
    ])
    let p4 = endwall(
      'P4',
      'Skośna przypora i narożnik',
      326,
      [
        [a, 36],
        [115, 35],
        [120, 29],
        [127, 19],
        [134, 11],
        [141, 9],
        [141, railH],
        [168, railH],
        [168, 10],
        [178, 10],
        [178, railH],
        [205, railH],
        [205, 16],
        [b, 18]
      ],
      'P13b',
      'P22a'
    )
    cheeks(p4, 1, a, [
      [0, 36],
      [115 - a, 35],
      [120 - a, 29],
      [127 - a, 19],
      [134 - a, 11],
      [141 - a, 9]
    ])
    return parts
  }
  let spur = wall(
    'L4',
    'Relikt z lewej strony B',
    [
      [0, 21],
      [9, 21],
      [10, 18],
      [29, 18],
      [30, 20],
      [37, 20],
      [37, railH],
      [48, railH],
      [48, 12],
      [56, 12],
      [56, railH],
      [80, railH],
      [80, 18],
      [102 - 1.5 * T, 18]
    ],
    -173 - T / 2,
    0,
    90,
    [],
    { reverse: true }
  )
  pin(spur, 1, 'L11a')
  let tip = wall(
    'L5',
    'Powrót do skrajnego filara',
    [
      [0, 18],
      [10, 18],
      [10, railH],
      [36 - 1.5 * T, railH],
      [36 - 1.5 * T, 21],
      [53 - 1.5 * T, 21]
    ],
    -334 - T / 2,
    102 + 1.5 * T,
    90
  )
  pin(tip, 0, 'L13b')
  let brace = wall(
    'P4',
    'Skośna przypora',
    [
      [0, 8],
      [6, 9],
      [10, 12],
      [16, 23],
      [21, 29],
      [25, 29]
    ],
    311 - T / 2,
    102 - 1.5 * T - 25,
    90
  )
  pin(brace, 1, 'P13a')
  let stub = wall(
    'S',
    'Krótki powrót po prawej',
    [
      [0, 8],
      [7, 10],
      [13, 15],
      [19, 18]
    ],
    56 - T / 2 - 19,
    15 + T / 2
  )
  pin(stub, 1, 'V')
  return parts
}
