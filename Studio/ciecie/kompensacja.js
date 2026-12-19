// Sprawdzamy współrzędne, które trafią do SVG, już po przesunięciu narożników.
function compensatedSheet(items,width,height,cutWidth) {
  const sheets=[]
  const result=items.map(poly=>poly.map((line,i)=>
    offsetLoop(line,(i?-1:1)*cutWidth/2).map(pt=>pt.map(round5))))
  for(const poly of result){
    const boxes=poly.map(r=>limits([r]))
    for(const [j,ring] of poly.entries()){
      const box=boxes[j]
      if(box.l<0||box.b<0||box.r>width+1e-7||box.t>height+1e-7)
        throw Error('Po kompensacji ścieżka wychodzi poza arkusz. Zwiększ odstęp i dopasuj arkusz.')
      if (j && (!inside(ring[0],poly[0]) || collide(ring,poly[0])))
        throw Error('Po kompensacji otwór wychodzi poza obrys.')
      for(let k=1;k<j;k++){
        if (separation(box,boxes[k])>0)continue
        if (collide(ring,poly[k])||inside(ring[0],poly[k])||inside(poly[k][0],ring))
          throw Error('Kompensacja powoduje nakładanie się otworów.')
      }
    }
    const inWood=(pt,paths)=>inside(pt,paths[0])&&!paths.slice(1).some(l=>inside(pt,l))
    for(const prev of sheets){
      if(separation(boxes[0],prev.boxes[0])>0)continue
      if(inWood(poly[0][0],prev.poly)||inWood(prev.poly[0][0],poly)||
        poly.some((l,j)=>prev.poly.some((r,k)=>separation(boxes[j],prev.boxes[k])<=0&&collide(l,r))))
        throw Error('Kompensacja powoduje kolizję części. Zwiększ odstęp na arkuszu.')
    }
    sheets.push({poly,boxes})
  }
  return result
}
function cuttingPaths(items){
  if(!p.compensate||p.shared||!kerf())return items
  if(p.gap<=kerf())throw Error('Zwiększ odstęp między częściami powyżej szerokości rzazu.')
  return compensatedSheet(items,p.bw,p.bh,kerf())
}
function cutSequence(nested) {
  return nested
    ? 'Najpierw niebieski grawer. Czerwone ścieżki tnij od środka, w tym obrysy małych części przed otaczającymi je otworami. Na końcu czarne obrysy.'
    : 'Najpierw niebieski grawer, później czerwone otwory, na końcu czarne obrysy.'
}
