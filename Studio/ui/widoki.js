function ui() {
  c.classList.toggle('beauty', studio)
  identify()
  q = p.parts[i]
  let scroll = [left.scrollTop, right.scrollTop],
    f = (k, l, m) => field(p, k, l, null, m),
    g = (k, l, a, m) => field(q, k, l, a, m)
  let sheet = mode === 1,
    sub = hingePanel ? 2 : patternOpen ? 1 : 0,
    context = [mode, sub, q?.id].join('|')
  if (lastInspector !== context) scroll[1] = 0
  if (lastSheet !== sheet) scroll[0] = 0
  lastSheet = sheet
  lastInspector = context
  $('views').innerHTML = ['Podgląd', 'Model 3D', 'Panel 2D', 'Arkusze']
    .map((name, k) =>
      btn(name, 'viewMode(' + [3, 0, 2, 1][k] + ')', studio ? k === 0 : [3, 0, 2, 1][k] === mode)
    )
    .join('')
  $('bar').innerHTML = sheet
    ? btn('← Wróć do modelu', 'viewMode(0)') +
      '<i></i>Sklejka ' +
      fmt(p.t) +
      ' mm &nbsp; · &nbsp; Arkusz ' +
      fmt(p.bw) +
      ' × ' +
      fmt(p.bh) +
      ' mm &nbsp; · &nbsp; ' +
      (p.shared ? 'Optymalizacja wspólnych krawędzi' : 'Osobne obrysy')
    : tools11()
  let filter = $('queryParts')?.value
  if (filter && q && !bxNorm(q.name).includes(bxNorm(filter))) filter = ''
  let listTop = left.querySelector('#list')?.scrollTop || 0
  renderProjectPanel(sheet, f)
  if (filter && $('queryParts') && $('list')?.children) {
    $('queryParts').value = filter
    searchParts(filter)
  }
  let partList = $('list')
  if (partList) {
    partList.scrollTop = listTop
    let current = partList.querySelector?.('button.on')
    if (current?.getBoundingClientRect && partList.getBoundingClientRect) {
      let a = current.getBoundingClientRect(),
        b = partList.getBoundingClientRect()
      if (a.top < b.top) partList.scrollTop += a.top - b.top
      else if (a.bottom > b.bottom) partList.scrollTop += a.bottom - b.bottom
    }
  }
  renderInspector(sheet, sub, f, g)
  left.scrollTop = scroll[0]
  right.scrollTop = scroll[1]
  tabs.innerHTML =
    btn('Dopasuj widok', 'fit()') +
    (!mode && !studio
      ? btn('Prześwietl', 'xray=!xray;ui()', xray) + btn('Solo', 'solo=!solo;ui()', solo)
      : '')
  $('cam').innerHTML =
    mode || sketch
      ? ''
      : btn('3D', 'camera(-.58,.42)') +
        btn('Przód', 'camera(0,0)') +
        btn('Bok', 'camera(-Math.PI/2,0)') +
        btn('Góra', 'camera(0,Math.PI/2)')
  hint.innerHTML =
    mode === 2 && patternOpen
      ? 'Ażur · zmieniaj parametry po prawej stronie'
      : mode === 2
      ? 'Kliknij, aby umieścić otwór · przeciągnij, aby przesunąć'
      : mode
      ? 'Kliknij część, aby ją zaznaczyć · dwuklik otwiera edycję'
      : (spread
          ? 'Zsuń, aby edytować'
          : turn
          ? 'Przeciągnij oś · Shift co 15°'
          : 'Przeciągnij oś · Alt wyłącza przyciąganie') +
        '<span style="flex:1"></span>Przekrój<input aria-label="Przekrój poziomy" type=range min=0 max=100 value="' +
        slice +
        '" oninput="slice=+this.value;draw()">Rozsuń<input type=range min=0 max=100 value="' +
        spread +
        '" oninput="spread=+this.value;view=null;draw()" onchange="ui()">'
  if (studio) {
    hint.innerHTML = 'Obróć myszą · kółko przybliża · kliknij część, aby edytować'
    $('cam').innerHTML = ''
  }
  if (sketch) {
    tabs.innerHTML =
      btn('Cofnij punkt', 'sketch.pop();draw()') +
      btn('Utwórz 3D', 'finish()', true) +
      btn('Anuluj', 'cancelSketch()')
    hint.textContent = 'Siatka 5 mm · klikaj narożniki · zamknij na pierwszym punkcie lub Enter'
  }
  draw()
}
