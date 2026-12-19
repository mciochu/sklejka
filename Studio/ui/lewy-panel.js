function renderProjectPanel(sheet, f) {
  let presets =
    '<div id="presets">' +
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
    row(f('t', 'Grubość', 0.1), f('g', 'Luz', -0.5), f('n', 'Ząbek', 2)) +
    (p.parts.some(o=>o.frameCode) ? '<small>Płyty walcowni są przygotowane na sklejkę 3 mm. Wymiary zmienisz w sekcji „Wymiary i skala”.</small>' : '') +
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
      ? '<small>Najpierw ograniczamy liczbę arkuszy. Złote odcinki są cięte raz, bez odstępu. SVG bez kompensacji rzazu.</small>'
      : '') +
    tick('Zachowaj kierunek słojów', p.grain, "edit(p,'grain',this.checked)")
  let notes11 =
    '<small>' +
    esc(
      p.parts.some(a=>a.frameDetail)
        ? (p.parts.some(a=>a.frameDivided)
            ? (p.parts.some(o=>o.frameBanks)
                ? 'Na płaskim stole dopasuj uskok 60–60 i wloty 61–61 oraz 62–62. Od góry włóż oba końce każdego skrzydła przy narożach kanałów. Sprawdź ułożenie z murami W i V, potem sklej styki płyt. '
                : 'Na płaskim stole połącz dziedzińce 60–60 i dołóż wloty 61–61 oraz 62–62. Wkładaj zaczepy od góry. ')
            : '') +
          'Pola 36 i 37 połącz na płasko. Dopasuj ściany i filary według numerów 1–34 oraz 38–59. Przyklej filary w gniazdach. Kanał 35 ułóż grawerem do góry, krótkim końcem do C.'
        : p.parts.some(a=>a.frameCode==='west')
        ? 'Połącz pola 36 i 37 z podstawą na płasko. Wsuń ściany według par 1–34. Przyklej EF (35) grawerem do góry, krótkim końcem do C. Niebieskie ścieżki graweruj przed cięciem.'
        : p.parts.some(a=>a.frameCode)
        ? 'Rama 320 mm • Graweruj niebieskie linie przed cięciem. Połącz identyczne numery 1–34. EF (35) przyklej numerem do dołu, długim końcem w stronę szczytów A i R.'
        : millFlat()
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
  const catalog=presets+millPresets()+bxLaunch()+
    btn('Pobierz przykłady', "download14('examples','Projekty-3mm.zip')")
  const stock=panelGroup(sheet?'cutStock':'stock','Materiał i profil',material,sheet,fmt(p.t)+' mm')
  const assembly=panelGroup('assembly','Montaż i widoki',notes11+nietPanel())
  const label=p.parts.some(o=>o.frameDivided)?'Walcownia · podział':
    p.niet||p.parts.some(o=>o.frameCode)?'Nietulisko Duże':p.bx?.name||titles[p.kind]||'Projekt'
  const title='<div class="projectLabel"><span>'+(sheet?'Przygotowanie cięcia':'Projekt')+
    '</span><strong>'+esc(label)+'</strong></div>'
  const list=panelGroup('parts','Części',parts,true,String(p.parts.length))
  left.innerHTML=title+(sheet
    ? panelGroup('sheet','Arkusz',sheetFields,true,'mm')+stock+
      panelGroup('allParts','Wszystkie części',parts,false,String(p.parts.length))+assembly
    : panelGroup('catalog','Szablony i generatory',catalog,!p.parts.length)+
      (p.parts.length ? panelGroup('size','Wymiary i skala',bodyFields+scalePanel(),mode===0,'mm')+shortcut : '')+
      list+stock+assembly+
      (p.parts.length?panelGroup('modelExport','Eksport modelu',
        row(btn('Model OBJ', 'saveModel()'), btn('Widok PNG', 'saveView()'))):''))
}
