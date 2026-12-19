// Film 2. Stopy podpór, a nie końce ich cieni. Pozycje w mm makiety 320.
// Kolejność pól w wierszu: środek, szerokość, wysokość, opcjonalny profil korony.
// L1/L2 i P1/P2 mierzone wzdłuż X, powroty wzdłuż Y.
const surveyPiers = {
  L1:[[5,10,8.5],[21,6.9,11.3],[49,6.9,3.8],[80.5,10,9]],
  L2:[[5,10,8.5],[23,6.9,10],[36,6.9,10.4],[49,6.9,9.9],[62,6.9,4.7],[84.25,10,8.5]],
  L3:[[113,10.294,8.6],[122.5,6.9,4.7],[132.8,6.9,4.3],[141.65,9,13.65,[4,6,11,13.65]]],
  L4:[[7.1,14.2,10.8,[10.8,9.5,9.9,10.8]],[22.3,6.9,6.6],[41.35,10.3,8.5,[8,8.4,8.5]]],
  L5:[[55,11,8.5,[8.5,8.5,8,4.5]],[74,6.9,12.7],[86,6.9,4.3],[99.3,10.846,8.5,[4.6,6,8,8.5]]],
  P1:[[242.35,10,9.9],[261,6.9,7.5],[273.4,6.9,3.8],[284.7,6.9,4.7],[297.5,6.9,5.2],[315,10,17]],
  P2:[[239.55,10,9],[261.5,6.9,4.7],[273.4,6.9,4.3],[284.2,6.9,4.3],[295.1,6.9,3.8],[315,10,8.5]],
  P3:[[113,10.294,8.6],[122.5,6.9,10.8],[132.8,6.9,10.4],[141.65,9,10.5,[4,6,9,10.5]]],
  P4:[[58,17,17,[17,16.3,10,5.2,4]],[81.4,6.9,4.7],[99.853,10,8.5,[7.5,8,8.2,8.5]]]
}
function pierKey(code,index){return code+'-'+(index+1)}
function addSurveyPiers(parts,src){
  const code=src.frameCode
  const row=src.frameArt.measured && measuredPiers[code] || surveyPiers[code]
  row.forEach(([center,w,h,top],j)=>{
    // Styk do lica sąsiedniej ścianki, bez zaokrąglania współrzędnych.
    let start=center-w/2
    const offsetP2=src.frameArt.measured?1.6:0
    const offsetL2=src.frameArt.measured?-.77:.13
    if(code==='L3'||code==='P3'){
      if(!j){start=226*320/680+1.5-(code==='L3'?offsetL2:offsetP2); w=118.147-start}
      if(j===3)w=324*320/680-6.32-start
    }
    if(code==='L5'&&j===3)w=226*320/680-1.5-offsetL2-start
    if(code==='P4'&&j===2)w=226*320/680-1.5-start-offsetP2
    const cap=Math.min(1.45,h*.24)
    if(w>=9 && !top)top=[h,h,h]
    const points=top
      ? [[0,0],[w,0],...top.map((z,i)=>[i*w/(top.length-1),z]).reverse()]
      : [[w-.56,0],[w-.56,h-cap],[w-.22,h-cap],[w-.22,h-.18],[w-.4,h],
         [.4,h],[.22,h-.18],[.22,h-cap],[.56,h-cap],[.56,0]]

    const o=customPanel(pierKey(code,j)+' • '+(top?'Relikt muru':'Filar'),
      points,src.r===90?src.x:start+(top?0:.22),src.r===90?start+(top?0:.22):src.y,3,src.r)
    Object.assign(o,{frameCode:pierKey(code,j),framePost:true,auto:false,
      frameArt:{arches:[],reverse:src.frameArt.reverse,post:true,measured:src.frameArt.measured,cap:top?0:cap,detail:true}})
    parts.push(o)
  })
}
// Numery skrajnych podpór zachowują pary wcześniejszych rzędów.
function surveyTabs(byCode){
  const entries=[]
  let next=38, original=1
  for(const [code,tabs] of Object.entries(frameJoints)){
    const row=surveyPiers[code]
    if(!row) entries.push([code,tabs.map(([x,w],i)=>[x,w,original+i])])
    else row.forEach((post,j)=>{
      const key=pierKey(code,j),o=byCode.get(key)
      const n=j===0?original:j===row.length-1?original+1:next++
      const width=(o?.w||0)/(o?.frameScale||1)
      const clearance=key==='L3-1' && o?.frameArt?.measured ? .5 : 0
      const center=width/2+clearance+(width<7?.75:0)-(j===3 && (code==='L3'||code==='P3')?.65:0)
      entries.push([key,[[center,3.4,n]]])
    })
    original+=tabs.length
  }
  return entries
}

// Rozdzielacz w ujęciach 1845 i 2768. Nieregularna korona, gniazdo
// w kamieniu i spękana płyta tuż przed ściętym końcem.
function dividerStones(mid,stroke){
  function stone(pts){stroke(pts.map(([x,y])=>[mid+x,y]))}
  const courses=[
    [1,8,8.6,8.4,1.8],[8,15,8.4,8,-2.6],[15,22,8,7.6,0],
    [22,30,7.6,7.5,2.1],[30,39,7.5,5.2,-1.3],[39,46,5.2,5.4,0],
    [46,53,5.4,5.1,1.2],[53,59,5.1,5.1,-1.4],[59,66,5.1,8.2,0],
    [66,73,8.2,9,-2],[73,80,9,8.8,3.8],[80,86,8.8,7.6,-2.2],
    [86,93,7.6,6.6,0],[93,101,6.6,6.3,1.7],[101,109,6.3,6.2,0],
    [109,117,6.2,5.2,-1.4],[117,124,5.2,5.1,0],[124,130,5.1,4.4,1.8],
    [130,135,4.4,3.2,0],[135,139,3.2,2.7,0]
  ]
  for(const [b,t,l,r,s] of courses){
    const cuts=s?[-l,s,l]:[-l,l], ends=s?[-r,s+.45,r]:[-r,r]
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1]+.28,c=cuts[i]-.24,d=ends[i]-.22,e=ends[i-1]+.21
      stone([[a+.36,b+.28],[c,b+.48],[d,t-1.1],[d-.55,t-.36],[e,t-.23],[a,(b+t)/2]])
    }
  }
  stone([[-3,88],[2.6,88.4],[2.3,90.8],[-3.4,90.4]])
  stone([[-4.5,102],[-1,105],[.2,104],[4.4,107.8],[.2,104.6],[-1.2,105.6]])
  for(const x of [-7,6])stone([[x,75],[x+1,75.2],[x+.8,77],[x-.2,77.4]])
}

// Klatki 1995 i 4211. Wspólny filar dwóch arkad ma jeden układ
// ciosów i jedną głowicę. Nie nakładamy dwóch zestawów spoin.
function arcadeJambs(arches,stroke,measured=false){
  const shared=measured?12.85:10
  const sorted=arches.slice().sort((a,b)=>a[0]-b[0])
  const jamb=(l,r,z)=>{
    if(r-l<2)return
    const cap=z-2.6
    for(let i=0;i<5;i++){
      const y=.45+(cap-.45)*i/5,top=y+(cap-.45)/5-.4
      stroke([[l+.38,y],[r-.38,y+.06],[r-.35,top],[l+.38,top-.04]])
    }
    stroke([[l,cap+.06],[r,cap+.06],[r,z-.32],[l,z-.32]])
  }
  sorted.forEach(([x,z,r],i)=>{
    const a=sorted[i-1],b=sorted[i+1],l=x-r-.4,t=x+r+.4
    if(!a||l-a[0]-a[2]>shared)jamb(l-6.2,l,z)
    if(b&&b[0]-b[2]-t<=shared)jamb(t,b[0]-b[2]-.4,Math.min(z,b[1]))
    else jamb(t,t+6.2,z)
  })
}
