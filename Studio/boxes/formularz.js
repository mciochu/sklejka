function bxField(r, i) {
  let [k, def, kind, options, help] = r,
    v = bxValues[k] ?? def,
    attr = ' id="bxF' + i + '" oninput="bxChange(' + i + ',this)" '
  let input =
    kind === 'bool'
      ? '<input type=checkbox ' + (v === true || v === 'true' ? 'checked' : '') + attr + '>'
      : options.length
      ? '<select' +
        attr +
        '>' +
        options
          .map(
            (x) => '<option ' + (String(x) === String(v) ? 'selected' : '') + '>' + esc(x) + '</option>'
          )
          .join('') +
        '</select>'
      : String(v).includes('\n')
      ? '<textarea' + attr + '>' + esc(v) + '</textarea>'
      : '<input type="' +
        (kind === 'number' ? 'number' : 'text') +
        '" step="any" value="' +
        esc(fmt(v)) +
        '"' +
        attr +
        '>'
  return (
    '<label title="' + esc(help) + '">' + esc(bxLabels[k] || k.replaceAll('_', ' ')) + input + '</label>'
  )
}
function bxPick(j, edit = false) {
  let d = $('library12')
  if (!d.open) d.showModal()
  bxEditing = edit
  bxRow = bxAll[j]
  bxValues = { ...bxRow.defaults, ...(edit ? p.bx.values : {}) }
  $('bxSearch').hidden = true
  $('bxConfig').hidden = false
  $('bxName').textContent = bxRow.name
  $('bxDesc').textContent = bxRow.description
  let main = bxRow.fields.some(
      ([k, d, t]) =>
        t === 'number' &&
        ['x', 'y', 'h', 'width', 'depth', 'height', 'length', 'diameter', 'size'].includes(k)
    )
      ? '<div class="row"><input aria-label="Skala wymiarów w procentach" id="bxScale" type="number" step="any" min="1" value="100"><button onclick="bxScaleDims()">Skaluj wymiary %</button></div><small>Główne wymiary bez zmiany grubości.</small>'
      : '',
    groups = new Map()
  bxRow.fields.forEach((f, i) => {
    let group = f[5]
    if (!group.startsWith('Settings for')) main += bxField(f, i)
    else groups.set(group, (groups.get(group) || '') + bxField(f, i))
  })
  $('bxFields').innerHTML =
    main +
    [...groups]
      .map(
        ([k, v]) =>
          '<details><summary>' + esc(k.replace('Settings for ', '')) + '</summary>' + v + '</details>'
      )
      .join('')
  $('bxFields').scrollTop = 0
  $('bxHelp').textContent = 'Parametry przeliczane lokalnie · bez internetu.'
  $('bxApply').textContent = edit ? 'Przelicz części' : 'Wczytaj części'
  bxRefresh()
}
function bxChange(i, input) {
  let [key, def, kind] = bxRow.fields[i],
    v = kind === 'bool' ? input.checked : kind === 'number' ? input.valueAsNumber : input.value
  if (kind === 'number' && !Number.isFinite(v)) {
    bxSeq++
    clearTimeout(bxTimer)
    bxBusy('Wpisz liczbę.')
    return
  }
  if (v === def) delete bxValues[key]
  else bxValues[key] = v
  bxRefresh(420)
}
function bxBusy(msg) {
  bxModel = null
  $('bxApply').disabled = $('bxSVG').disabled = true
  $('bxState').textContent = msg
}
function bxRefresh(ms = 0) {
  let seq = ++bxSeq
  clearTimeout(bxTimer)
  bxBusy('Przeliczam…')
  $('bxPic').src = 'data:image/png;base64,' + bxRow.pic
  bxTimer = setTimeout(async () => {
    try {
      let model = await bxData(bxRow, bxValues)
      let svg = await bxUnzip(model.svg)
      if (seq !== bxSeq) return
      bxModel = model
      bxModel.raw = svg
      if (bxURL) URL.revokeObjectURL(bxURL)
      bxURL = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      $('bxPic').src = bxURL
      $('bxSVG').disabled = false
      let able = bxAllowed(model)
      $('bxApply').disabled = !able
      $('bxState').textContent =
        (able ? model.parts.length + ' cz. · ' + fmt(model.t) + ' mm' : 'Tylko SVG generatora') +
        (model.issues.length ? ' · ' + model.issues.join(', ') : '') +
        (['FillTest', 'HolePattern', 'CanStorage'].includes(bxRow.name)
          ? ' · siatka zastępcza bez Shapely'
          : '')
    } catch (e) {
      if (seq === bxSeq) bxBusy('Błąd parametrów · ' + e.message)
    }
  }, ms)
}
function bxScaleDims() {
  let k = Number($('bxScale').value) / 100
  if (!(k > 0 && k <= 100)) return
  bxRow.fields.forEach(([key, def, kind], i) => {
    if (
      kind !== 'number' ||
      !['x', 'y', 'h', 'width', 'depth', 'height', 'length', 'diameter', 'size'].includes(key)
    )
      return
    let value = fmt(Number(bxValues[key] ?? def) * k)
    $('bxF' + i).value = value
    bxValues[key] = value
  })
  $('bxScale').value = 100
  bxRefresh()
}
