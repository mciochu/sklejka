function millPiers({ wall, pin, skin, duo, flat, T, railH }) {
  // Osobne odcinki filarów po bokach. Szerokość ściągu jest stała po przeskalowaniu.
  // x = odległość od osi, z = wysokość, w = grubość filara w płaszczyźnie.
  function row(code, name, sign, level, endX, stations) {
    let start = 56 + T / 2,
      len = endX - start,
      x = sign > 0 ? start : -endX
    let crest = [
        [0, 18],
        [11, 18],
        [11, railH]
      ],
      piers = []
    for (let [pos, z, w = 11] of stations) {
      let l = pos - start - w / 2,
        r = l + w
      crest.push(
        [l, railH],
        [l, z - 3],
        [l + 0.6, z - 3],
        [l + 0.6, z],
        [r - 0.6, z],
        [r - 0.6, z - 3],
        [r, z - 3],
        [r, railH]
      )
      piers.push(sign > 0 ? [l, r, z] : [len - r, len - l, z])
    }
    if (duo && crest.at(-1)[0] === len) crest.pop()
    else crest.push([len, railH])
    if (sign < 0) crest = crest.reverse().map(([u, v]) => [len - u, v])
    let core = wall(code, name, crest, x, level + T / 2, 0, [], { rail: true, piers })
    pin(core, sign < 0 ? 1 : 0, sign < 0 ? 'W' : 'V')
    let index = 0
    for (let [l, r, z] of piers) {
      if (z < 16) continue
      index++
      for (let s of [-1, 1]) {
        // Jedna nakładka jedynie pod czop powrotnego muru. Drugi bok
        // pozostaje licem rdzenia, na wolnych filarach brak nakładek.
        if (
          flat &&
          !['L11a', 'L13b', 'L21b', 'L25a', 'P13b', 'P21b', 'P22a'].includes(
            code + index + (s < 0 ? 'a' : 'b')
          )
        )
          continue
        let w = r - l
        let o = wall(
          code + index + (s < 0 ? 'a' : 'b'),
          name + ' · filar ' + index,
          [
            [0, z - 3],
            [0.6, z - 3],
            [0.6, z],
            [w - 0.6, z],
            [w - 0.6, z - 3],
            [w, z - 3]
          ],
          x + l,
          level + T / 2 + s * T,
          0,
          [],
          { pier: true, reverse: s > 0 }
        )
        skin(o, core)
      }
    }
    return core
  }
  if (duo) {
    // Klatki 2768, 3612 i 3934. Skrajne narożniki są zagięte do środka.
    // Wysokość ściągów technicznych nie zależy od szerokości makiety.
    row('L1', 'Lewy rząd od drogi', -1, 102, 344, [
      [173, 19, 20],
      [239, 8],
      [294, 24],
      [334, 18, 20]
    ])
    row('P1', 'Prawy rząd od drogi', 1, 102, 336, [
      [171, 21, 20],
      [211, 16],
      [237, 8],
      [261, 10],
      [288, 11],
      [326, 36, 20]
    ])
    row('L2', 'Lewy rząd od drzew', -1, 226, 344, [
      [165, 18, 20],
      [212, 10],
      [239, 21],
      [266, 22],
      [293, 21],
      [334, 18, 20]
    ])
    row('P2', 'Prawy rząd od drzew', 1, 226, 336, [
      [165, 19, 20],
      [210, 10],
      [237, 9],
      [260, 9],
      [283, 8],
      [326, 18, 20]
    ])
  } else {
    // Rozstaw filarów z przyziemi w 00:45 oraz 00:59.
    row('L1', 'Lewy rząd od drogi', -1, 102, 344, [
      [173, 21, 20],
      [207, 10],
      [291, 24],
      [334, 17, 18]
    ])
    row('P1', 'Prawy rząd od drogi', 1, 102, 336, [
      [171, 21, 20],
      [211, 16],
      [237, 9],
      [261, 11],
      [286, 11],
      [311, 29, 20]
    ])
    row('L2', 'Lewy rząd od drzew', -1, 226, 308, [
      [165, 19, 20],
      [213, 11],
      [240, 21],
      [264, 22],
      [294, 22]
    ])
    row('P2', 'Prawy rząd od drzew', 1, 226, 334, [
      [165, 19, 20],
      [209, 18],
      [232, 12],
      [257, 11],
      [279, 10],
      [305, 11],
      [326, 17]
    ])
  }
}
