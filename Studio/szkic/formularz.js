const sketchForm = (() => {
  const tools = {
    pick: '↖  Zaznacz',
    node: '◈  Węzły',
    poly: '╱  Łamana',
    pencil: '✎  Odręcznie',
    rect: '▭  Prostokąt',
    round: '▢  Zaokrąglony',
    oval: '◯  Elipsa',
    arch: '∩  Arkada',
    house: '⌂  Szczyt',
    regular: '⬡  Wielokąt',
    star: '☆  Gwiazda',
    curve: '∿  Wygnij bok'
  }
  const roles = {
    cut: 'Otwór',
    mark: 'Grawer',
    union: 'Dodaj do obrysu',
    minus: 'Odejmij od obrysu',
    intersect: 'Część wspólna'
  }
  const help = {
    pick: 'Przeciągnij kształt. Strzałki przesuwają zaznaczenie.',
    node: 'Przesuń węzeł. Dwuklik na boku dodaje punkt. Delete usuwa punkt.',
    poly: 'Klikaj narożniki lub wpisz X i Y. Enter albo kliknięcie pierwszego punktu zamyka obrys.',
    pencil: 'Przytrzymaj i rysuj. Po zwolnieniu obrys zostanie zamknięty.',
    curve: 'Złap bok i przeciągnij jego środek, aby nadać mu krzywiznę.'
  }
  const action = (a, t, cls = '') => '<button data-do="' + a + '" class="' + cls + '">' + t + '</button>'
  const num = (id, label, v) =>
    '<label>' +
    label +
    '<input type="number" step="any" id="ds' +
    id +
    '" value="' +
    fmt(v) +
    '"></label>'
  const select = (obj) =>
    Object.entries(obj)
      .map(([v, t]) => '<option value="' + v + '">' + t + '</option>')
      .join('')
  function open(d, source, editing) {
    d.innerHTML =
      '<div class="dh"><b>Rysunek 2D</b><span>' +
      esc(source?.name || 'Nowa część') +
      '</span>' +
      action('undo', '↶ Cofnij') +
      action('redo', '↷ Ponów') +
      action('cancel', 'Anuluj') +
      action('ok', editing ? 'Zastosuj w 3D' : 'Utwórz w 3D', 'primary') +
      '</div>' +
      '<div class="dw"><div class="dl"><h3>Narzędzia</h3>' +
      Object.entries(tools)
        .map(([k, l]) => action(k, l))
        .join('') +
      '<h3>Ustawienia</h3>' +
      num('grid', 'Siatka · mm', 5) +
      tick('Przyciągaj', true, '') +
      num('sides', 'Ramiona / boki', 6) +
      num('radius', 'Narożnik · mm', 5) +
      '</div>' +
      '<div class="dc"><div class="dh">' +
      action('fit', 'Dopasuj') +
      action('out', '−') +
      action('in', '+') +
      '<span id="dsPos"></span></div><canvas id="dsCanvas" aria-label="Rysunek w milimetrach"></canvas><div id="dsHelp"></div></div>' +
      '<div class="dr"><h3>Rysuj jako</h3><select id="dsRole">' +
      select(roles) +
      '</select><small id="dsNext"></small>' +
      '<div id="dsPoly">' +
      row(num('px', 'X · mm', 0), num('py', 'Y · mm', 0)) +
      row(action('point', 'Dodaj punkt'), action('close', 'Zamknij')) +
      '</div>' +
      '<div id="dsDims"></div><h3>Kontury</h3><div id="dsList"></div>' +
      (editing
        ? '<small>Złącza i wzory automatyczne zostaną przeliczone po zatwierdzeniu.</small>'
        : '<h3>Ustawienie 3D</h3><select id="dsPlane"><option>Pionowa ściana</option><option>Pozioma płyta</option></select>') +
      '<small>Alt pomija siatkę. Shift wyrównuje odcinek lub proporcje. Kółko przybliża, prawy przycisk przesuwa widok.</small></div></div><div id="dsMsg" role="status"></div>'
    d.showModal()
  }
  function sync({ d, active, tool, history, future, role, items, noOuter, sel, pen, node, msg, paint }) {
    let a = active(),
      m = a && limits([a.pts])
    for (let b of d.querySelectorAll('button[data-do]')) {
      let k = b.dataset.do
      b.classList.toggle('on', k === tool)
      if (k === 'undo' || k === 'redo') b.disabled = !(k === 'undo' ? history : future).length
    }
    role.disabled = !items.length
    $('dsNext').textContent = items.length
      ? noOuter
        ? 'Obrys specjalny chroniony. Możesz edytować dekoracje.'
        : 'Nowa figura użyje tej operacji.'
      : 'Pierwszy kształt tworzy obrys części.'
    $('dsHelp').textContent =
      help[tool] ||
      'Przeciągnij między narożnikami. Shift tworzy równe wymiary. Możesz też wpisać rozmiar.'
    $('dsPoly').hidden = tool !== 'poly'
    $('dsList').innerHTML = items
      .map((v, k) =>
        action(
          'sel' + k,
          (k ? roles[v.role] + ' ' + k : 'Obrys') + ' · ' + v.pts.length + ' pkt',
          k === sel ? 'chosen' : ''
        )
      )
      .join('')
    let html = ''
    if (!help[tool]) {
      html =
        '<h3>Nowy kształt</h3>' +
        row(num('x', 'Lewy X', 0), num('y', 'Dół Y', 0)) +
        row(num('w', 'Szerokość', 60), num('h', 'Wysokość', 40)) +
        action('place', 'Wstaw figurę')
    } else if (a && (!noOuter || sel) && !pen.length) {
      let pt = node >= 0 && a.pts[node]
      html =
        '<h3>' +
        (!sel ? 'Obrys' : roles[a.role]) +
        ' · mm</h3>' +
        row(num('x', 'Lewy X', m.l), num('y', 'Dół Y', m.b)) +
        row(num('w', 'Szerokość', m.w), num('h', 'Wysokość', m.h)) +
        row(action('scale', 'Zmień wymiary'), action('center', 'Wyśrodkuj')) +
        row(num('deg', 'Stopnie', 90), action('rotate', 'Obróć')) +
        row(action('flipX', 'Odbij X'), action('flipY', 'Odbij Y')) +
        (pt
          ? '<h3>Węzeł ' +
            (node + 1) +
            '</h3>' +
            row(num('u', 'X', pt[0]), num('v', 'Y', pt[1])) +
            row(action('nodeSet', 'Ustaw'), action('smooth', 'Zaokrąglij')) +
            action('dropNode', 'Usuń punkt')
          : '') +
        (sel
          ? row(action('dup', 'Powiel'), action('remove', 'Usuń')) +
            action('mark', a.role === 'cut' ? 'Zamień na grawer' : 'Zamień na otwór') +
            (noOuter ? '' : row(action('union', 'Połącz'), action('minus', 'Odejmij')))
          : '')
    }
    $('dsDims').innerHTML = html
    msg()
    paint()
  }
  return { open, sync, tools, roles, help }
})()
