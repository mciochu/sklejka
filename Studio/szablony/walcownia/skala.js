// Punkty referencyjne ramek są zapisane dla szerokości 320 mm.
// Zmiana skali musi objąć także grawer, położenie złączy i znaczniki.
function scaleFrameDetails(o,k,thicknessDelta=0){
  if(!o.frameCode)return
  o.frameScale=(o.frameScale||1)*k
  if(o.frameArt){
    for(const key of ['lift','cap'])if(o.frameArt[key])o.frameArt[key]*=k
  }
  // Zachowaj osie murów i osiowość wpustów przy stałej grubości.
  const dx=o.r===90?-thicknessDelta/2:0
  const dy=o.r===0?thicknessDelta/2:0
  o.x+=dx
  o.y+=dy
  if(o.frameHome){
    const [x,y,w,h,r]=o.frameHome
    o.frameHome=[x*k+dx,y*k+dy,w*k,h*k,r]
  }
}

function resizeFrame(src,k){
  const dst=structuredClone(src), delta=src.t*(1-k)
  dst.w*=k
  dst.d*=k
  dst.h=(src.h-src.t)*k+src.t
  for(const o of dst.parts){
    if(o.frameSpare)throw Error('Usuń kopię zapasową, przeskaluj makietę i utwórz nową kopię do cięcia.')
    const w=o.w*k,h=o.h*k
    if(Math.min(w,h)<3)throw Error('Ta skala da część węższą niż 3 mm. Użyj miniatury do podglądu.')
    adjustHoles(o,w,h)
    o.w=w;o.h=h;o.x*=k;o.y*=k;o.z*=k
    if(o.frameCode&&!o.frameFloor)o.z+=delta
    if(o.radius)o.radius*=k
    scaleFrameDetails(o,k,delta)
  }
  return dst
}
