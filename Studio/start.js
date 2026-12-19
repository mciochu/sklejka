window.onresize = () => {
  view = null
  draw()
}
init()
if (typeof location !== 'undefined' && location.hash === '#rama') newFrame()
else if (typeof location !== 'undefined' && location.hash === '#podzial') {
  // Skrót uruchamia nowy projekt. Wybór szablonu w edytorze zachowuje arkusz użytkownika.
  p.bw = 300
  p.bh = 220
  newDividedMill()
}
else if (typeof location !== 'undefined' && location.hash === '#podparcie') newFrame(true,true,true,false)
else if (typeof location !== 'undefined' && location.hash === '#przelot') newFrame(true,true,false)
else if (typeof location !== 'undefined' && location.hash === '#detale') newFrame(true,false)
else nietNew()
hist.length = 0
$('startup').remove()
