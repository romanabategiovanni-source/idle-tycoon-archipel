"use strict"
let panX=0,panY=0,drag=null,suppress=false,waterTime=0
function resetView(){zoom=compact.matches?1.18:1.04;panX=panY=0}
function changeZoom(f,x=cw/2,y=ch/2){
 const next=Math.max(.32,Math.min(4.5,zoom*f)),ratio=next/zoom
 panX=(panX+cw/2-x)*ratio+x-cw/2
 panY=(panY+ch/2-y)*ratio+y-ch/2
 zoom=next
}
$('zoomIn').onclick=()=>changeZoom(1.25)
$('zoomOut').onclick=()=>changeZoom(.8)
$('zoomReset').onclick=()=>{resetView();zoom=overview(solo)}
canvas.addEventListener('wheel',e=>{
 if(e.ctrlKey||innerWidth<761)return
 e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0012),e.offsetX,e.offsetY)
},{passive:false})
const compact=matchMedia('(max-width:760px),(pointer:coarse) and (max-width:1024px)')
const landscape=matchMedia('(orientation:landscape) and (pointer:coarse) and (max-height:600px),(orientation:landscape) and (max-height:500px) and (max-width:960px)')
const fingers=new Map()
function pair(){
 const [a,b]=fingers.values()
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||fingers.size>=2)return
 if(!fingers.size)suppress=false
 else suppress=true
 fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY})
 drag=pair();canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(!fingers.has(e.pointerId))return
 fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY})
 const point=pair(),dx=point.x-drag.x,dy=point.y-drag.y
 if(!suppress&&Math.hypot(dx,dy)<5)return
 suppress=true
 if(point.d&&drag.d)changeZoom(point.d/drag.d,drag.x,drag.y)
 panX+=dx;panY+=dy;drag=point
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
 if(fingers.delete(e.pointerId))drag=pair()
})
window.addEventListener('resize',()=>{fingers.clear();drag=null;resetView()})
function camera(){
 screenScale=(compact.matches?Math.max(.34,Math.min(cw/690,(ch-248)/650)):Math.min(cw/1060,ch/650))*zoom
 let bx=Math.max(0,920*screenScale-cw*.22),by=Math.max(0,680*screenScale-ch*.11)
 panX=Math.max(-bx,Math.min(bx,panX));panY=Math.max(-by,Math.min(by,panY))
 screenX=cw/2-550*screenScale+panX;screenY=ch/2-326*screenScale+panY
}
function shore(t){
 waterTime=t
 const ring=(r,z)=>Array.from({length:160},(_,k)=>{
 let a=k*Math.PI/80,rad=r+.028*Math.sin(a*7)+.017*Math.cos(a*11)+.012*Math.cos(a*17)
 let sign=v=>Math.sign(v)*Math.pow(Math.abs(v),.42)
 return coastPoint(a,rad,z,terrainLevel)
 })
 poly(ring(1.22,-9),'#5fddc63d');poly(ring(1.13,-8),'#76e4cf77')
 poly(ring(1.072+.009*Math.sin(t*1.7),-6),'#a4f3d9aa','#d9fff6a6',2)
 poly(ring(1.028,-6),'#fff2c6','#edffec',4)
 poly(ring(1,-5),'#eec483');poly(ring(1,1),(winter?'#e1f3fc':'#ffdf95'))
 poly(ring(.95,1),(winter?'#f8fdff':'#ffe6a5'))
 for(let j=0;j<90;j++){
 let [x,y]=P(5+5.1*Math.cos(j*2.7),4+4.08*Math.sin(j*2.7),2)
 ellipse(x,y,1+j%4,.6+j%2,j%2?(winter?'#bed8eb':'#f0c77c'):'#fff3c4')
 }
 poly(ring(.81,3),(winter?'#accfe6':'#89c361'),(winter?'#d9edf9':'#c0dc79'),6)
 poly(ring(.785,3),(winter?'#e8f4fc':'#a9d969'))
 for(let j=0;j<120;j++){
 let x=1+(j*61%103)*.078,y=1+(j*47%101)*.06,a=P(x,y,3)
 ellipse(...a,2+j%5,1+j%2,j%3?(winter?'#d3ebf8':'#8bc65b'):(winter?'#fcffff':'#c3e880'))
 }
 for(const [x,y,w,h] of [[-.31,3.54,10,1.42],[3.86,.8,1,6.53],[6.99,.9,.95,6.53],[1.04,4.52,.68,2.7],[1.24,6.7,8.35,.59]]){
 diamond(x-.05,y-.05,w+.1,h+.1,3,(winter?'#a1c4d9':'#d7bb79'))
 diamond(x,y,w,h,4,(winter?'#d3e5ef':'#fae8bb'))
 }
 for(let j=0;j<30;j++){
 let x=.05+j*.32
 for(let y of [3.7,4.36])diamond(x,y,.27,.25,5,j%3?(winter?'#ebf7ff':'#f8deb0'):(winter?'#f8fbff':'#fff1c8'))
 }
 for(const {legs} of walks)for(const {x,y,dx,dy} of legs){
 const pts=[P(x,y,4),P(x+dx,y+dy,4)]
 strokeLine(pts,winter?'#c5dfed':'#dfbe80',18)
 strokeLine(pts,winter?'#f7fdff':'#faeabb',13)
}
seaside(terrainLevel)
coastGardens(terrainLevel)
 dock()
 if(winter){
  diamond(-.94,3.56,1.08,1.68,6,'#effaff')
  diamond(-2.2,4,1.3,.8,6,'#f9fdff')
  iceTrail()
  snowFriend(5.42,.59);snowFriend(6.83,7.53)
  for(let a of [-.9,.05])for(let b of [3.58,5.2])ellipse(...P(a,b,19),6,3,'white')
  fir(ctx,...P(1.05,2.1),1.2,true)
  const [u,v]=P(1.05,2.1)
  parcel(ctx,u-21,v,15,'#cb334a');parcel(ctx,u+7,v+1,12,'#228d89')
 }
 for(let j=0;j<4;j++){
 let a=P(-.9+j*.31,3.56,6)
 strokeLine([a,[a[0],a[1]-11]],'#a16d39',3)
 }
 for(let j=0;j<8;j++){
 let x=1+j*1.08
 shrub(x,.9,.63,j%2);if(j%2)shrub(x+.3,7.23,.7,true)
 }
}
function garden(x,y,i,can){
 let w=footprintWidths[i],mid=x+w*.5
 ellipse(...P(mid,y+.85),52,25,'#4e8d4944')
 for(let k=0;k<8;k++){
 let a=k*2.4+i
 shrub(mid+Math.cos(a)*w*.48,y+.73+Math.sin(a)*.67,.75+.17*(k%3),k%3===0)
 }
 palm(x+.25,y+.46,.82+i%3*.15)
 palm(x+w-.25,y+.3,.7)
 let a=P(mid,y+.86,3)
 strokeLine([a,[a[0],a[1]-29]],'#906336',6)
 round(a[0]-19,a[1]-39,38,33,10,'#825234')
 round(a[0]-19,a[1]-42,38,33,10,can?'#1a9868':'#bd803e','#ffe6ab')
 for(let ang of [0,Math.PI/2]){
 let dx=Math.cos(ang)*8,dy=Math.sin(ang)*8
 strokeLine([[a[0]-dx,a[1]-25-dy],[a[0]+dx,a[1]-25+dy]],'#fff9cd',4)
 }
}
function tourist(x,y,id,t){
 let [a,b]=P(x,y,3),stride=t?Math.sin(t*11+id):0
 let skin=['#a86541','#efb67e','#cb8457','#f7c994'][id%4],shirt=['#d74b45','#168499','#ffa220','#994b95','#39ac7b'][id%5]
 ellipse(a,b+1,8,3,'#31564a44')
 for(let k of [-1,1]){
 let foot=a+k*(2.5+stride*2.5)
 strokeLine([[a+k*2,b-8],[foot,b]],'#274659',3)
 strokeLine([[foot,b],[foot+1.6,b]],'#fffbea',2)
 strokeLine([[a+k*4,b-14],[a+k*6-stride*k*2,b-8]],skin,2.8)
 }
 b-=Math.abs(stride)
 round(a-5,b-17,10,11,3,shirt);round(a-5,b-10,10,1.4,.6,'#fff6ce')
 ellipse(a,b-21,6.8,7,'#533632');ellipse(a,b-20,6.4,6,skin)
 for(let k of [-1,1])ellipse(a+k*2.6,b-20,id%3===1?2:1,1.55,'#263944')
 if(id%2){ellipse(a,b-25,9,2.8,'#da9a42');round(a-5,b-30,10,6,2,'#ffde82');round(a-5,b-26,10,2,1,shirt)}
 else{ellipse(a,b-25,6.8,3.7,shirt);ellipse(a+3,b-24,6,1.6,'#fff6ce')}
}
function resortDetails(i,b){
 const {x,y}=defs[i],w=footprintWidths[i]
 if(b.lv>=3){shrub(x-.12,y+1.42,.82,true);shrub(x+w,y+1.41,.7,true)}
 if(b.lv>=5){
  const [a,c]=P(x+w+.05,y+.33,5)
  strokeLine([[a,c],[a,c-68]],'#78502b',3)
  ellipse(a,c-69,3,3,'#fff2bd')
 }
 if(b.lv>=10){
  const h=[63,59,57,74,114,66][i]
  for(let k=0;k<8;k++){
   let point=P(x+w*k/7,y+1.53,h-18-Math.sin(k*Math.PI/7)*4)
   ellipse(...point,4,4,'#ffb73766');ellipse(...point,2.3,2.3,'#fffabe')
  }
 }
 if(b.manager)tourist(x+.16,y+1.55,9,0)
}
function seaLife(t){
 for(let j=0;j<3;j++){
  const a=1100-((t*32+j*31)%1360),b=93+Math.sin(t*.7+j)*11+j*12,h=Math.sin(t*5+j)*5
  strokeLine([[a-9,b+h],[a-4,b-2],[a,b+2],[a+5,b-2],[a+10,b+h]],'#fff9e2',2.2)
 }
}
let holdingPanel=false,sparks=[]
$('panel').addEventListener('pointerdown',()=>holdingPanel=true)
for(let evt of ['pointerup','pointercancel','blur'])window.addEventListener(evt,()=>holdingPanel=false)
function focusLot(i){
 if(!compact.matches&&zoom<=1){panX=panY=0;return}
 const d=defs[i],v=P(d.x+.9,d.y+.8,30)
 panX=(550-v[0])*screenScale;panY=(326-v[1])*screenScale
}
function pressure(s,i){return port(s).people.some(g=>g.i===i&&g.phase==='queue'&&!g.served&&g.wait>g.patience*.56)}
function updateQuick(s,done){
 let cost=upgradeCost(selected,s),button=$('quick')
 button.style.setProperty("--funds",s.b[selected].lv>=50?"0%":Math.min(100,s.cash*100/cost)+"%")
 button.disabled=done||s.cash<cost||s.b[selected].lv>=50
 button.textContent=s.b[selected].lv>=50?'Niveau maximal':(s.b[selected].lv?'Améliorer':'Ouvrir')+' · '+money(cost)
 const i=defs.findIndex((_,j)=>pressure(s,j))
 $('priority').hidden=i<0||done
 if(i>=0){
  $('priority').textContent='Attente longue · '+defs[i].short
  $('priority').onclick=()=>select(i)
 }
}
$('quick').onclick=()=>buy(selected)
function celebrate(i){
 const d=defs[i],v=P(d.x+.85,d.y+.8,50)
 for(let j=0;j<24;j++)sparks.push({v,j,at:performance.now()})
}
function confetti(t){
 sparks=sparks.filter(p=>t-p.at<940)
 for(let {v,j,at} of sparks){
  let f=(t-at)/940
  ctx.globalAlpha=1-f
  ellipse(v[0]+Math.cos(j*2.4)*90*f,v[1]-(120+j%5*25)*f+180*f*f,3,2,['#fff7ae','#ffe266','#ff7859','#fff'][j%4])
 }
 ctx.globalAlpha=1
}
let hideLabels=false
$('labels').onclick=()=>{
 hideLabels=!hideLabels
 let text=hideLabels?'Afficher les noms':'Masquer les noms'
 $('labels').title=text
 $('labels').setAttribute('aria-label',text)
 $('labels').setAttribute('aria-pressed',String(hideLabels))
}
function forecast(i,s){
 if(s.b[i].lv>=50)return '<div class="forecast">Niveau maximal atteint</div>'
 const next={...s,b:s.b.map((b,k)=>k===i?{...b,lv:b.lv+1}:b)}
 const tier=next.b[i].lv
 return '<div class="forecast">Niv. '+tier+' · '+money(3*income(i,next)*(1-wage(next.b[i])))+' net · '+serviceTime(next,i).toFixed(2).replace('.',',')+' s'+([3,5,10].includes(tier)?' · '+({3:'Jardin',5:'Fanion',10:'Guirlande'})[tier]:'')+'</div>'
}
