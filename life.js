"use strict"
// The clock survives reloads. Each half-cycle lasts ten real minutes.
function lightAt(seconds){
 const t=((seconds%1200)+1200)%1200
 const f=Math.min(1,Math.max(0,Math.min(t-540,1200-t)/60))
 return {night:f*f*(3-2*f),gold:Math.sin(f*Math.PI)}
}
function lighting(s){
 if(!s.sunrise)s.sunrise=Date.now()
 return lightAt((Date.now()-s.sunrise)/1000)
}
let panes=null
function halo(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'#ffb74b00')
 ellipse(x,y,r,r,g)
}
const lamps=[[.22,3.54],[2.2,4.93],[4.8,3.51],[6.75,4.98],[8,3.5],[9.8,4.94],[4.83,6.97],[7.95,6.95],[4.81,.98],[7.96,.97],[-1.95,4.83]]
function lightScene(s,t){
 const {night,gold}=lighting(s)
 if(night<.001&&!gold)return
 ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0)
 ctx.globalAlpha=.27*gold;ctx.fillStyle='#ff9144';ctx.fillRect(0,0,cw,ch)
 ctx.globalAlpha=.56*night;ctx.fillStyle='#07133f';ctx.fillRect(0,0,cw,ch)
 ctx.restore();ctx.save();ctx.globalAlpha=Math.min(1,night*1.25)
 for(const [x,y] of lamps){
  const [a,b]=P(x,y,36)
  halo(a,b,49,'#ffbf57ce');ellipse(a,b+32,21,9,'#ffd47242');round(a-4,b-6,8,11,2,'#ffef9a')
 }
 s.b.forEach((b,i)=>{
  if(!b.lv)return
  const d=defs[i], [a,c]=P(d.x+footprintWidths[i]/2,d.y+1.44,3)
  ctx.save();ctx.translate(a,c);ctx.scale(sizeFactor(b.lv),sizeFactor(b.lv));ctx.translate(-a,-c)
  for(const [j,points] of lots[i].windows.entries()){
   if(i===4&&j%4===2)continue
   const x=(points[0][0]+points[2][0])/2,y=(points[0][1]+points[2][1])/2
   halo(x,y,29,'#ffc450aa')
   poly(points,j%3?'#ffe79d':'#ffd070')
   strokeLine([[x,y-6],[x,y+6]],'#ac633775',1.8)
  }
  ctx.restore()
 })
 if(s.land>=3){
  const [x,y]=islePoint(2,s),h=y-62*(1+isleStage(s,2)*.19)
  ctx.save();ctx.translate(x,h);ctx.scale(1,.48);ctx.rotate(still.matches?0:t*.6)
  let beam=ctx.createLinearGradient(0,0,330,0);beam.addColorStop(0,'#fff5b781');beam.addColorStop(1,'#fff5b700')
  poly([[0,0],[330,-64],[330,64]],beam);ctx.restore()
  halo(x,h,75,'#fff193');ellipse(x,h,12,8,'#fff8cd')
 }
 ctx.restore()
}
function shoals(t){
 const step=coastStage(state()),time=still.matches?0:t
 for(let k=0;k<8;k++){
  const a=k*Math.PI/4+.22
  const [u,v]=coastPoint(a,1.34,0,step)
  const phase=time*.34+k*1.7
  for(let n=0;n<5;n++){
   const x=u+Math.sin(phase)*80+n*18,y=v+Math.cos(phase)*22+Math.sin(n*2.7+time)*14
   if(x*screenScale+screenX< -22||y*screenScale+screenY< -22||x*screenScale+screenX>cw+22||y*screenScale+screenY>ch+22)continue
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(-.3*Math.sin(phase),Math.cos(phase)))
   const c=['#ff944c','#ffe572','#66e8e4'][(k+n)%3],w=3*Math.sin(time*8+n)
   ellipse(0,6,12,4,'#0c496566')
   poly([[-6,0],[-15,-6+w],[-15,6+w]],c)
   ellipse(0,0,10,5,c);ellipse(0,0,2,5,'#fff7cf');ellipse(6,-1,1.4,1.4,'#0a3850')
   ctx.restore()
  }
 }
}
// Constant walking speed along each connected promenade, including its turns.
const walks=[
 [[-.15,4],[4.33,4],[4.33,1.06],[7.48,1.06],[7.48,4],[9.64,4],[9.64,7.15],[4.33,7.15],[4.33,4.6],[-.15,4.6]],
 [[1.32,4.55],[7.5,4.55],[7.5,7.08],[1.32,7.08]],
 [[.42,3.89],[.42,.26],[9.86,.26],[9.86,7.76],[.55,7.76],[.55,4.69]]
].map(path=>{
 let length=0
 const legs=path.map(([x,y],j)=>{
  const [a,b]=path[(j+1)%path.length],dx=a-x,dy=b-y,len=Math.hypot(dx,dy)
  length+=len
  return {x,y,dx,dy,len,end:length}
 })
 return {legs,length}
})
function promenade(objects,s,t){
 for(const [x,y] of lamps)objects.push({sort:x+y,fn:()=>{
  const [a,b]=P(x,y,36)
  strokeLine([[a,b+32],[a,b]],'#34535a',3)
  round(a-5,b-6,10,12,2,'#ffe2a1','#34535a')
  poly([[a-8,b-6],[a,b-12],[a+8,b-6]],'#27435a')
 }})
 const population=11+coastStage(s)*2
 for(let j=0;j<population;j++){
  const {legs,length}=walks[j%3]
  const distance=(j*7.73+(still.matches?0:t)*(.46+(j%5)*.064))%length
  const l=legs.find(q=>q.end>distance),f=1-(l.end-distance)/l.len
  const x=l.x+l.dx*f,y=l.y+l.dy*f
  objects.push({sort:x+y+.28,fn:()=>paintTraveler(...P(x,y,5),j+33,still.matches?0:t*.71)})
 }
 for(let k=0;k<(s.land||0);k++){
  const [x,y]=islePoint(k,s),r=1+isleStage(s,k)*.19
  const a=(still.matches?0:t)*.46+k
  paintTraveler(x+Math.sin(a)*47*r,y+Math.cos(a)*16*r-4,9+k,still.matches?0:t*.72)
 }
}
let roomIndex=0,roomTime=0
$('visit').onclick=()=>{
 if(!solo.b[selected].lv)return
 roomIndex=selected
 modal('<h2 id="modalTitle">'+defs[selected].name+'</h2><canvas id="room" width="1000" height="780" aria-label="Vue intérieure en direct"></canvas><div id="roomData"><span id="serving"></span><b id="sold"></b></div><button class="action" data-close>Retour à l’île</button>','visit')
 roomTime=-1;roomFrame(performance.now()/1000)
}
function roomFrame(t){
 if(t-roomTime<.04)return
 roomTime=t
 const i=roomIndex,p=port(solo),guests=p.people.filter(g=>g.i===i&&g.phase==='queue'&&g.served)
 $('serving').textContent=guests.length?guests.length+' en service':'En attente de clients'
 $('sold').textContent=fmt(p.counts[i])+' ventes'
 const prior=ctx
 try{
  ctx=$('room').getContext('2d')
  ctx.setTransform(1,0,0,1,0,0)
  const night=lighting(solo).night>.5
  const sky=ctx.createLinearGradient(0,0,0,780)
  sky.addColorStop(0,night?'#122042':'#93e4e0');sky.addColorStop(1,night?'#265275':'#dbf5e6')
  ctx.fillStyle=sky;ctx.fillRect(0,0,1000,780)
  ctx.setTransform(2,0,0,2,500-2*OX,296-2*OY)
  roomScene(i,guests,still.matches?0:t,night)
 }finally{ctx=prior}
}
function roomScene(i,guests,t,night){
 const accent=['#dd6350','#d49454','#208e9a','#ba5346','#388a70','#407db2'][i]
 const cube=(x,y,w,h,z,n,c)=>block(x,y,w,h,z,n,c,shaded(c,-22),shaded(c,-42))
 const wall=cube
 const human=(x,y,id,walking=false)=>{
  const [a,b]=P(x,y,5)
  ctx.save();ctx.translate(a,b);ctx.scale(1.68,1.68);ctx.translate(-a,-b)
  tourist(x,y,id,walking?t:0);ctx.restore()
 }
 ellipse(503,247,189,72,'#17364835')
 cube(0,0,4.35,4.35,-14,16,accent)
 for(let n=0;n<12;n++)cube(0,n*.36,4.32,.35,2,2,n%2?'#f7d8a1':'#edc78d')
 wall(0,0,.13,4.35,3,111,'#fff0c8');wall(.13,0,4.2,.13,3,111,'#ffecbb')
 cube(0,0,.16,4.36,114,5,accent);cube(.16,0,4.2,.16,114,5,accent)
 for(let j=0;j<3;j++){
  const y=.43+j*1.14
  facade(.14,y,1,54,39,'side',night?'#30557c':'#82d6dd')
  cube(.15,y-.06,.16,1.12,35,4,'#fff7dd')
 }
 for(let j=0;j<2;j++){
  cube(.39,.17,1.2,.25,47+j*28,4,'#a66242')
  for(let k=0;k<4;k++){
   let x=.49+k*.26
   cube(x,.23,.14,.12,51+j*28,10+k%3*3,[accent,'#7fa483','#e5a944','#f6f0dc'][k])
  }
 }
 const [a,b]=P(2.98,.16,79)
 ctx.save();ctx.translate(a,b);ctx.transform(1,25/49,0,1,0,0)
 round(-52,-16,104,32,4,accent);ctx.fillStyle='#fffae4';ctx.font='900 12px system-ui';ctx.textAlign='center'
 ctx.fillText(['JUS FRAIS','LES DUNES','PLONGÉE','CORAIL','RÉCEPTION','CAPITAINERIE'][i],0,4);ctx.restore()
 // Workstation, attendant and counter.
 const walk=.37*Math.sin(t*1.55)
 human(1.39+walk,1.05,10+i,Math.abs(Math.cos(t*1.55))>.25)
 cube(.42,1.46,2.1,.43,4,29,accent);cube(.37,1.42,2.2,.54,33,5,'#fff0cd')
 cube(2.03,1.52,.31,.25,38,10,'#274852')
 for(let j=0;j<3;j++){
  const [x,y]=P(.64+j*.36,1.67,39)
  if(i===0||i===3){
   ellipse(x,y,10,5,'#ffffff')
   ellipse(x,y-4,6,6,['#f17736','#83c356','#f7c446'][j])
   if(i===3)for(let k=0;k<2;k++)ellipse(x+Math.sin(t*3+k)*3,y-10-(t*12+k*7)%16,2,4,'#ffffffa6')
  }else cube(.63+j*.36,1.58,.22,.21,38,4,'#fefaff')
 }
 // A different amenity in each establishment.
 if(i===1){
  cube(2.82,.38,1.27,1.98,4,16,'#a16a49');cube(2.8,.39,1.31,1.97,20,11,'#fffbdd')
  cube(2.8,1.06,1.31,1.31,31,5,'#65bbbf');cube(3,.51,.89,.34,31,8,'#fffaff')
 }else if(i===2){
  cube(2.82,.49,1.31,.84,4,21,'#256477');cube(2.82,.49,1.31,.84,25,40,'#5ac5d8')
  for(let n=0;n<4;n++){
   const [x,y]=P(3.43+Math.sin(t+n*2)*.43,1.34,32+7*n)
   ellipse(x,y,6,3,n%2?'#ffb04e':'#fffcad');poly([[x-4,y],[x-10,y+4],[x-10,y-4]],'#fff6a6')
  }
 }else if(i===5){
  cube(2.83,.56,1.16,.94,4,28,'#c18656');cube(2.83,.56,1.16,.94,32,5,'#72cdd4')
  const [x,y]=P(3.4,1.03,38);poly([[x-20,y-8],[x+20,y-8],[x+12,y],[x-12,y]],'#a54c3c')
  poly([[x,y-10],[x,y-48],[x+17,y-10]],'#fff7cf');poly([[x-3,y-10],[x-3,y-42],[x-18,y-10]],'#ffac62')
 }else if(i===4){
  cube(2.95,.49,1.18,.74,4,18,'#419b86');cube(2.95,.49,1.18,.19,22,22,'#419b86')
  cube(3.2,1.55,.67,.59,4,14,'#f3d19c')
 }else{
  for(const x of [2.83,3.98])cube(x,1.06,.32,.38,4,16,accent)
  cube(3.35,1,.22,.23,4,22,'#946144')
  const [x,y]=P(3.46,1.12,28)
  ellipse(x,y,33,16,'#c58756');ellipse(x,y-4,33,16,'#fff1c9')
  for(let n of [-1,1])ellipse(x+15*n,y-5,10,5,'#fff')
 }
 guests.forEach((g,j)=>{
  const x=1.02+j*1.04,y=2.58+.1*Math.sin(t*2+j)
  human(x,y,g.id)
  const [a,b]=P(x,y,66);round(a-17,b,34,6,3,'#194354');round(a-16,b+1,32*g.served,4,2,'#83ecaf')
 })
 for(const x of [.5,3.88]){
  cube(x-.17,3.65,.33,.32,4,16,'#cb7752')
  const [a,b]=P(x,3.8,23)
  for(let n=-2;n<=2;n++)ellipse(a+n*6,b-11+Math.abs(n)*4,6,12,n%2?'#39835b':'#65b469')
 }
 for(const x of [.71,3.6]){
  const [a,b]=P(x,.78,98)
  strokeLine([[a,b-30],[a,b]],'#425556',2)
  ellipse(a,b+2,10,8,'#fff4ad');poly([[a-16,b],[a+16,b],[a+5,b-13],[a-5,b-13]],accent)
  halo(a,b+6,night?72:36,'#ffdf7385')
 }
}

// Border planting follows the expanding beach and leaves the ferry channel open.
function seaside(stage){
 const spread=.22+.044*stage
 const beds=[]
 for(let n=0;n<11+stage;n++){
  const a=(n+.5)/(11+stage)
  const x=5+(a-.5)*8.7*(1+spread),y=4+(a-.5)*6.8*(1+spread)
  const r=.86+.042*Math.sin(n*2.7)
  const v=4.44*(1+spread)*r,u=5.51*(1+spread)*r
  if(n%3!==1)beds.push([x,4-v])
  if(n%2&&Math.abs(x-5)>2.7)beds.push([x,4+v])
  if(n%3!==2)beds.push([5+u,y])
  if(Math.abs(y-4)>2.35)beds.push([5-5.51*r*(1+spread*Math.min(1,Math.abs(y-4)/(4.44*(1+spread))*1.5)**2),y])
 }
 beds.forEach(([x,y],j)=>{
  ellipse(...P(x,y,3),19,9,winter?'#a2cde556':'#97be5769')
  if(j%4!==2)palm(x,y,.76+.12*(j%4),j%3===0?1:0)
  shrub(x+.19,y+.12,.68,true)
  if(j%3===1)rock(x-.31,y+.12,.6)
 })
}
