// Film po remoncie. Rzut środków stóp na nawierzchnię w kadrach 2768 i 27.
// Współrzędne w mm modelu 320. Zostawiamy miejsca na czopy i naroża hali.
const measuredPiers = {
  L1:[surveyPiers.L1[0],[20.65,6.9,11.3],[47.6,6.9,3.8],surveyPiers.L1[3]],
  L2:[surveyPiers.L2[0],[21.4,6.9,10],[34.1,6.9,10.4],[47.25,6.9,9.9],[59.6,6.9,4.7],surveyPiers.L2[5]],
  L5:[surveyPiers.L5[0],[72.35,6.9,12.7],[83.85,6.9,4.3],surveyPiers.L5[3]],
  P1:[[241.35,10,9.9],[259.6,6.9,7.5],[272.85,6.9,3.8],[283.75,6.9,4.7],[296.95,6.9,5.2],surveyPiers.P1[5]],
  P2:[surveyPiers.P2[0],[259.65,6.9,4.7],[271,6.9,4.3],[282.9,6.9,4.3],[295.35,6.9,3.8],surveyPiers.P2[5]],
  P4:[[58.36,16.28,17,surveyPiers.P4[0][3]],surveyPiers.P4[1],[97.65,11.2,8.5,surveyPiers.P4[2][3]]]
}

// Ta sama oś co w EF. Wypust jest częścią obwodu dolnej płyty.
// Zachowujemy szeroką nasadę i fazowany koniec bez drobnych wyszczerbień EF.
function dividerSupport(){
  const mid=344*320/680
  // Odległość od drogi, wysunięcie w lewo i w prawo od osi, w mm.
  const levels=[
    [70.36,5.75,5.6],[72.35,4.6,4.45],[79,4.6,4.45],
    [81.4,6.6,6.15],[83.5,8.15,7.55],[87.85,8.15,7.55],
    [90.4,6.95,6.6],[93.7,6.6,6.25],[97.4,5.85,5.2],
    [102,5.85,5.2],[105.2,5.15,4.9],[114.3,5.15,4.9],
    [116.2,4.6,4.15],[118.5,3.05,2.2]
  ]
  return levels.map(([y,,r])=>[mid+r,y]).concat(levels.reverse().map(([y,l])=>[mid-l,y]))
}
// Rzut NID 45265, arkusz 5, i szkic 45275, arkusz 2 (odwrócony o 180°).
// Dziób leży w osi EF. Brzegi kanału przechodzą za obydwa szczyty.
// Końce z krótkimi powrotami to jeden obrys środkowej płyty.
// Na filmie 2 (2517 i 2548) otwarty wlot sięga ok. 30 mm za szczyty.
function inletBank(side){
  const edge=side>0?183:141
  const path=[[0,145],[.45,156],[.45,175],[.3,182.5],[.8,183],
    [20.7,183],[21.4,182.3],[21.4,178.5],[7.1,178.5],
    [5.65,177.05],[5.65,154.6],[7.75,152.5]]
    .map(([dx,y])=>[edge+side*dx,y])
  return side>0?path.reverse():path
}

// Osie i zakończenia wykopów z kadrów 2768, 2517, 2680 i 690.
// Jeden wielokąt na połączony wykop. Bez przecinających się linii cięcia.
function channelCuts(base,trace){
  // Skrzydło W. Dłuższy kraniec poprzeczny za drugim ramieniem.
  trace(base,[[88.9,55.55],[122.8,55.55],[122.8,47.55],[126.25,47.55],
    [126.25,104.1],[122.8,104.1],[122.8,99.1],[89.2,99.1],[89.2,93.15],
    [122.8,93.15],[122.8,61.05],[88.9,61.05]])
  // Skrzydło V. Wspólny kanał, poszerzona komora i wąska końcówka.
  // Wewnętrzny brzeg nie wchodzi pod mur ani w jego wpusty.
  trace(base,[[195.75,13.7],[199.45,13.7],[199.45,15.4],[239.2,15.4],
    [239.2,20.3],[199.45,20.3],[199.45,55.6],[240.65,55.6],
    [240.65,60.05],[199.45,60.05],[199.45,99.9],[196.1,99.9],
    [196.1,86.55],[190.55,86.55],[190.55,51.25],[195.75,51.25]])
  // Kwadratowe pole między C i D. Bez dawnego otworu w przedpolu D.
  trace(base,rect(154.85,34.1,14.05,11.1))
  // Obie komory po bokach trzonu kończą się tuż przy belce poprzecznej.
  trace(base,rect(139.45,52.85,16.3,13.2))
  trace(base,rect(167.85,52.85,16.5,13.2))
  trace(base,rect(114,69.65,5.45,5.8))
}

function channelStones(base,rim){
  const row=(x,y,n,t=1.35)=>rim(base,x,y,n,false,t,y)
  const col=(x,y,n,t=1.35)=>rim(base,x,y,n,true,t,x)
  // Krótkie boki ciosów kończą się przed skrzyżowaniami koryt.
  for(const [x,y,w] of [[88.8,53.66,33.6],[89,61.52,33.25],[89.15,91.3,33.2],
    [89,99.62,33.3],[200.05,53.78,40.45],[200.05,60.6,40.6],
    [200.05,13.51,39.25],[200.05,20.86,39.25],
    [114,67.95,6.3],[113.7,75.9,6.5]])row(x,y,w,1.25)
  col(126.8,48,55.55,1.68)
  col(112.1,69.15,7)
  col(86.97,55.15,6.35,1.42)
  col(87.2,92.9,6.7,1.42)
  col(193.75,14.1,35.04,1.5)
  col(199.97,22.64,30.75,1.52)
  col(199.97,62.38,37.5,1.57)
  col(194.15,87.05,12.85,1.4)
  row(190.7,49.46,4.32,1.24)
  row(190.7,87.1,3.1,1.24)
  row(196.05,100.34,3.44,1.45)
  for(const [l,r] of [[139.45,155.75],[167.85,184.35]]){
    row(l,50.7,r-l,1.61)
    col(l<150?137.55:184.84,52.87,12.8,1.32)
  }
  col(152.85,34.22,10.94,1.45)
  col(169.4,34.22,10.94,1.45)
  // Pierzeje wlotu i końcowe poprzeczne bloki, poza wpustami szczytów.
  for(const x of [136.1,184.02])col(x,153.3,24.8,3.62)
  row(120.33,179,19.59,3.43)
  row(184.08,179,19.59,3.43)
  col(137.75,71.25,72.95,2.52)
  col(183.65,71.25,72.95,2.42)
}

function measuredFloors(base,west,trace,border){
  if(base.frameChannels)channelCuts(base,trace)
  else{
    // Krawędzie wykopów i uskok w górnym dziedzińcu, ujęcia 690, 2548, 2768.
    trace(base,[[88.9,55.55],[122.8,55.55],[122.8,47.55],[126.25,47.55],
      [126.25,104.1],[122.8,104.1],[122.8,99.1],[89.2,99.1],[89.2,93.15],
      [122.8,93.15],[122.8,61.05],[88.9,61.05]])
    trace(base,rect(196,55.6,44.65,4.45))
    trace(base,rect(195.6,15.4,43.6,4.9))
    trace(base,rect(142,36.5,40,5.5))
    if(!base.frameSupport)trace(base,rect(142,14,40,11))
    trace(base,rect(142,53,11.5,11))
    trace(base,rect(170,53,11.5,11))
    trace(base,[[114,69.65],[119.45,69.65],[119.45,75.45],[114,75.45]])
  }
  // Pasy ciosów z przesuniętymi spoinami i ukruszonymi narożami.
  function rim(a,x,y,length,vertical=false,thick=1.35,phase=0){
    const count=Math.max(2,Math.round(length/3.35))
    const pt=(u,v)=>vertical?[x+v,y+u]:[x+u,y+v]
    let start=0
    for(let i=0;i<count;i++){
      const end=(i+1)*length/count+(i===count-1?0:.46*Math.sin((i+phase)*2.34))
      const l=start+.12,r=end-.12,t=thick-.11*Math.cos((i+phase)*4.7)
      trace(a,[pt(l,.04),pt(r-.14,0),pt(r,t-.32),pt(r-.33,t),pt(l+.09,t-.07)],true)
      start=end
    }
  }
  if(base.frameChannels)channelStones(base,rim)
  else{
    for(const [x,y,w] of [[88.8,53.66,33.6],[89,61.52,33.25],[89.15,91.3,33.2],[89,99.62,33.3],
      [196.2,53.78,44.3],[196.1,60.6,44.45],[195.7,13.43,43.5],[195.75,20.86,43.5],
      [114,67.95,6.3],[113.7,75.9,6.5],...(base.frameSupport?[]:[[141.1,25.6,41.7]]),
      [141,42.5,41.7]])rim(base,x,y,w,false,1.25,y)
    rim(base,126.8,48,55.55,true,1.68)
    rim(base,112.1,69.15,7,true)
    rim(base,193.8,21,39.2,true,1.45)
    if(base.frameSupport){
      // Płyta pod ścianą V jest pełna. Ślad odnogi zaczyna się pod licem muru.
      // Pojedynczy zamknięty kontur na warstwie graweru, bez wycinania szczeliny.
      trace(base,[[189.3,79.7],[193.9,79.7],[193.9,84.4],[199.9,84.4],
        [199.9,100],[196.1,100],[196.1,99.8],[199.7,99.8],[199.7,84.6],
        [193.7,84.6],[193.7,79.9],[189.3,79.9]],true)
      rim(base,200.3,84.5,15.4,true,1.58)
    }else{
      rim(base,200.3,81.7,18.3,true,1.58)
      rim(base,190.45,89.05,10.2,true,1.36)
      rim(base,190.35,78,4.9)
    }
    rim(base,197.2,62.35,4.9,true)
    rim(base,198.8,66.1,3.5)
    rim(base,201.15,62.5,3.35,true,1.1)
  }
  // Na końcu zachodniej hali (3934) widać zwężenie i kolisty ślad
  // po stronie krótkiego muru, a po przeciwnej stronie podłużną wnękę.
  const mark=l=>trace(west,l,true)
  mark([[32,58.4],[42.2,58.42],[43.9,59.15],[53.5,59.2],[54.2,58.45],[57.5,58.6],
    [57.35,65.9],[53.6,66.15],[53.3,65.5],[43.1,65.6],[41.65,66.35],[32.4,66.2]])
  rim(west,32.8,59,9.4,false,.94)
  rim(west,33.2,64.9,8.85,false,.87)
  rim(west,32.7,60.27,4.26,true,1)
  rim(west,54.89,59.36,5.65,true,1.7)
  rim(west,43.6,59.64,10.65,false,1.05)
  rim(west,43.65,64.15,10.25,false,.94,2)
  for(const r of [2.28,1.74])mark(Array.from({length:40},(_,i)=>
    [38.38+r*Math.cos(i*Math.PI/20),62.34+r*Math.sin(i*Math.PI/20)]))
  mark([[44,61.25],[53.4,61.35],[53.6,63.7],[48,63.46],[46.3,63.1],[44.25,63.15]])
  mark([[41.3,60.4],[42.6,60.44],[42.84,64.3],[41.3,64.6]])
  if(!base.frameSupport)for(const x of [140,182.5])border(base,x,14,1.35,11)
}

// Szerokości obu brzegów mierzone osobno. Poziomy od belki do końca
// rozdzielacza korzystają z tych samych rzędnych co grawer.
const dividerProfile=[
  [0,-10,10],[13,-10,10],[21,-9.6,9.1],[30.5,-9.6,9.1],[39.5,-6.7,6.2],
  [48,-6.65,6.4],[55,-6.1,6.6],[61,-7.2,7.4],[64,-10.9,10.1],
  [69,-10.9,10.6],[69.8,-14.5,13.15],[74.1,-14.5,13.15],[75.2,-11.8,10.5],
  [80,-12.1,11.35],[82.2,-10.8,10.4],[86,-10.85,10.9],[88,-9.45,10.4],
  [96.4,-9.4,8.1],[104,-9.2,8.35],[106.5,-7.95,7.85],[114,-7.75,7.85],
  [115.6,-8.25,7.2],[124,-8.15,6.9],[125.5,-7.45,7.5],[132,-7.2,7.5],
  [135,-5.95,5.65],[139,-4.8,3.1]
]
function measuredDivider(w,lift){
  const k=320/680
  function bank(j){
    const pts=[]
    for(const [v,a,b] of dividerProfile){
      const x=j<0?a:b,y=v===0?0:lift+v*k
      if(v===39.5)pts.push([j*w/2,y])
      pts.push([x*k,y])
      if(v===30.5)pts.push([j*w/2,y])
    }
    return pts
  }
  return bank(1).concat(bank(-1).reverse())
}

// Lico ściany przy kanale. Pod niskimi odcinkami zachowany jest pas
// konstrukcyjny 3,2 mm. Punkty poniżej korony, w tym łuki, są bez zmian.
function measuredCrown(o,k){
  if(!['W','V','C'].includes(o.frameCode))return
  const w=o.w/k
  const end=o.points.findIndex(([x,y])=>x>99.99&&y<.01)
  if(end<0)return
  const top={
    V:[[w,18],[306,17.4],[303,14.4],[302.4,6.9],[288.6,6.9],[288.6,17.6],[279.4,17.6],
      [279.4,7],[263.3,7],[263.3,26.8],[253.3,26.8],[253.3,7],[237,7],[235.6,18],
      [223.8,18],[221.6,15.2],[207,14.4],[205,8.2],[199,8.2],[198,11.4],[192,11.4],
      [189,9.3],[184,9],[182,9.8],[169,10.4],[165,9.55],[157,10.5],[152,12.6],
      [150.4,17.25],[132,17.55],[127,18.3],[114,18],[111,20.2],[109,38.1],
      [104,39],[94,38.35],[91,38.85],[77,38],[53,37],[45,37.4],[40,34],[35,26],
      [33,8],[25,8],[24,18.4],[19,19.5],[10,19],[8,21],[0,21]],
    W:[[w,38],[291.1,37.3],[284,37.55],[267,38],[260,37.35],[246,37.6],
      [235,37],[207,37.2],[202.6,37.5],[199,37.2],[196.3,35.6],[194,32.2],
      [192.2,31.5],[190.2,27],[186.8,15.5],[185.5,9],[183.1,8.6],[181,7.8],
      [173,7.65],[171,9.4],[161,9.1],[156,11],[151,10.6],[146,13.4],[142.6,17.6],
      [111.7,17.6],[108.8,20],[97.8,20],[96.8,31],[95.8,39],[79.9,38],[55,39],
      [44,38],[25.1,39],[7.2,38],[3.2,39],[0,39]],
    C:[[w,39],[101,38.8],[97,38],[92,38.4],[89,38.1],[81,38.4],[72,37.9],
      [68,38.25],[62,38],[55,39],[47,38.8],[38,38],[27,38.15],[22,38.6],[16,38.4],
      [11,39],[7,38.55],[0,39]]
  }[o.frameCode]
  o.points=o.points.slice(0,end+1).concat(top.map(([x,y])=>[x*100/w,y*k*100/o.h]))
}

// Środkowy kanał, kadry 1715, 1845 i 3934. Gniazdo i szczerby są
// grawerowane. Ani szczelina, ani spękanie płyty nie rozcinają sklejki.
function measuredStones(mid,stroke){
  const stone=pts=>stroke(pts.map(([x,y])=>[x+mid,y]))
  const rows=[
    [.85,7.5,8.9,9,[-3,4]],[7.5,15,8.6,8.8,[1.6]],[15,21,8.8,8.3,[-4,3.8]],
    [21,29.9,8.7,8.3,[-2]],[30,35,8.4,8.1,[2.8]],[35,39.6,8.3,8.3,[-2.65]],
    [39.6,47.7,5.9,5.45,[1.3]],[47.7,54,5.4,5.9,[-.8]],[54,61,5.5,5.8,[]],
    [61,65,6.4,6.5,[2.2]],[65,69.8,10,9.4,[-3.1,3.3]],
    [69.8,74.1,13.7,12.45,[-8.75,-1.7,5.2,9.4]],[74.1,80,10.9,9.85,[-6.1,3.7]],
    [80,85.5,10,9.75,[-3.9,1.3,6.2]],[85.5,90.4,8.65,8.3,[-5,4.7]],
    [90.4,95.3,8.7,7.65,[-4.8,5.25]],[95.3,104.7,8.2,7.6,[-4.4,4.5]],
    [104.7,109.3,7.3,7.15,[-3,3]],[109.3,116.6,7.05,6.5,[-3,2.4]],
    [116.6,125.3,7.1,6.3,[-.25]],[125.3,132,6.55,6.7,[]]
  ]
  for(const [b,t,l,r,splits] of rows){
    const cuts=[-l,...splits,r]
    for(let i=1;i<cuts.length;i++){
      if(b===95.3&&i===2)continue
      const x=cuts[i-1]+.27,y=cuts[i]-.24
      const s=.45+.21*Math.sin(b+i)
      stone([[x+.15,b+.27],[y-.4,b+.39],[y,b+1.23],[y-.09,t-.8],[y-s,t-.34],
        [x+.35,t-.28],[x,t-1.08],[x+.11,(t+b)/2]])
    }
  }
  stone([[-3.55,95.68],[3.97,95.75],[3.88,98.74],[1.3,99],[-3.8,98.65]])
  stone([[-3.85,99.5],[3.9,99.78],[3.5,104.2],[-3.25,104.12],[-3.93,103.3]])
  stone([[-5.95,132.45],[6.38,132.46],[4.92,134.84],[2.43,138.3],[-4.2,138.28],[-5.13,135.2]])
  stone([[-2.39,110.36],[-.65,111.42],[.38,113.32],[1.6,114.33],[1.67,115.05],[.02,113.66],[-1.09,111.87]])
  stone([[-2.9,96.32],[3.17,96.28],[2.91,98.03],[-3.14,97.9]])
}

// Widoczne w zbliżeniu 1187 przesunięcie spoin między rzędami cegieł.
// Szerokość szczelin dopasowana do skali makiety.
function firedBricks(x,z,r,stroke){
  const count=r<8?19:23
  for(let i=0;i<count;i++){
    const a=(i+.095)*Math.PI/count,b=(i+.905)*Math.PI/count
    const outer=r+3.65+(i===Math.floor(count/2)?.45:0)
    const rings=i%4===1||i%4===2?[[r+.52,outer]]:[[r+.52,r+1.85],[r+2.32,outer]]
    for(const [l,h] of rings)stroke([[a,l],[a,h],[(a+b)/2,h],[b,h],[b,l],[(a+b)/2,l]]
      .map(([u,d])=>[x+d*Math.cos(u),z+d*Math.sin(u)]))
  }
}

function measuredMasonry(code,width,height,decor,noise,stroke){
  const {arches,eye,remnant}=decor
  // Duże ciosy narożne widoczne na kadrze 923. Zazębiają się z drobniejszym
  // wątkiem. Łuki, ościeża, okulus i uskok szczytu mają własne granice.
  const corners={A1:[28.5,39.3],R1:[40.5,22],B1:[0,39],C:[38,38],W:[0,0],V:[20,0]}[code]||[0,0]
  const quoins=[]
  for(const [side,h] of corners.entries()){
    if(!h)continue
    const rows=Math.round(h/4.5)
    for(let j=0;j<rows;j++){
      const b=j*h/rows+.4,t=(j+1)*h/rows-.18,w=j%2?7.2:5.25
      const l=side?width-w:.54,r=side?width-.54:w
      quoins.push([l,r,b,t])
      stroke([[l+.06,b],[r-.09,b+.05],[r,t-.33],[r-.28,t],[l+.11,t-.04]])
    }
  }
  // Rozstaw pionowych zagłębień od strony dziedzińca jest szacowany (450, 507).
  const niches=code==='A1'?[[36.5,33.6,2.35,4.2],[88.65,34.1,2.1,7.8],[93.5,34.1,2.2,7.4]]:[]
  for(const [x,y,w,h] of niches){
    stroke([[x,y],[x+w,y],[x+w,y+h-.75],[x+w*.57,y+h],[x+.2,y+h-.46]])
    stroke(rect(x+.61,y+.65,w-1.17,h-1.72))
  }
  let y=.52
  while(y<height-.9){
    const h=y<3?3.7:1.75+noise()*1.64,t=Math.min(y+h-.47,height-.55)
    if(t-y<.95)break
    let spans=[[.52,width-.52]]
    function skip(a,b){
      spans=spans.flatMap(([l,r])=>a>=r||b<=l?[[l,r]]:[[l,a],[b,r]].filter(([u,v])=>v-u>1.36))
    }
    for(const [l,r,b,z] of quoins)if(y<z+.4&&t>b-.4)skip(l-.5,r+.5)
    for(const [x,b,w,z] of niches)if(y<b+z+.5&&t>b-.5)skip(x-.55,x+w+.55)
    if(remnant&&t>43.6)skip(0,34)
    if(eye){
      const [x,z,r]=eye,dy=Math.max(0,z-t,y-z)
      if(dy<r+5.88){
        const d=Math.sqrt((r+5.88)**2-dy*dy)
        skip(x-d,x+d)
      }
    }
    for(const [x,z,r] of arches){
      if(y<z+.35)skip(x-r-7.1,x+r+7.1)
      else if(y<z+r+4.65){
        const d=Math.sqrt((r+4.65)**2-(y-z)**2)
        skip(x-d,x+d)
      }
    }
    for(const [a,b] of spans){
      let l=a
      while(l<b-1.35){
        let r=l+2.45+noise()*5.85
        if(b-r<2.1)r=b
        const w=r-l,m=(t+y)*.5
        stroke([[l+.31,y+.13],[l+w*.6,y],[r-.24,y+.12],[r,m-.2],
          [r-.18,t-.22],[r-.52,t],[l+w*.36,t-.19*noise()],[l+.11,t-.13],[l,m+.18]])
        l=r+.48
      }
    }
    y+=h
  }
  // Całkowicie zamurowane przęsło od drogi.
  if(code==='W'){
    const [x,z,r]=arches[5]
    for(let j=0;j<4;j++){
      const b=18.07+j*2.08,t=b+1.59
      const d=Math.sqrt((r-.32)**2-(t-z)**2)
      const cuts=[-d,j%2?-1.5:1.4,d]
      for(let i=1;i<cuts.length;i++)stroke(rect(x+cuts[i-1]+.26,b,cuts[i]-cuts[i-1]-.52,t-b))
    }
  }
}
