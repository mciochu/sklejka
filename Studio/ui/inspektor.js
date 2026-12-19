function renderInspector(sheet, sub, f, g) {
  let form = q
    ? (q.locked || mode === 2
        ? ''
        : '<button class="draftEdit" onclick="startSketch(true)">✎ Edytuj obrys i wycięcia</button>') +
      '<div id="partname">' +
      esc(q.name) +
      ' ' +
      btn('Zmień nazwę', 'rename()') +
      '</div>' +
      doorControls() +
      row(btn(q.frameCode ? 'Kopia do cięcia' : 'Kopiuj', 'add()'), btn('Odbij', 'mirror()'), btn('Usuń', 'removePart()')) +
      tick('Zablokuj edycję części', q.locked, "edit(q,'locked',this.checked)") +
      '<fieldset ' +
      (q.locked ? 'disabled' : '') +
      ' class=pose>' +
      panelGroup('pose','Pozycja i obrót',
      row(...axes.map((k) => g(k.toLowerCase(), k))) +
      '<h3>Obrót · °</h3>' +
      row(...axes.map((k) => g('r' + k.toLowerCase(), k))) +
      g('r', 'Baza', [0, 90, 180, 270, 'Płasko']),true,'mm / °') +
      panelGroup('joints','Połączenia',
      (q.ntWall || q.ntBase
        ? q.ntKey
          ? '<small>Połączenia boczne · dopasowanie na żywo</small>'
          : '<small>Wpusty walcowni wynikają z położenia czopów.</small>'
        : tick('Łącz automatycznie', q.auto !== false, "edit(q,'auto',this.checked)")) +
      '<label>Nacięcie<select onchange="edit(q,\'cross\',this.value)">' +
      [
        ['', 'Brak'],
        ['up', 'Od góry'],
        ['down', 'Od dołu']
      ]
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            ((q.cross || '') === k ? 'selected' : '') +
            '>' +
            v +
            '</option>'
        )
        .join('') +
      '</select></label>' +
      '<div id="matches"></div>') +
      '<div id="report"></div>' +
      panelGroup('outline','Obrys i wymiary','<div id="preview" title="Edytuj obrys i otwory" onclick="go(2)"></div>' +
      row(btn('Panel 2D', 'go(2)')) +

      row(g('w', 'Szerokość', null, 5), g('h', 'Wysokość', null, 5)) +
      g('shape', 'Kształt', ['Prosta', 'Domek', 'Łuk', 'Własna']),true,'mm') +
      panelGroup('attach','Dołącz do części','<select id=target>' +
      p.parts
        .map((a, j) => (j === i ? '' : '<option value="' + j + '">' + esc(a.name) + '</option>'))
        .join('') +
      '</select>' +
      (q.bxHome
        ? '<small>Gotowe krawędzie Boxes.py. Przy poziomej płycie wybierz bok. Przy pionowej ścianie ustaw narożnik lub środek. Sprawdź pasowanie ząbków.</small>' +
          row(
            btn('Lewy', "attachAt('left')"),
            btn('Prawy', "attachAt('right')"),
            btn('Przód', "attachAt('base')"),
            btn('Tył / T', "attachAt('center')")
          )
        : row(
            btn('Lewo 90°', "attachAt('left')"),
            btn('Środek T', "attachAt('center')"),
            btn('Prawo 90°', "attachAt('right')")
          ) + row(btn('Na płycie', "attachAt('base')"), btn('Dodaj podstawę', 'placeBase()')))) +
      '</fieldset>'
    : '<h3>Pusty projekt</h3>Wybierz szablon albo dodaj panel.'
  let dock =
    !sheet && q
      ? '<div class="inspectTabs">' +
        ['Część', 'Ażur', 'Zawias'].map((a, j) => btn(a, 'inspector(' + j + ')', j === sub)).join('') +
        '</div>'
      : ''
  right.innerHTML =
    dock +
    (mode === 1
      ? '<div id="summary"></div>' + panelGroup('cost','Koszty i czas',
        f('sheetPrice', 'zł / arkusz', 0) +
        f('speed', 'mm / min', 0) +
        f('passes', 'Przejścia', 1) +
        f('rate', 'zł / godz.', 0) +
        '<small>Koszt całych arkuszy oraz pracy lasera. Czas bez dojazdów.</small>') +
        panelGroup('laser','Kolejność w LightBurn',
          '<small>Niebieski · grawer<br>Czerwony · otwory i części w otworach<br>Czarny · pozostałe obrysy</small>' +
          '<small>Tnij od środka. Każdy plik to jeden arkusz, razem z ukrytymi częściami.</small>')
      : hingePanel && q
      ? hingeForm()
      : patternOpen && q
      ? doorControls() + motifPanel()
      : mode === 2 && q
      ? editorForm() + form
      : form)
  right.querySelectorAll('fieldset.pose .row label').forEach((a, k) => {
    if (k < 6) a.style.color = colors[k % 3]
  })
}
