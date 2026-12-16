// Wariant płaski ma jedną poziomą część EF. Końce belki E wchodzą
// w wycięcia od dołu W i V. Wszystkie wymiary dotyczą modelu.
function channelOutline(T) {
  const edge = 56 + T / 2
  const right = [
    [10, 0],
    [10, 15],
    [9, 21],
    [9, 30.5],
    [edge, 30.5],
    [edge, 39.5],
    [6, 39.5],
    [6, 59],
    [9, 63],
    [10, 72],
    [10, 83],
    [8, 91],
    [7, 96],
    [7, 111],
    [6, 114],
    [6, 128],
    [4.5, 134]
  ]
  return [
    [-10, 0],
    ...right,
    [2.5, 139],
    [-2.5, 139],
    ...right
      .slice(1)
      .reverse()
      .map(([x, y]) => [-x, y])
  ]
}
function millChannel({ wall, pin, skin, duo, flat, T, t, k, parts }, { span, mid, left }) {
  if (flat) {
    let pts = channelOutline(T).map(([x, y]) => [x * k, y * k])
    let plate = customPanel('EF · Kanał na płasko', pts, (344 - 56) * k - t / 2, 110 * k, 0, 'Płasko')
    Object.assign(plate, {
      ntWall: 22,
      ntSurvey: 3,
      ntKey: 'EF',
      ntIndex: parts.length,
      ntProfile: structuredClone(plate.points),
      ntHome: [plate.x, plate.y, 0, plate.w, plate.h],
      auto: false,
      glue: true,
      ntDecor: { arches: [] }
    })
    parts.push(plate)
  } else {
    // Starsze projekty zachowują pionową zakładkę.
    // Dwa sklepienia od strony drzew, 0:57–1:05. Odcinkowe podniebienia
    // są w obwodzie cięcia, spłaszczone w pionie do poziomu blatu.
    let mouths = [mid - 30, mid + 30].map((x) => [x, 7.4, 15.7, 4.9])
    let E = wall(
      'E',
      duo ? 'Próg · dwa przepusty' : 'Niski próg poprzeczny',
      [
        [0, 18],
        [span, 18]
      ],
      left,
      145 + T / 2,
      0,
      duo ? mouths : [],
      duo ? { arches: [], spill: true, reverse: true } : {}
    )
    pin(E, 0, 'W')
    pin(E, 1, 'V')
    // Krzyżowe połączenie na zakładkę, po obu stronach dwa prześwity kanału.
    let F = wall(
      'F',
      'Rozdzielacz · rdzeń',
      duo
        ? [
            [0, 17],
            [7, 19],
            [15, 19],
            [22, 18],
            [51, 18],
            [58, 17],
            [66, 20],
            [74, 20],
            [74, 17],
            [81, 17],
            [84, 19],
            [90, 19],
            [94, 16],
            [109, 16],
            [112, 18],
            [124, 18],
            [127, 15],
            [134, 15],
            [139, 11]
          ]
        : [
            [0, 17],
            [11, 19],
            [25, 18],
            [51, 18],
            [72, 16],
            [87, 16],
            [93, 20],
            [108, 20],
            [116, 16],
            [122, 16],
            [127, 11],
            [133, 9]
          ],
      -T / 2,
      110,
      90
    )
    for (let sign of [-1, 1]) {
      let o = wall(
        sign < 0 ? 'F1' : 'F2',
        'Rozdzielacz · policzek',
        duo
          ? [
              [0, 15],
              [18, 15],
              [22, 18],
              [26, 18],
              [26, 16],
              [37, 16],
              [41, 19],
              [46, 19],
              [48, 15],
              [62, 15],
              [65, 13],
              [77, 13],
              [82, 16],
              [89, 16],
              [91, 14],
              [96, 10]
            ]
          : [
              [0, 15],
              [24, 15],
              [33, 17],
              [49, 17],
              [55, 19],
              [70, 19],
              [76, 15],
              [84, 14],
              [89, 10]
            ],
        sign * T - T / 2,
        145 + T / 2,
        90,
        [],
        { reverse: sign < 0 }
      )
      skin(o, F)
      let side = sign < 0 ? 'F3' : 'F4'
      let foot = wall(
        side,
        'Rozdzielacz · nasada',
        [
          [0, 16],
          [14, 16],
          [20, 15],
          [35 - T / 2, 15]
        ],
        sign * T - T / 2,
        110,
        90,
        [],
        { reverse: sign < 0 }
      )
      skin(foot, F)
      if (duo) {
        let cheek = wall(
          sign < 0 ? 'F7' : 'F8',
          'Rozdzielacz · lico nasady',
          [
            [0, 14],
            [14, 14],
            [19, 12],
            [35 - T / 2, 12]
          ],
          sign * 2 * T - T / 2,
          110,
          90,
          [],
          { reverse: sign < 0 }
        )
        skin(cheek, foot)
      }
      let cap = wall(
        sign < 0 ? 'F5' : 'F6',
        'Rozdzielacz · poszerzenie',
        duo
          ? [
              [0, 15],
              [7, 15],
              [9, 17],
              [16, 17],
              [20, 14],
              [29, 14],
              [33, 11]
            ]
          : [
              [0, 14],
              [7, 16],
              [23, 16],
              [27, 14]
            ],
        sign * 2 * T - T / 2,
        174,
        90,
        [],
        { reverse: sign < 0 }
      )
      skin(cap, o)
    }
  }
}
