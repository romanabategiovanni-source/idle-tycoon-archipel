"use strict";
// One ferry every 24 seconds. All simulation times are measured in seconds.
const doors=[[2.82,3.21],[5.75,3.23],[2.05,6.96],[6.06,6.96],[8.95,3.23],[8.46,6.96]]
const frames=new WeakMap()
function port(s){
 const p=s.port??={clock:0,trip:0,serial:0,people:[],sales:0,lost:0,happy:0,history:[],counts:defs.map(()=>0)}
 if(p.period!==boatPeriod){
  // Preserve the festival clock, sales and people already walking on legacy islands.
  p.offset=p.clock? p.clock:0
  p.trip=0;p.period=boatPeriod
 }
 return p
}
function serviceTime(s,i){return Math.max(1.7,3-.16*Math.min(6,s.b[i].lv-1)-(s.b[i].manager?.65:0))/(1+.1*training(s.b[i],2))}
function route(i,back){
 const [x,y]=doors[i],lane=back?4.65:4.13,turn=y>5?defs[i].x-.37:x
 let path=[[-1.95,4.4],[-.2,4.4],[.18,lane],[turn,lane],[turn,y],[x,y]]
 if(back){path.reverse();path.shift()}
 return path
}
function disembark(s){
 const p=port(s),open=defs.map((_,i)=>i).filter(i=>s.b[i].lv)
 const shuttle=s.land>=1&&p.trip%2===1?1:0
 for(let row=0;row<6;row++)for(let j=0;j<open.length;j++){
  const preferred=open[(j+p.trip)%open.length]
  if(row>=3+(s.b[preferred].ads||0)+shuttle)continue
  const id=p.serial++,budget=Math.ceil(income(preferred,s)*3*(1+(id*7%5)*.12))
  const score=k=>p.people.filter(g=>g.i===k&&['queue','walk'].includes(g.phase)).length*serviceTime(s,k)/capacity(s.b[k])+(k===preferred?0:4)
  const i=open.filter(k=>income(k,s)*3<=budget).sort((a,b)=>score(a)-score(b))[0]
  p.people.push({id,i,budget,x:-1.95,y:4.4,path:route(i,false).slice(1),phase:'walk',delay:row*.43+j*.14,wait:0,patience:4.6+training(s.b[i],0)+(s.land>=2?2:0)+((id*17+3)%13)*.38,speed:1.55+(id*13%7)*.055})
 }
 p.trip++
}
function moveGuest(g,point,step){
 const dx=point[0]-g.x,dy=point[1]-g.y,len=Math.hypot(dx,dy)
 if(len<=step){g.x=point[0];g.y=point[1];return true}
 g.x+=step*dx/len;g.y+=step*dy/len;return false
}
function leave(g,paid){
 g.phase='back';g.path=route(g.i,true);g.mood=paid?(g.wait<g.patience*.8?'happy':'neutral'):'angry';g.emote=1.8
}
function simulate(s,seconds,at){
 let p=port(s)
 const stamp=performance.now()
 for(const g of p.people)frames.set(g,{x:g.x,y:g.y,stamp})
 if(seconds>30){earn(s,baseRate(s)*(seconds-30)*.65);seconds=30}
 day(s)
 while(seconds>.00001){
  const dt=Math.min(.05,seconds);seconds-=dt;p.clock+=dt
  const phase=(p.clock-p.offset)%boatPeriod
  if(p.clock-p.offset>=p.trip*boatPeriod+1.6){
   p.people=p.people.filter(g=>g.phase!=='pier')
   disembark(s)
  }
  for(const g of p.people){
   g.emote=Math.max(0,(g.emote||0)-dt)
   if(g.delay>0){g.delay-=dt;continue}
   if(g.phase==='walk'||g.phase==='back'){
    if(moveGuest(g,g.path[0],dt*g.speed))g.path.shift()
    if(!g.path.length){
     if(g.phase==='back'){g.phase='pier';g.x=-1.85+g.id%6*.24;g.y=4.18+(g.id%3)*.2}
     else{g.phase='queue';g.arrived=p.clock}
    }
   }
  }
  for(let i=0;i<6;i++){
   const queue=p.people.filter(g=>g.i===i&&g.phase==='queue').sort((a,b)=>a.arrived-b.arrived)
   for(let k=0;k<queue.length;k++){
    const g=queue[k],[x,y]=doors[i]
    const ready=moveGuest(g,[x-(y>5?.36*k:0),y+(y>5?0:.36*k)],dt*2.7)
    if(k>=capacity(s.b[i])){
     g.wait+=dt
     if(g.wait>g.patience){p.lost++;leave(g,false)}
    }else if(ready){
     g.served=(g.served||0)+dt/serviceTime(s,i)
     if(g.served>=.99999){
      let sale=Math.min(g.budget,income(i,s)*3)*(s.boostEnd>at-seconds*1000?2:1)*eventRate(p)
      const pay=sale*wage(s.b[i]);p.wages=(p.wages||0)+pay;sale-=pay;earn(s,sale);p.sales++;p.counts[i]++;p.history.push([p.clock,sale])
      leave(g,true);if(g.mood==='happy')p.happy++
      if(s===state()&&seconds<.3)burst(i,'+'+money(sale))
     }
    }
   }
  }
  p.people=p.people.filter(g=>g.phase!=='pier'||phase<1.6||phase>4.5)
  while(p.history.length&&p.history[0][0]<p.clock-30)p.history.shift()
 }
}
function queueInfo(s,i){
 const q=port(s).people.filter(g=>g.i===i&&g.phase==='queue')
 return q.length?(q.length<=capacity(s.b[i])?'En service':(q.length-capacity(s.b[i]))+' en attente'):'Libre'
}
function arrivalIn(s){
 const p=port(s)
 return Math.max(0,Math.ceil(p.trip*boatPeriod+1.6-(p.clock-p.offset)))
}
function guestReport(s){
 let p=port(s),total=p.sales+p.lost
 const rows=[['Sur l’île',p.people.length],['En attente',s.b.reduce((a,b,i)=>a+Math.max(0,p.people.filter(g=>g.phase==='queue'&&g.i===i).length-capacity(b)),0)],['Ventes',fmt(p.sales)],['Départs sans achat',fmt(p.lost)],['Clients satisfaits',total?Math.round(p.happy/total*100)+' %':'—'],['Ventes sur 30 s',money(p.history.reduce((a,v)=>a+v[1],0))]]
 return '<div class="summary-box"><h3>Au fil des arrivées</h3>'+rows.map(([key,v])=>'<div class="balance-row">'+key+'<b>'+v+'</b></div>').join('')+'</div>'
}
function ferry(s,t){
 let v=(port(s).clock-port(s).offset)%boatPeriod,r=v<1.6?(1-v/1.6)**2:v<4.5?0:Math.min(1,((v-4.5)/3)**2)
 if(v>7.5)return
 let x=-2.56-r*5,y=4.38+r*2
 boat(x,y,t,'#f28a51',1.45,false)
 let [a,b]=P(x,y,16)
 if(v<1.6)for(let k=0;k<3;k++)ellipse(a-15+k*7,b+9-k*2,3,3,'#ffdb98')
}
function drawPeople(s,objects,t){
 for(let g of port(s).people){
  if(g.delay>0)continue
  let {x,y,id}=g,walking=['back','walk'].includes(g.phase)
  const prev=frames.get(g)
  if(prev&&g.phase!=='pier'){
   const f=Math.min(1,Math.max(0,(t*1000-prev.stamp)/200))
   x=prev.x+(x-prev.x)*f;y=prev.y+(y-prev.y)*f
  }
  objects.push({sort:x+y+.32,fn:()=>{
   let [a,b]=P(x,y,3)
   ctx.save();ctx.translate(a,b);ctx.scale(1.22,1.22);ctx.translate(-a,-b)
   paintTraveler(a,b,id,walking?t:0)
   ctx.restore()
   if(g.phase==='queue'){
    const f=g.served||1-g.wait/g.patience
    round(a-12,b-47,24,7,3,'#184750')
    round(a-11,b-46,Math.max(1,22*f),5,2,g.served?'#7ce4bc':f<.3?'#ff7857':'#ffd468')
   }else if(g.emote>0){
    ellipse(a,b-47,10,10,'#fffbea')
    ctx.fillStyle=g.mood==='angry'?'#d75841':'#16836e';ctx.font='bold 14px system-ui';ctx.textAlign='center'
    ctx.fillText(g.mood==='angry'?'!':g.mood==='happy'?'♥':'✓',a,b-42)
   }
  }})
 }
}
