"use strict"
// One crew, one voyage at a time. Only collection changes the permanent bonus.
const routes=[
 {name:'Crique des mangues',duration:300,unlock:2,bonus:2,color:'#ff9159',pair:'Buvette et cabanes'},
 {name:'Récif de nacre',duration:2700,unlock:24,bonus:3,color:'#65e2cf',pair:'Plongée et restaurant'},
 {name:'Cap des étoiles',duration:14400,unlock:75,bonus:4,color:'#ffcf56',pair:'Hôtel et marina'}
]
const stamps=(s,k)=>s.logbook?.[k]||0
const voyageBonus=(s,i)=>{
 const k=Math.floor(i/2)
 return stamps(s,k)*routes[k].bonus
}
const atPort=s=>!!s.voyage&&Date.now()>=s.voyage.end
function durationText(n){
 const t=Math.max(0,Math.ceil(n))
 const h=Math.floor(t/3600),m=Math.floor(t/60)%60
 return h?h+' h'+(m?' '+m+' min':''):m?m+' min'+(t%60?' '+t%60+' s':''):t+' s'
}
function voyagePanel(s){
 const v=s.voyage
 const count=routes.reduce((a,r,k)=>a+stamps(s,k),0)
 const heading='<section class="staff voyage"><header><b>Carnet de bord</b><span>'+count+' / 15</span></header>'
 if(v){
  const r=routes[v.k],left=Math.max(0,(v.end-Date.now())/1000)
  return heading+postcard(v.k)+'<h3>'+r.name+'</h3><p>'+r.pair+' · +'+r.bonus+' % par vente à vie</p><progress max="'+r.duration+'" value="'+(r.duration-left)+'"></progress>'+
  (left?'<p>Retour dans <b>'+durationText(left)+'</b> · même hors ligne</p>':'<button class="primary" data-return>Valider l’escale · +'+r.bonus+' %</button>')+'</section>'
 }
 if(count===15)return heading+'<p>Atlas complet ! Les six établissements profitent de leurs bonus permanents.</p></section>'
 return heading+'<p>Un voilier, trois destinations. Chaque escale augmente durablement le prix des ventes, même pour les bâtiments à venir. Le voyage continue hors ligne.</p>'+
 routes.map((r,k)=>{
  const n=stamps(s,k),locked=totalLv(s)<r.unlock
  return '<div class="itinerary">'+postcard(k)+'<strong>'+r.name+' · '+n+'/5</strong><p>'+r.pair+(n?' · +'+n*r.bonus+' %':'')+'</p>'+
   (n===5?'<b>Route maîtrisée</b>':locked?'<small>'+totalLv(s)+' / '+r.unlock+' niveaux cumulés requis</small>':'<button class="primary" data-sail="'+k+'">Partir · '+durationText(r.duration)+' · +'+r.bonus+' %</button>')+'</div>'
 }).join('')+'</section>'
}
$('panel').addEventListener('click',e=>{
 const button=e.target.closest('[data-sail],[data-return]')
 if(!button)return
 const s=state()
 if('sail' in button.dataset){
  const k=Number(button.dataset.sail),r=routes[k]
  if(s.voyage||!r||stamps(s,k)>=5||totalLv(s)<r.unlock)return
  s.voyage={k,end:Date.now()+r.duration*1000}
  toast('Départ · '+r.name)
 }else{
  if(!atPort(s))return
  const k=s.voyage.k,r=routes[k]
  s.logbook??=[0,0,0]
  s.logbook[k]=Math.min(5,stamps(s,k)+1)
  delete s.voyage
  toast(r.pair+' · +'+stamps(s,k)*r.bonus+' % au total')
  celebrate(k*2)
 }
 ping();save();render(true)
})
// Animate an expedition cutter in the open water north of the village.
function drawVoyage(s,t){
 if(!s.voyage)return
 const r=routes[s.voyage.k],back=atPort(s)
 const phase=still.matches||back?0:Math.sin(t*.21)
 const x=555+phase*126,y=-19-coastStage(s)*14+phase*18
 ctx.save();ctx.translate(x,y)
 if(!back&&!still.matches&&Math.cos(t*.21)<0)ctx.scale(-1,1)
 if(!back)for(let i=0;i<6;i++)ellipse(-36-i*11,5+Math.sin(i+t*2)*3,9-i,1.8,'#e1fff681')
 const c=r.color
 ellipse(0,6,40,9,'#17456766')
 if(!still.matches)ctx.translate(0,Math.sin(t*2)*2)
 poly([[-38,-5],[38,-5],[21,8],[-29,8]],'#173d51')
 strokeLine([[-37,-4],[36,-4]],'#fff9e2',5)
 strokeLine([[-28,3],[24,3]],c,3)
 strokeLine([[0,-6],[0,-65]],'#774936',3)
 poly([[-3,-60],[-30,-12],[-3,-10]],'#fffae4')
 poly([[3,-55],[29,-11],[3,-10]],c)
 poly([[-2,-67],[-23,-63],[-2,-58]],'#ee5452')
 if(back){
  ellipse(0,-88,15,15,'#ffde72')
  strokeLine([[-7,-88],[-2,-83],[7,-93]],'#164556',4)
 }
 ctx.restore()
}

// Miniature destination postcards for the logbook.
function postcard(k){
 const sky=['#ffcf93','#92dbea','#243869'][k]
 const art=[
 '<path fill="#fae394" d="M0 49Q18 32 49 48L0 57Z"/><path d="M15 45Q23 34 19 21" fill="none" stroke="#975942" stroke-width="4"/><path d="M19 21Q9 11 1 24Q10 19 18 24Q5 21 5 35Q10 27 20 24Q33 35 33 32Q32 24 24 22Q29 19 38 22Q34 13 22 19Q28 9 23 7Q18 12 19 21" fill="#14685c"/>',
 '<path d="M12 64V43M12 54Q3 53 4 45M12 51Q22 51 21 41M42 67V37M42 49Q32 48 32 39M42 55Q54 55 54 44" fill="none" stroke="#ff7666" stroke-width="5" stroke-linecap="round"/><path d="M22 30L36 24V36Z" fill="#fff9d8"/>',
 '<path fill="#115369" d="M0 60L21 43L46 50L64 58V64H0Z"/><path fill="#fff4cf" d="M17 48L21 23H30L34 48Z"/><path fill="#ed7452" d="M19 33H32L33 39H18ZM16 23L25 14L35 23Z"/><path fill="#ffdb83" d="M26 26L64 21V32Z"/><path stroke="#fff9bf" d="M8 10H16M12 6V14M35 6H39M37 4V8"/>'
 ][k]
 return '<svg class="postcard" aria-hidden="true" viewBox="0 0 64 64"><path fill="'+sky+'" d="M0 0H64V64H0Z"/><circle cx="49" cy="14" r="8" fill="#fff5c3"/><path d="M0 34L14 27L27 32L49 25L64 33V43H0Z" fill="#347d83"/><path fill="#159cac" d="M0 35H64V64H0Z"/><path d="M5 38H24M30 43H48M22 58H36M42 53H58" stroke="#94ece2" stroke-width="2"/>'+art+'</svg>'
}
