const frameJoints = {
  W:[[18,5],[132,8]], V:[[10,5],[131,8]], C:[[4.9,4.2],[46.9,4.4]], D:[[7,5],[41,8]],
  L1:[[17,5],[116,8]], L2:[[21,5],[112,8]], L3:[[7,5],[26,8]], L4:[[8,5],[32,8]], L5:[[10,5],[36,8]],
  P1:[[19,5],[110,8]], P2:[[23,5],[106,8]], P3:[[8,5],[27,8]], P4:[[11,5],[37,8]],
  S:[[9,5],[35,8]], A1:[[7,5],[54,8]], R1:[[6,5],[53,8]], B1:[[30.25,3.6],[37.55,4]]
}
// Film 2, klatki 27, 2548, 2680 i 2768. Jasna nawierzchnia pozostaje
// w materiale. Granice pól i przebieg wykopów są przybliżone.
function millFloors(detail,measured,supported,channels) {
  function seam(x, sign) {
    return [[0,43],[0,59],[6,57],[6,69],[0,67],[0,85],[6,83],[6,96],[0,94],[0,112]]
      .map(([u,y]) => [x + sign*u*(measured&&sign>0 ? .54 : detail ? .78 : 1),y])
  }
  const left = seam(70,-1), right = seam(253,1)
  function floor(code,name,points) {
    const m = limits([points])
    const a = customPanel(name,points,m.l,m.b,0,'Płasko')
    return Object.assign(a,{frameCode:code,frameFloor:true,auto:false})
  }
  const base = floor('base','Środek • komora i dziedzińce',[
    ...left.slice().reverse(),[75,43],[75,2],[77,0],[86,0],[86,3],[96,3],[96,0],
    [192,0],[194,2],[194,10],[241,10],[244,13],[244,43],...right,
    [245,112],[245,141],[247,141],[247,150],[244,152.5],
    ...(channels?inletBank(1):[[182,152.5],[182,145],[183,145]]),
    ...(measured&&!supported?[[183,88.45],[196.1,88.45],[196.1,99.9],[199.8,99.9],[199.8,84.5],[193.8,84.5],[193.8,79.8],[183,79.8]]:[]),
    [183,70.36],...(supported?dividerSupport():[]),[141,70.36],
    ...(channels?inletBank(-1):[[141,145],[143,145],[143,152.5]]),[78,152.5],[77,151],[77,143],[79,143],[79,112]
  ])
  const west = floor('west','36 • pole zachodnie',[
    [0,45],[2,43],...left,...(measured?[[1.65,112],[0,110.35]]:[[7,112],[7,111],[0,111]])
  ])
  const east = floor('east','37 • pole wschodnie',[
    ...right.slice().reverse(),...(measured?[[258,43],[261,43.6],[308,43.6],[310,43],[318,43],[320,45],[320,107.8],[317.9,109.9],[259,109.9],[256,112]]:[[312,43],[312,42],[318,42],[320,44],[320,110],[318,112]])
  ])
  function trace(a,points,engrave=false) {
    a.holes.push({type:'Prostokąt',engrave,x:a.w/2,y:a.h/2,size:a.w,height:a.h,
      points:points.map(([x,y])=>[(x-a.x)/a.w-.5,(y-a.y)/a.h-.5])})
  }
  // Rozgałęziony wykop i dwa niezależne koryta po przeciwnej stronie kanału.
  if(measured) {
    if(supported)base.frameSupport=true
    if(channels)base.frameChannels=true
    measuredFloors(base,west,trace,border)
    return [base,west,east]
  }
  trace(base,[[88,56],[122,56],[122,53.5],[126,53.5],[126,101],[122,101],[122,98],
    [88,98],[88,93],[122,93],[122,61],[88,61]])
  trace(base,rect(196,57,45,5))
  trace(base,rect(196,16,43,4))
  trace(base,rect(142,36.5,40,5.5))
  trace(base,rect(142,14,40,11))
  trace(base,rect(142,53,11.5,11))
  trace(base,rect(170,53,11.5,11))
  // Kamienne obrzeża wykopów oraz krótki fundament na końcu hali.
  function border(a,x,y,w,h) {
    const count=Math.max(1,Math.round(Math.max(w,h)/3.6))
    for(let i=0;i<count;i++) {
      const dx=w>h?w/count:0, dy=w>h?0:h/count
      trace(a,rect(x+i*dx,y+i*dy,(dx||w)-.18,(dy||h)-.18),true)
    }
  }
  for(const y of [54,61.6,91,98.6]) border(base,88,y,33.5,1.5)
  for(const y of [55,62.6,14,20.6]) border(base,196,y,43,1.5)
  border(base,126.6,52,1.6,48)
  border(base,193.8,20,1.6,42)
  border(base,199,64.5,1.6,8)
  trace(base,rect(112,73,6,5))
  border(west,31,60,24,1.6)
  border(west,31,66,24,1.6)
  border(west,31,62,1.6,3.8)
  border(west,53,62,1.6,3.8)
  if(detail){
    // Ślad fundamentu w klatkach 690 i 3934.
    for(const rad of [2.4,1.8]) trace(west,Array.from({length:32},(_,i)=>
      [48+rad*Math.cos(i*Math.PI/16),63.7+rad*Math.sin(i*Math.PI/16)]),true)
    border(west,37,62,1.4,3.8)
    border(base,113,78.5,6.6,1.65)
    border(base,113,71,6.6,1.65)
    border(base,110,72.6,1.6,6)
    border(base,201.3,70.8,6,1.5)
    border(base,206.2,64.5,1.5,6)
    border(base,191,81,3.8,10)
  }
  return [base,west,east]
}

// Zachowaj linię podstawy i czopy. Poszerzamy wyłącznie odsłonięte
// fragmenty koron przy arkadach i przy drodze. Odczyt starych plików
// nie modyfikuje zapisanych punktów.
function reinforceFrame(o){
  if(['P1','L1','P2'].includes(o.frameCode)){
    o.points=o.points.map(([u,v])=>[u,v>0?Math.max(v,325/o.h):v])
    o.frameReinforced=true
    return
  }
  if(!['B1','D','V','S'].includes(o.frameCode))return
  const factor=320/680
  o.points=o.points.map(([u,v])=>{
    let x=u*o.w/100,y=v*o.h/100
    if((o.frameCode==='D'||o.frameCode==='S') && Math.abs(y-6*factor)<.001)y=3.25
    if(o.frameCode==='B1' && x<4.6 && y>11 && y<16 && x>1.5){
      if(x<2.1){x=1.06;y=12.1}
      else if(x<3.2){x=2.16;y=14.32}
      else{x=3.95;y=15.72}
    }
    if(o.frameCode==='B1' && Math.abs(x-2.5*factor)<.001 && y>12)x=.56
    if(o.frameCode==='V' && y>3 && y<13 && x>15 && x<17)x=Math.min(15.48,x)
    return [100*x/o.w,100*y/o.h]
  })
  o.frameReinforced=true
}
function newFrame(detail=true, measured=detail, supported=measured, channels=supported, divided=false){
  const parts=millFloors(detail,measured,supported,channels)
  if(measured)parts[0].frameSurvey=2
  if(detail)parts[0].frameDetail=true
  const k=320/680
  for(const src of flightBuild(320,3)){
    const code=src.ntKey
    if(!frameJoints[code] && code!=='EF') continue
    const a=Object.fromEntries(Object.entries(src).filter(([key])=>!key.startsWith('nt')))
    Object.assign(a,{frameCode:code,frameArt:src.ntDecor,z:3})
    if(code==='A1'||code==='R1'){
      a.y-=3.32
      a.holes[0].size=7.4
      a.frameArt.eye[2]=3.7/k
    }
    if(code==='B1') a.y+=3.32
    if(detail && code==='L2')a.y-=.13
    if(code==='L5') a.x+=.2
    if(code==='P4') a.x-=.2
    if(code==='W'){
      a.holes[1].x-=1.8
      a.frameArt.arches[4][0]-=1.8/k
      a.y+=.32
    }
    if(['W','V','P3','L3'].includes(code)) a.w-=code==='W'?.64:.32
    if(detail && code==='W'){
      // Klatka 4211. Światło środkowej arkady jest otwarte do ziemi.
      const arches=a.frameArt.arches
      for(const arch of arches.slice(0,3))arch[0]*=a.w/src.w
      for(const [j,h] of a.holes.entries()){
        const center=arches[2][0]+(j?1:-1)*27.5
        h.x=center*k
        h.size=16.8*k
        h.height=9.4*k
        h.y=22.7*k
        const lip=18
        h.points=[[-.5,-.5],...Array.from({length:33},(_,i)=>{
          const angle=i*Math.PI/32
          return [-.5*Math.cos(angle),(19+8.4*Math.sin(angle)-lip)/9.4-.5]
        }),[.5,-.5]]
        arches[j+3]=[center,19,8.4]
      }
    }
    // Powroty dochodzą do rzędów filarów bez dawnych nakładek.
    if(['L5','P4','L3','P3'].includes(code)){a.y-=3;a.w+=3}
    if(['L5','P4','L4'].includes(code))a.w+=3
    if(code==='EF'){
      const find=key=>parts.find(b=>b.frameCode===key)
      const x=find('W').x+3, y=find('C').y
      const w=find('V').x-x
      const shape=measured?measuredDivider(w,src.y-y):channelOutline(w/k-112).map(([u,v])=>[v===139?Math.sign(u)*1.75:u*k,v===0?0:v*k+src.y-y])
      Object.assign(a,customPanel('35 • Próg i rozdzielacz EF',shape,x,y,3,'Płasko'))
      a.frameArt.lift=src.y-y
      a.auto=false
    }
    if(measured){
      if(code==='L2')a.y+=.9
      if(code==='P2')a.y-=1.6
      if(code==='P1')a.y+=.72
      a.frameArt.measured=true
      measuredCrown(a,k)
    }
    if(!detail || !surveyPiers[code])reinforceFrame(a)
    if(detail)a.frameArt.detail=true
    if(detail && surveyPiers[code]) addSurveyPiers(parts,a)
    else parts.push(a)
  }
  const depth=parts[0].h
  if(divided)divideMillPlate(parts)
  for(const a of parts) a.frameHome=[a.x,a.y,a.w,a.h,a.r]
  push()
  studio=true
  restore({...p,kind:'free',niet:undefined,unit:undefined,survey16:undefined,bx:undefined,locks:[],w:320,d:depth,h:36.8824,t:3,g:.08,auto:true,shared:false,parts,bw:divided?p.bw:Math.max(p.bw,210),bh:divided?p.bh:Math.max(p.bh,channels?196:165)})
  nietView(-.24,.76)
}
// Closed, narrow strokes also work with the editor's polygon-based SVG exporter.
function frameDigits(n,x,y,vertical=false){
  const digits=String(n), strokes=[], unit=p.unit||1
  for(let j=0;j<digits.length;j++){
    const dx=(j-(digits.length-1)/2)*1.04
    for(const k of ['012345','12','01643','01623','5612','05623','056432','012','0123456','015623'][digits[j]]){
      const [u,v,w,h]=[[0,.7,.68,.09],[.35,.35,.09,.6],[.35,-.35,.09,.6],[0,-.7,.68,.09],[-.35,-.35,.09,.6],[-.35,.35,.09,.6],[0,0,.68,.09]][k]
      strokes.push(rect(dx+u-w/2,v-h/2,w,h).map(([a,b])=>vertical?[x-b*unit,y+a*unit]:[x+a*unit,y+b*unit]))
    }
  }
  return strokes
}
function frameLinks(){
  const base=p.parts.find(a=>a.frameCode==='base')
  if(!base && !p.parts.some(a=>a.frameCode)) return
  const byCode=new Map(p.parts.map(o=>[o.frameCode,o]))
  function error(a){features.get(a).millError='Rama wymaga kompletu części w pozycji montażowej i sklejki 3 mm.'}
  const split=base?.frameFloor, divided=base?.frameDivided
  const scale=base?.frameScale||1, t=p.t, mid=t/2
  const entries=base?.frameDetail?surveyTabs(byCode):Object.entries(frameJoints)
  if(split && !base.frameHome)return error(base)
  if(!base || base.r!=='Płasko'||base.rz||tilted(base)||Math.abs(t-3*(p.unit||1))>1e-6||p.parts.filter(a=>a.frameCode).length!==(split?entries.length+4+(divided?millSeams.length:0):19))
    return error(base||p.parts.find(a=>a.frameCode))
  const west=byCode.get('west'), east=byCode.get('east')
  if(split){
    if(!west||!east||(divided&&millSeams.some(s=>!byCode.get(s.code)?.frameFloor)))return error(base)
    for(const a of p.parts.filter(a=>a.frameCode)){
      const home=a.frameHome
      if(!home||a.r!==home[4]||a.rz||tilted(a)||Math.abs(a.z-base.z-(a.frameFloor?0:t))>.001||
         [a.x-base.x+base.frameHome[0],a.y-base.y+base.frameHome[1],a.w,a.h].some((v,i)=>Math.abs(v-home[i])>.001))error(a)
    }
    for(const o of p.parts)if(o.frameFloor)features.get(o).numbers=[]
  }
  const f=features.get(base)
  f.numbers=[]
  const seats=divided?p.parts.filter(a=>a.frameFloor).map(o=>[o,outline2.base(o)]):[]
  let n=0
  for(const [code,tabs] of entries){
    const a=byCode.get(code)
    if(!a||![0,90].includes(a.r)||a.rz||tilted(a)||Math.abs(a.z-base.z-t)>.001){error(base);continue}
    const wall=features.get(a)
    wall.numbers=[]
    for(const [u0,w0,id] of tabs){
      const u=u0*scale,w=w0*scale
      const l=u-w/2,r=u+w/2
      if(!customEdges(a,1,0).some(([s,e])=>s<l&&e>r)){error(a);continue}
      wall.bottom.push([l,r])
      const x=raw(a,u,0,mid)[0]-base.x+(base.frameHome?.[0]||0)
      const target=divided?seats.find(([o,line])=>inside(local(o,...raw(a,u,0,mid)),line))?.[0]
        :split && x<70*scale?west:split && x>253*scale?east:base
      if(!target){error(a);continue}
      const floor=features.get(target)
      const map=(v,s)=>local(target,...raw(a,v,0,s))
      floor.slots.push(rect(l-p.g/2,-p.g/2,w+p.g,t+p.g).map(([v,s])=>map(v,s)))
      n=id??(n+1)
      wall.numbers.push(...frameDigits(n,u,-mid))
      floor.numbers.push(...frameDigits(n,...map(l-(a.framePost?1.07:1.6)*scale,mid),a.framePost?a.r!==90:a.r===90))
      links.push({a,b:target,type:'Wpust '+n,line:[raw(a,l,0,mid),raw(a,r,0,mid)]})
    }
  }
  const ef=byCode.get('EF')
  if(!ef)return error(base)
  if(ef.r!=='Płasko'||ef.rz||tilted(ef)||Math.abs(ef.z-base.z-t)>.001)error(ef)
  n=34
  const markY=(split?1.6:4)*scale
  features.get(ef).numbers=frameDigits(++n,ef.w/2,markY)
  f.numbers.push(...frameDigits(n,ef.x-base.x+ef.w/2,ef.y-base.y+markY))
  if(base.frameBanks)bankLinks(byCode)
  else if(split){
    for(const [wing,x,d] of [[west,70*scale,-scale],[east,253*scale,scale]]){
      const y=48*scale
      const mate=divided&&wing===west?byCode.get('courtW'):base
      features.get(mate).numbers.push(...frameDigits(++n,x-d*2-mate.frameHome[0],y-mate.frameHome[1]))
      features.get(wing).numbers.push(...frameDigits(n,x+d*2-wing.frameHome[0],y-wing.frameHome[1]))
      links.push({a:wing,b:mate,type:'Pole '+n,line:[raw(wing,x-wing.frameHome[0],0),raw(wing,x-wing.frameHome[0],wing.h)]})
    }
  }
  if(divided&&!base.frameBanks)millSeamLinks(byCode)
  links.push({a:ef,b:base,type:'Klejenie EF 35',line:[raw(ef,0,16*scale),raw(ef,ef.w,16*scale)]})
}




