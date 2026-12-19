"use strict"
let ground
function drawGround(t){
 if(!ground){
  const saved=ctx
  ground=document.createElement('canvas')
  ground.width=2160;ground.height=1360
  ctx=ground.getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  shore(0);ctx=saved
 }
 waterTime=t
 ctx.drawImage(ground,0,0,1080,680)
 for(let j=0;j<20;j++){
  const a=j*2.35,r=1.09+Math.sin(j+t*1.6)*.02
  const side=v=>Math.sign(v)*Math.pow(Math.abs(v),.42)
  const [x,y]=P(5+5.51*side(Math.cos(a))*r,4+4.44*side(Math.sin(a))*r,-6)
  ellipse(x,y,6+3*Math.sin(j+t),1.2,'#eefff4ac')
 }
}
const roles=['Accueil','Vente','Service']
const staffNames=['Lina','Noé','Inès','Sacha','Lou','Élio']
function training(b,role){return b.manager&&b.role===role?(b.rank||1):0}
function quality(b){return (1+.08*training(b,1))*(1+.1*(b.menu||0))}
function wage(b){return b.manager&&b.rank ? .06 : 0}
function demand(s,i){return 1+(s.land>=1 ? 1/6 : 0)+(s.b[i].ads||0)/3}
function capacity(b){return 1+(b.seats||0)}
function dockOpen(next){
 tab=next;document.body.classList.add('managing');render(true);$('panel').scrollTop=0
}
function dockClose(){document.body.classList.remove('managing');render(true)}
for(const [id,key] of Object.entries({manage:'buildings',crew:'team',quests:'missions',ledger:'stats'}))$(id).onclick=()=>dockOpen(key)
$('dismiss').onclick=$('shade').onclick=dockClose
document.addEventListener('keydown',e=>{if(e.key==='Escape')dockClose()})
function openTeam(i){selected=i;dockOpen('team')}
function refreshIsland(s){
 winterStatus(s)
 const live=eventRate(port(s))>1
 if(live)$('levelText').textContent='Festival +50 % · '+Math.ceil(180-port(s).clock%180)+' s'
 const m=missions.some(v=>ready(v,s))||dayReady(s)||giftReady(s)
 $('quests').classList.toggle('ready',m)
 $('missionDot').classList.toggle('hidden',!m)
}
const upgrades={
 menu:['Qualité',4,3,'+10 % sur le prix de vente'],
 seats:['Capacité',1,6,'Deux clients servis en parallèle'],
 ads:['Publicité',2,5,'Un passager de plus par bateau'],
 rank:['Formation',5,4,'Renforce la spécialité du responsable']
}
function quote(b,i,key){return Math.ceil(defs[i].up*upgrades[key][2]*Math.pow(2,b[key]||0))}
function teamPanel(s){
 let b=s.b[selected],i=selected
 if(!b.lv){i=s.b.findIndex(v=>v.lv);selected=i;b=s.b[i]}
 const choices=defs.map((d,k)=>s.b[k].lv?'<button data-site="'+k+'" aria-pressed="'+(k===i)+'">'+d.short+'</button>':'').join('')
 let staff='<div class="staff"><h3>'+defs[i].name+'</h3><div class="choices sites">'+choices+'</div><p class="summary">'+capacity(b)+' place'+(capacity(b)>1?'s':'')+' · '+serviceTime(s,i).toFixed(2).replace('.',',')+' s par client · '+money(3*income(i,s)*(1-wage(b)))+' net par vente</p>'
 if(!b.manager){
  staff+='<p>'+staffNames[i]+' · Responsable disponible au niveau 3. +50 % sur les ventes et service plus rapide.</p><button class="primary" data-hire="'+i+'" '+(b.lv<3||s.cash<managerCost(i)?'disabled':'')+'>Recruter · '+money(managerCost(i))+'</button>'
 }else{
  staff+='<h3>'+staffNames[i]+' · '+(b.rank?'Rang '+b.rank:'Responsable')+'</h3><p>Spécialisation au choix · 6 % de salaire sur les ventes de cet établissement. Changement gratuit.</p><div class="choices">'+roles.map((name,k)=>'<button data-role="'+k+'" aria-pressed="'+(b.role===k)+'">'+name+'</button>').join('')+'</div><p>'+(!b.rank?'Accueil prolonge la patience, Vente augmente les prix et Service accélère les commandes.':['Patience supplémentaire de '+b.rank+' s','Prix majoré de '+8*b.rank+' %','Service accéléré de '+b.rank*10+' %'][b.role])+'</p>'
 }
 staff+='</div>'
 for(let key of Object.keys(upgrades)){
  if(key==='rank'&&!b.rank)continue
  let [name,max,,hint]=upgrades[key],v=b[key]||0,cost=quote(b,i,key)
  staff+='<div class="staff"><h3>'+name+' · '+v+'/'+max+'</h3><p>'+hint+'</p><button class="primary" data-skill="'+key+'" '+(v>=max||cost>s.cash?'disabled':'')+'>'+(v>=max?'Maximum atteint':'Améliorer · '+money(cost))+'</button></div>'
 }
 return staff
}
const lands=[['Ponton des alizés',1600,2,'Un passager supplémentaire par établissement toutes les deux rotations.'],['Jardin des perles',14500,4,'Deux secondes de patience en plus pour chaque nouveau visiteur.'],['Phare du large',68000,6,'Prime de 20 % sur chaque vente.']]
function accounts(s){
 const p=port(s),land=s.land||0,d=lands[land],open=s.b.filter(b=>b.lv).length
 return '<div class="staff"><h3>Archipel · '+land+'/3 extensions</h3>'+(d?'<p>'+d[0]+' · '+d[2]+' établissements ouverts requis</p><p>'+d[3]+'</p><button class="primary" data-expand '+(s.cash<d[1]||open<d[2]?'disabled':'')+'>Construire · '+money(d[1])+'</button>':'<p>Les trois îlots sont aménagés.</p>')+'<p>Salaires versés · '+money(p.wages||0)+'</p></div>'
}
function drawIsles(s,t){
 for(let k=0;k<(s.land||0);k++){
  let [x,y]=[[285,84],[800,90],[273,544]][k]
  ellipse(x,y,86+Math.sin(t),43,'#a4edd9');ellipse(x,y,77,38,'#fff6dd');ellipse(x,y,73,35,'#f1bc72');ellipse(x,y-5,73,35,winter?'#f2fcff':'#ffe29c');ellipse(x,y-7,50,24,winter?'#c2e0ed':'#aed976')
  ctx.save();ctx.translate(x-503,y-105)
  if(k===0){block(.2,.2,1.48,.5,0,7,'#f4cb8a','#c08049','#aa623c');boat(1.7,.01,t,'#c87548',.8);palm(-.4,.15,.9)}
  if(k===1){palm(-.3,.14,1.1);palm(.17,-.55,.8);for(let n=0;n<6;n++)shrub(n*.19-.4,.3,1,true)}
  if(k===2){for(let n=0;n<4;n++)block(-.24,-.24,.48,.48,n*14,14,n%2?'#f46b45':'#fff6ca',n%2?'#e35238':'#fff4db',n%2?'#ae4438':'#d7c6a9');ellipse(503,42,15,12,'#ffec93');ellipse(503,32,18,6,'#244553');ellipse(503,43,20+Math.sin(t)*5,19,'#fff99555')}
  ctx.restore()
 }
}
function dayKey(){let d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function day(s){
 const key=dayKey()
 if(s.day?.key!==key)s.day={key,start:port(s).sales,customers:port(s).happy,prize:Math.ceil(baseRate(s)*24),done:false}
 return s.day
}
function dayReady(s){const d=day(s);return !d.done&&port(s).sales-d.start>=20&&port(s).happy-d.customers>=12}
function dailyPanel(s){
 const d=day(s),p=port(s),a=Math.min(20,p.sales-d.start),b=Math.min(12,p.happy-d.customers)
 return '<div class="daily"><h3>Festival du lagon</h3><p>+50 % sur les ventes pendant 30 s toutes les 3 minutes de jeu.</p><b>'+(eventRate(p)>1?'En cours · '+Math.ceil(180-p.clock%180)+' s':'Prochain festival dans '+Math.ceil(150-p.clock%180)+' s')+'</b></div><div class="daily"><h3>Défi du jour · Belle escale</h3><p>'+a+'/20 ventes · '+b+'/12 clients satisfaits</p><progress value="'+(a+b)+'" max="32"></progress><button data-daily '+(dayReady(s)?'':'disabled')+'>'+(d.done?'Récompense reçue':'Réclamer '+money(d.prize))+'</button><p>Renouvelé à minuit · heure locale</p></div>'
}
$('panel').addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button||button.disabled)return
 const d=button.dataset,s=solo,i=selected,b=s.b[i]
 if(d.site!==undefined){openTeam(+d.site);return}
 if(d.hire!==undefined){manager(+d.hire);return}
 if(d.role!==undefined&&b.manager){
  b.role=+d.role;b.rank=b.rank||1
 }else if(d.skill&&upgrades[d.skill]){
  const key=d.skill,cost=quote(b,i,key)
  if(!b.lv||s.cash<cost||(b[key]||0)>=upgrades[key][1]||(key==='rank'&&!b.rank))return
  s.cash-=cost;b[key]=(b[key]||0)+1
 }else if('daily' in d&&dayReady(s)){
  day(s).done=true;earn(s,day(s).prize)
 }else if('expand' in d){
  const k=s.land||0,land=lands[k]
  if(!land||s.cash<land[1]||s.b.filter(b=>b.lv).length<land[2])return
  s.cash-=land[1];s.land=k+1;dockClose();resetView();if(compact.matches)zoom=.67
  toast(land[0]+' construit !')
 }else return
 ping();celebrate(i);save();render(true)
})
function eventRate(p){return p.clock%180>=150?1.5:1}
function netRate(s,i){return income(i,s)*demand(s,i)*(1-wage(s.b[i]))}
const lots=[]
function drawLot(i,b,can,t){
 const d=defs[i],origin=P(d.x,d.y)
 const tier=[50,30,20,10,5,3,1].find(v=>v<=b.lv)||0
 const key=tier+'-'+!!b.manager+'-'+(!b.lv&&can)+'-'+capacity(b)
 if(lots[i]?.key!==key){
  const pic=document.createElement('canvas'),prior=ctx
  pic.width=528;pic.height=600
  ctx=pic.getContext('2d')
  ctx.setTransform(2,0,0,2,254-origin[0]*2,306-origin[1]*2)
  if(b.lv){
   if(tier>=20)block(d.x-.17,d.y-.12,footprintWidths[i]+.37,2,0,4,'#c38d51','#835832','#996238')
   drawBuildings[i](d.x,d.y)
   resortDetails(i,b)
   if(b.seats)umbrella(d.x+.4,d.y+1.38,'#299b96',.6)
   if(tier>=30){umbrella(d.x+1.55,d.y+1.59,'#fa7552',.83);shrub(d.x+1,d.y+1.55,.8,true)}
   if(tier>=50){
    const [a,c]=P(d.x+.7,d.y+.8,i===4?120:78)
    poly([[a-13,c-12],[a-5,c-6],[a,c-17],[a+5,c-6],[a+13,c-12],[a+10,c],[a-10,c]],'#ffda45','#a5601b',2)
   }
  }else garden(d.x,d.y,i,can)
  ctx=prior;lots[i]={key,pic}
 }
 ctx.drawImage(lots[i].pic,origin[0]-127,origin[1]-153,264,300)
 if(tier>=5){
  const [a,c]=P(d.x+footprintWidths[i]+.05,d.y+.33,5)
  poly([[a,c-68],[a+22,c-61+Math.sin(t*4)*3],[a,c-54]],'#f85b47')
 }
}
// Pool walking poses so a full ferry does not redraw every face on every frame.
const travelers=new Map()
function paintTraveler(a,b,id,t){
 const look=id%20,pose=t?1+Math.round((1+Math.sin(t*11+id))*3):0
 const key=look*8+pose
 if(!travelers.has(key)){
  const pic=document.createElement('canvas'),prior=ctx
  pic.width=72;pic.height=104
  ctx=pic.getContext('2d')
  ctx.setTransform(2,0,0,2,36-2*OX,86-2*(OY-3))
  tourist(0,0,look,pose?(Math.asin((pose-4)/3)-look+8*Math.PI)/11:0)
  if(winter)winterGuest(OX,OY-3,look)
  ctx=prior;travelers.set(key,pic)
 }
 ctx.drawImage(travelers.get(key),a-18,b-43,36,52)
}
