function live() {
  if (!drag && p.parts.length && $('sizeNow')) {
    sizeNow = bounds3()
    $('sizeNow').textContent = sizeNow.map(fmt).join(' × ') + ' mm'
    if ($('sizeValue')?.value == null || $('sizeValue').value === '') fillScale()
  }
  motifReadout()
  let total = bill.count,
    errors = findings.filter((a) => a.fatal),
    warnings = findings.filter((a) => !a.fatal)
  $('export').textContent = errors.length
    ? 'Sprawdź błędy · ' + errors.length
    : total > 1
    ? 'SVG · ' + (page + 1) + ' / ' + total + ' ↓'
    : 'Eksport SVG ↓'
  $('export').classList.toggle('danger', !!errors.length)
  statusbar.textContent =
    p.parts.length +
    ' części   •   ' +
    links.length +
    (links.length===1 ? ' złącze' : links.length%10>=2 && links.length%10<=4 &&
      (links.length%100<12 || links.length%100>14) ? ' złącza' : ' złączy') +
    '   •   ' +
    fmt(bill.length / 1000) +
    ' m cięcia   •   Arkusze ' +
    total +
    '   •   ' +
    (drag
      ? 'Przeliczam…'
      : errors.length
      ? 'Błędy ' + errors.length + ' · kliknij, aby sprawdzić'
      : warnings.length
      ? 'Uwagi ' + warnings.length + ' · kliknij, aby sprawdzić'
      : 'Obrysy sprawdzone') +
    (p.parts.some((a) => a.hidden) ? '   •   Eksport zawiera też ukryte części' : '')
  if (mode === 1) {
    const onPage=currentLayout.placed.filter(a=>a.num===page)
    const inner=onPage.filter(a=>a.depth)
    const footprint=onPage.length&&!currentLayout.bad?sheetExtents(onPage):null
    const mmUp=n=>fmt(Math.ceil(n*1000-1e-6)/1000)
    $('summary').innerHTML =
      '<h3>Arkusz ' +
      (page + 1) +
      ' z ' +
      total +
      '</h3>' +
      row(
        btn('←', 'page=Math.max(0,page-1);draw()'),
        btn('SVG ' + (page + 1) + ' ↓', 'output()'),
        btn('→', 'page=Math.min(bill.count-1,page+1);draw()')
      ) +
      '<button class="draftEdit" onclick="bundle()">Wszystkie SVG i projekt · ZIP ↓</button>' +
      '<div class="stat">' +
      fmt(bill.length / 1000) +
      ' m <small>cięcia</small><br>' +
      fmt((100 * bill.material) / (total * p.bw * p.bh)) +
      '% <small>wykorzystania</small>' +
      (footprint ? '<br><small>Pole z marginesami</small><br>' +
        mmUp(footprint.r+p.gap) + ' × ' + mmUp(footprint.t+p.gap) + ' mm' : '') +
      (bill.minutes ? '<br>' + fmt(bill.minutes) + ' min' : '') +
      (bill.cost ? '<br>' + fmt(bill.cost) + ' zł' : '') +
      '</div>' +
      (currentLayout.method?'<small class="nestMethod">'+currentLayout.method+'</small>':'') +
      (inner.length
        ? '<div class="gain">Części w otworach · ' + inner.length +
          '<br>'+cutSequence(true)+'</div>'
        : '') +
      (p.shared && !bill.saved ? '<small>Wybrano osobne obrysy. Wspólne cięcie nie dało oszczędności przy tej liczbie arkuszy.</small>' : '') +
      (p.shared && bill.saved
        ? '<div class="gain">Wspólne cięcie · ' +
          fmt(bill.saved) +
          ' mm mniej<br>' +
          fmt((100 * bill.saved) / (bill.length + bill.saved || 1)) +
          '% krótsze cięcie' +
          (p.speed ? ' · ok. ' + fmt((60 * bill.saved * p.passes) / p.speed) + ' s' : '') +
          '<br>Ten arkusz · ' +
          fmt(currentLayout.cuts[page].saved) +
          ' mm</div>'
        : '') +
      '<h3>Kontrola projektu</h3>' +
      (findings.length
        ? findings
            .map(
              (f) =>
                '<button class="issue ' +
                (f.fatal ? 'bad' : '') +
                '" onclick="choose(' +
                Math.max(0, f.j) +
                ',true)">' +
                esc(p.parts[f.j]?.name || 'Projekt') +
                ' · ' +
                esc(f.msg) +
                '</button>'
            )
            .join('')
        : '<small>Kontury prawidłowe. Sprawdź pasowanie na próbce.</small>') +
      panelGroup('pageList','Na tym arkuszu',
      currentLayout.placed
        .map((a, j) =>
          a.num === page
            ? row(btn((a.depth ? 'W otworze · ' : '') + esc(p.parts[j].name) + (a.angle ? ' ↻ ' + a.angle + '°' : ''), 'choose(' + j + ',true)', j === i))
            : ''
        )
        .join(''),true,String(onPage.length))
    return
  }
  if (hingePanel && q?.hinge && $('doorInfo')) {
    let f = features.get(q)
    $('doorInfo').textContent = f.fault?.length
      ? f.fault.join(' · ')
      : f.fault
      ? 'Sprawdzono obrót 0–100°'
      : 'Włącz autozłącza.'
  }
  if (!q || !$('matches') || patternOpen || hingePanel) return
  let active = links.filter((l) => l.a === q || l.b === q)
  $('matches').innerHTML =
    active
      .map((l) => {
        let other = l.a === q ? l.b : l.a,
          locked = p.locks.some((pair) => pair.includes(q.id) && pair.includes(other.id))
        return (
          '<div class="joint">' +
          esc(l.type) +
          ' · ' +
          esc(other.name) +
          btn(locked ? 'Rozepnij' : 'Zepnij', 'lockPair(' + p.parts.indexOf(other) + ')', locked) +
          '</div>'
        )
      })
      .join('') ||
    (p.auto === false || q.auto === false
      ? 'Złącza wyłączone'
      : q.glue
      ? 'Montaż na klej'
      : tilted(q)
      ? 'Pochylenie bez wpustów'
      : 'Brak złączy')
  if (mates(q).length > 1)
    $('matches').innerHTML += btn(
      'Rozepnij grupę',
      'push();p.locks=p.locks.filter(pair=>!pair.includes(q.id));ui()'
    )
  let msg = findings
    .filter((f) => f.j === i)
    .map((f) => f.msg)
    .join(' · ')
  if (msg) $('report').textContent = msg
  let a = geom(q),
    m = limits(a),
    d = Math.max(m.w, m.h) * 0.07
  $('preview').innerHTML =
    '<svg width="100%" height="100%" viewBox="' +
    [m.l - d, -m.t - d, m.w + 2 * d, m.h + 2 * d].join(' ') +
    '"><g transform="scale(1 -1)"><path d="' +
    path(a) +
    '" fill="#204039" fill-rule="evenodd" stroke="#75e8c1" vector-effect="non-scaling-stroke"/><path d="' +
    path(a.slice(1)) +
    '" fill="none" stroke="#ffb772" vector-effect="non-scaling-stroke"/></g></svg>'
  if (!q.hinge && !studio && !mode && !spread && !solo && slice === 100)
    for (let l of active) {
      if (l.a.hidden || l.b.hidden) continue
      let [a, b] = l.line.map(projectPoint)
      ctx.setLineDash([5, 4])
      line(a, b, '#98ffbd', 2)
      ctx.setLineDash([])
    }
}
