function renderProjectPanel(sheet, f) {
  let presets =
    '<h3 style="display:flex;align-items:center;justify-content:space-between">Szablony <button style="font-size:11px;padding:4px 6px" onclick="download14(\'examples\',\'Projekty-3mm.zip\')">Przykłady ↓</button></h3><div id="presets">' +
    Object.entries(titles)
      .filter(([k]) => k !== 'free')
      .map(
        ([k, name]) =>
          '<button class="' +
          (p.kind === k ? 'on' : '') +
          '" onclick="kit(\'' +
          k +
          '\')">' +
          icon(k) +
          name +
          '</button>'
      )
      .join('') +
    '</div>'
  let bodyFields =
    p.kind !== 'free'
      ? '<h3>' +
        (p.kind === 'latarnia' ? 'Korpus' : titles[p.kind]) +
        ' · mm</h3>' +
        row(
          f('w', p.kind === 'dino' ? 'Dług.' : 'Szer.', 30),
          f('d', p.kind === 'dino' ? 'Rozstaw' : 'Głęb.', 20),
          f('h', 'Wys.', 35)
        ) +
        (p.kind === 'latarnia' ? row(f('tower', 'Wieżyczka', 15), f('over', 'Okap', 3)) : '') +
        (p.kind === 'house' ? f('over', 'Okap', 0) : '') +
        (p.kind === 'lamp'
          ? field(p, 'style', 'Motyw', ['Gwiazda', 'Rozeta', 'Romb', 'Koło', 'Pusta'])
          : '')
      : ''
  let parts =
    '<h3>Części · ' +
    p.parts.length +
    '</h3>' +
    (p.parts.length > 6
      ? '<input id="queryParts" type="search" placeholder="Szukaj części…" oninput="searchParts(this.value)">'
      : '') +
    '<div id="list">' +
    p.parts
      .map(
        (a, j) =>
          '<div class="obj">' +
          '<button title="' +
          (a.hidden ? 'Pokaż' : 'Ukryj') +
          ' część" onclick="toggleHide(' +
          j +
          ')">' +
          (a.hidden ? '○' : '◉') +
          '</button>' +
          '<button class="' +
          (j === i ? 'on' : '') +
          '" onclick="choose(' +
          j +
          ')">' +
          esc(a.name) +
          '<em>' +
          fmt(a.w) +
          '×' +
          fmt(a.h) +
          '</em></button></div>'
      )
      .join('') +
    '</div>'
  let material =
    '<h3>Materiał · mm</h3>' +
    row(f('t', 'Grubość', 0.1), f('g', 'Luz', -0.5), f('n', 'Ząbek', 2)) +
    row(f('kerf', 'Rzaz', 0), f('power', 'Moc · %', 0)) +
    '<small>Luz dotyczy wpustów i nacięć. Kompensację wybierz w Arkuszach.</small>' +
    row(btn('Próbka', 'sample()'), btn('Zapisz profil', 'profileSave()')) +
    row(btn('Profil ↓', 'profileOut()'), btn('Profil ↑', "$('profileIn').click()")) +
    '<select style="width:100%" onchange="applyProfile(+this.value)"><option value="0">Wczytaj profil materiału</option>' +
    profiles()
      .map((a, j) => '<option value="' + (j + 1) + '">' + esc(a.name) + '</option>')
      .join('') +
    '</select>'
  let sheetFields =
    '<h3>Arkusz · mm</h3>' +
    row(f('bw', 'Szer.', 10), f('bh', 'Wys.', 10), f('gap', 'Odstęp', 1)) +
    row(btn('Dopasuj do największej części', 'fitSheet()')) +
    tick('Wspólne cięcie', p.shared, "edit(p,'shared',this.checked)") +
    (!p.shared
      ? tick('Kompensuj rzaz w SVG', p.compensate, "edit(p,'compensate',this.checked)") +
        '<small>' +
        (p.compensate
          ? 'Wyłącz kompensację w LightBurn. Kontury są przesuwane o połowę rzazu.'
          : 'SVG nominalny. Kompensację możesz ustawić w LightBurn.') +
        '</small>'
      : '') +
    (p.shared
      ? '<small>Złote odcinki są cięte raz. Odstęp nie dotyczy wspólnych krawędzi. W LightBurn wyłącz kompensację rzazu na czarnych liniach.</small>'
      : '') +
    tick('Zachowaj kierunek słojów', p.grain, "edit(p,'grain',this.checked)")
  let notes11 =
    '<h3>Montaż</h3><small>' +
    esc(
      millFlat()
        ? 'Połóż EF grawerem do góry. Dopasuj wycięcia u dołu W i V do jego ramion. Między ściany wstaw C i D. Szczegóły w „Montaż i źródła”.'
        : isFlight()
        ? 'Złóż E i F na krzyż. Wsuń C, D i E między W oraz V. Dołóż rzędy filarów, a na końcu trzy szczyty. Szczegóły w „Montaż i źródła”.'
        : p.niet && p.parts.some((a) => a.ntKey)
        ? 'Połącz A1 z A2, a B1 z B2. Przyklej okładziny filarów. Zepnij boczne hale z C i D. Na końcu nasuń szczyty A i B.'
        : p.niet
        ? 'Sklej pary o tym samym obrysie, licem na zewnątrz. Osadź czopy w podstawie. Rozstaw murów jest orientacyjny.'
        : notes[p.kind]
    ) +
    '</small>'
  let shortcut =
    '<button class="sheetLink" onclick="viewMode(1)">Arkusze i cięcie <span>' +
    fmt(p.bw) +
    ' × ' +
    fmt(p.bh) +
    ' →</span></button>'
  left.innerHTML = sheet
    ? sheetFields + material + parts + notes11
    : presets +
      nietPanel() +
      bxLaunch() +
      scalePanel() +
      shortcut +
      (p.parts.length
        ? row(btn('Model 3D · OBJ ↓', 'saveModel()'), btn('Widok PNG ↓', 'saveView()'))
        : '') +
      parts +
      bodyFields +
      material +
      notes11
}
