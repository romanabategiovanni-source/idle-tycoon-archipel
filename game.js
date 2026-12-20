"use strict";
const $=id=>document.getElementById(id);
const defs=[
 {name:"Buvette du Lagon",short:"Buvette",emoji:"🍹",color:"#ffd990",base:6,price:0,up:80,x:2,y:1.55,desc:"Des jus frais pour les voyageurs."},
 {name:"Cabanes de plage",short:"Cabanes",emoji:"🛖",color:"#f8c9a0",base:18,price:300,up:150,x:5.1,y:1.55,desc:"Un coin de paradis pour la nuit."},
 {name:"Club de plongée",short:"Plongée",emoji:"🤿",color:"#a6dedb",base:45,price:3200,up:390,x:1.7,y:5.15,desc:"Explorez les récifs du lagon."},
 {name:"Restaurant Corail",short:"Restaurant",emoji:"🍽️",color:"#f4bca7",base:120,price:24500,up:1050,x:5.1,y:5.15,desc:"Une cuisine tropicale très prisée."},
 {name:"Hôtel Émeraude",short:"Hôtel",emoji:"🏨",color:"#c8d9ae",base:300,price:190000,up:3100,x:8.1,y:1.55,desc:"Des suites avec vue sur la mer."},
 {name:"Marina Azur",short:"Marina",emoji:"⛵",color:"#b6d6ef",base:850,price:1450000,up:9400,x:8.1,y:5.15,desc:"Le port des plus belles aventures."}
];
const missions=[
 {id:"first",title:"Un bon départ",desc:"Améliorer la buvette au niveau 3.",goal:3,get:s=>s.b[0].lv,reward:40},
 {id:"cabins",title:"Premiers vacanciers",desc:"Ouvrir les cabanes de plage.",goal:1,get:s=>s.b[1].lv,reward:65},
 {id:"visitors",title:"Accueil chaleureux",desc:"Accueillir 10 visiteurs manuellement.",goal:10,get:s=>s.visits,reward:30},
 {id:"manager",title:"À moi la tranquillité",desc:"Engager un responsable.",goal:1,get:s=>s.b.filter(b=>b.manager).length,reward:120},
 {id:"dive",title:"Sous le lagon",desc:"Ouvrir le club de plongée.",goal:1,get:s=>s.b[2].lv,reward:350},
 {id:"expansion",title:"Un archipel florissant",desc:"Ouvrir les 6 établissements.",goal:6,get:s=>s.b.filter(b=>b.lv>0).length,reward:18000},
 {id:"empire",title:"L'île des rêves",desc:"Atteindre 50 niveaux cumulés.",goal:50,get:s=>s.b.reduce((a,b)=>a+b.lv,0),reward:32000}
];
function fresh(){return {cash:80,earned:0,visits:0,b:defs.map((d,i)=>({lv:i===0?1:0,manager:false})),claimed:[],boostEnd:0,boostReady:0,last:Date.now()}}
const STORAGE="archipel-v1-solo";
function valid(s){return s&&Number.isFinite(s.cash)&&Array.isArray(s.b)&&s.b.length===6&&s.b.every(b=>Number.isFinite(b.lv)&&b.lv>=0)&&Array.isArray(s.claimed)}
function getStored(key){try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}}
let solo=getStored(STORAGE);let newIsland=!valid(solo)||solo.pendingIntro; if(!valid(solo))solo=fresh();
let selected=0,tab="buildings",zoom=1,muted=!!getStored("archipel-muted"),lastTick=Date.now(),lastRender=0,lastSave=0,toastTimer,modalType="";
let particles=[]
const boatPeriod=24
const saleFactor=2/9
const manualBonus=s=>2+Math.floor((lvl(s)-1)/2)
const matures=[5,12,24,45,75,120,180,250]
const coastStage=s=>matures.filter(n=>totalLv(s)>=n).length
const sizeFactor=n=>.98+.30*Math.log(1+(n-1)*.35)/Math.log(1+49*.35)
const perMinute=n=>money(n*60)
const fmt=n=>{n=Math.max(0,n||0);if(n>=1e9)return (n/1e9).toLocaleString("fr-FR",{maximumFractionDigits:2})+" Md";if(n>=1e6)return (n/1e6).toLocaleString("fr-FR",{maximumFractionDigits:2})+" M";if(n>=1e4)return (n/1000).toLocaleString("fr-FR",{maximumFractionDigits:1})+" k";return Math.floor(n).toLocaleString("fr-FR")};
const money=n=>fmt(n)+" $";
const state=()=>solo;
const upgradeCost=(i,s=state())=>s.b[i].lv===0?defs[i].price:Math.ceil(defs[i].up*Math.pow(1.39,Math.min(11,s.b[i].lv-1))*Math.pow(1.16,Math.max(0,s.b[i].lv-12))/5)*5;
const managerCost=i=>Math.round(defs[i].up*4.5/5)*5;
const income=(i,s=state())=>{let b=s.b[i];return b.lv?defs[i].base*saleFactor*b.lv*(1+Math.floor(b.lv/5)*.25)*(b.manager?1.5:1)*quality(b)*(1+voyageBonus(s,i)/100)*(s.land>=3?1.2:1):0};
const baseRate=s=>defs.reduce((sum,d,i)=>sum+netRate(s,i),0);
const rate=(s=state(),now=Date.now())=>baseRate(s)*(s.boostEnd>now?2:1)*eventRate(port(s));
const totalLv=s=>s.b.reduce((a,b)=>a+b.lv,0);
const lvl=s=>Math.floor((totalLv(s)-1)/5)+1;
const ready=(m,s=state())=>!s.claimed.includes(m.id)&&m.get(s)>=m.goal;
function earn(s,amount){s.cash+=amount;s.earned+=amount}
function save(){try{if(!document.hidden&&!wasHidden)solo.last=Date.now();localStorage.setItem(STORAGE,JSON.stringify(solo));localStorage.setItem("archipel-muted",JSON.stringify(muted));$("saveText").textContent="Sauvegarde automatique";}catch(e){$("saveText").textContent="Sauvegarde indisponible"}}
let offline=0;let seconds=Math.min(4*3600,Math.max(0,(Date.now()-(solo.last||Date.now()))/1000));function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200)}
let ac;
function ping(type="buy"){if(muted)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume();let o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);o.type="sine";o.frequency.setValueAtTime(type==="coin"?680:510,ac.currentTime);o.frequency.exponentialRampToValueAtTime(type==="coin"?940:810,ac.currentTime+.12);g.gain.setValueAtTime(.055,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.20);o.start();o.stop(ac.currentTime+.21)}catch(e){}}
function buy(i){let s=state(),b=s.b[i],c=upgradeCost(i,s);if(b.lv>=50)return;if(s.cash<c){toast("Encore "+money(c-s.cash)+" à gagner !");return}let isNew=b.lv===0;let old=lvl(s),prior=coastStage(s);s.cash-=c;b.lv++;if(totalLv(s)===2)setTimeout(()=>{if(!solo.voyage&&!solo.logbook)toast("Voilier disponible dans Défis !")},1700);growing.set(i,performance.now());selected=i;celebrate(i);ping();burst(i,isNew?"OUVERT !":"Niv. "+b.lv);toast(isNew?defs[i].name+" est ouvert !":defs[i].short+" : niveau "+b.lv);if(coastStage(s)>prior){setTimeout(()=>toast("La côte s’agrandit ! · Palier "+coastStage(s)+"/8"),700)}else if(lvl(s)>old)setTimeout(()=>toast("Île niveau "+lvl(s)+" !"),250);save();render(true)}
function manager(i){let s=state(),b=s.b[i],cost=managerCost(i);if(!b.lv||b.manager)return;if(s.cash<cost){toast("Encore "+money(cost-s.cash)+" à gagner !");return}if(b.lv<3){toast("Atteignez d’abord le niveau 3.");return}s.cash-=cost;b.manager=true;ping();burst(i,"+50 %");toast("Responsable engagé : +50 % de revenus");save();render(true)}
function claim(id){let s=state(),m=missions.find(x=>x.id===id);if(!m||!ready(m,s))return;s.claimed.push(id);earn(s,m.reward);ping("coin");toast("Objectif réussi ! +"+money(m.reward));save();render(true)}
function boost(){let s=state(),n=Date.now();if(s.boostReady>n)return;s.boostEnd=n+30000;s.boostReady=n+120000;ping();toast("C'est parti ! Revenus doublés pendant 30 s.");save();render(true)}
function welcome(){let s=state(),now=Date.now();if(now<s.welcomeAt)return;s.welcomeAt=now+20000;let bonus=manualBonus(s);s.visits++;earn(s,bonus);ping("coin");burst(selected,"+"+money(bonus));save();render(true)}
function select(i){selected=i;focusLot(i);tab="buildings";render(true);requestAnimationFrame(()=>{let el=document.querySelector('[data-id="'+i+'"]');if(el&&!compact.matches)el.scrollIntoView({block:"nearest",behavior:"smooth"})})}
function render(force=false){let s=state(),n=Date.now(),l=lvl(s),finished=false;
 $("cash").textContent=money(s.cash);$("rate").textContent=perMinute(rate(s,n));$("reputation").textContent="★ "+(s.b.filter(b=>b.lv>0).length+Math.floor(totalLv(s)/10));$("builtCount").textContent=s.b.filter(x=>x.lv).length+" / 6";$("level").textContent=l;$("xpbar").style.width=(((totalLv(s)-1)%5)/5*100+10)+"%";$("levelText").textContent=l<3?"Île en devenir":l<6?"Destination prisée":l<10?"Havre de rêve":"Paradis légendaire";$("welcomeMoney").textContent=s.welcomeAt>n?Math.ceil((s.welcomeAt-n)/1000)+" s":"+"+money(manualBonus(s));$("boostBtn").disabled=finished||s.boostReady>n;$("boostText").textContent=s.boostEnd>n?"Boost actif x2":s.boostReady>n?"Rechargement":"Boost x2";$("boostDetail").textContent=s.boostEnd>n?Math.ceil((s.boostEnd-n)/1000)+" secondes":s.boostReady>n?"Disponible dans "+Math.ceil((s.boostReady-n)/1000)+" s":"30 secondes";$("welcomeBtn").disabled=s.welcomeAt>n;$("missionDot").classList.toggle("hidden",!missions.some(m=>ready(m,s)));
  let d=defs[selected],b=s.b[selected];updateQuick(s,finished);$("visit").hidden=!b.lv;refreshIsland(s);$("worldTitle").textContent=b.lv?d.name:d.name+" • à construire";$("worldTip").textContent=b.lv?queueInfo(s,selected)+" · "+serviceTime(s,selected).toFixed(1).replace(".",",")+" s par client":"Ouverture pour "+money(d.price);
 if(!force&&(n-lastRender<1000||holdingPanel))return;lastRender=n;document.querySelectorAll(".tab").forEach(el=>el.classList.toggle("active",el.dataset.tab===tab));if(compact.matches&&!document.body.classList.contains("managing"))return;
 let p=$("panel"),scroll=p.scrollTop;
 if(tab==="team"){p.innerHTML=teamPanel(s);p.scrollTop=scroll;return}
 if(tab==="buildings"){p.innerHTML=defs.map((d,i)=>{let b=s.b[i],cost=upgradeCost(i,s),disabled=s.cash<cost||b.lv>=50;return '<article class="building '+(i===selected?"selected ":"")+(b.lv?"":"locked")+'" data-id="'+i+'"><div class="building-header" data-select="'+i+'"><span class="building-symbol" style="background:'+d.color+'">'+d.emoji+'</span><span class="building-name"><b>'+d.name+'</b><small>'+(b.lv?'Niveau '+b.lv+(b.manager?" · Chef actif":""):'À débloquer')+'</small></span><span class="income">'+(b.lv?perMinute(netRate(s,i))+'/min':'🔒')+'</span></div><div class="building-actions"><button class="action '+(!b.lv?'unlock':'')+'" data-buy="'+i+'" '+(disabled?"disabled":"")+'>'+(b.lv>=50?'Niveau maximal':(b.lv?'Améliorer':'Ouvrir')+' · '+money(cost))+'</button>' +(b.lv?'<button class="manager" data-manager="'+i+'">'+(b.manager?'Équipe':'Personnel')+'</button>':'')+'</div>'+(i===selected?'<div class="building-note">'+(b.lv?queueInfo(s,i)+' · '+money(3*income(i,s)*(1-wage(b)))+' net par vente · '+fmt(port(s).counts[i])+' ventes'+forecast(i,s):d.desc)+'</div>':'')+'</article>'}).join("")}
 else if(tab==="missions"){const content=voyagePanel(s)+winterPanel(s)+dailyPanel(s)+missions.map(m=>{let v=Math.min(m.goal,m.get(s)),claimed=s.claimed.includes(m.id);return '<article class="mission"><h3>'+(claimed?"✓ ":"")+m.title+'</h3><p>'+m.desc+' <span class="reward">+'+money(m.reward)+'</span></p><div class="mission-progress"><div class="progress-track"><i style="width:'+(v/m.goal*100)+'%"></i></div><span>'+v+' / '+m.goal+'</span></div><button class="action" data-claim="'+m.id+'" '+(claimed||v<m.goal||finished?"disabled":"")+'>'+(claimed?"Récompense reçue":v>=m.goal?"Réclamer "+money(m.reward):"En cours")+'</button></article>'}).join("");if(force||p.lastMissions!==content){p.innerHTML=content;p.lastMissions=content}}
 else p.innerHTML=accounts(s)+guestReport(s)+'<div class="summary-box"><h3>Revenus cumulés</h3><div class="big">'+money(s.earned)+'</div><p>Depuis votre arrivée sur l’île.</p><div class="balance-row">Accueils manuels <b>'+fmt(s.visits)+'</b></div><div class="balance-row">Revenus de base <b>'+perMinute(baseRate(s))+'/min</b></div><div class="balance-row">Responsables <b>'+s.b.filter(b=>b.manager).length+' / 6</b></div><div class="balance-row">Objectifs accomplis <b>'+s.claimed.length+' / '+missions.length+'</b></div><div class="balance-row">Niveaux cumulés <b>'+totalLv(s)+'</b></div></div><div class="summary-box"><h3>Revenus par établissement</h3>'+defs.map((d,i)=>'<div class="balance-row"><span>'+d.emoji+' '+d.short+'</span><b>'+perMinute(netRate(s,i))+'/min</b></div>').join("")+'</div>';
 p.scrollTop=scroll;
}
function modal(html,type=""){modalType=type;$("modalBody").innerHTML=html;$("modal").classList.remove("hidden");$("closeModal").focus()}
function closeModal(){$("modal").classList.add("hidden");modalType=""}
function settings(){modal('<h2 id="modalTitle">Paramètres</h2><div class="option"><span class="emoji">♫</span><div class="content"><b>Effets sonores</b><p>Petits sons lors des achats et des gains.</p></div><button data-sound>'+(!muted?"Activés":"Coupés")+'</button></div><label class="option"><span class="content">Ambiance · Oiseaux du lagon</span><input aria-label="Volume de l’ambiance" type="range" min="0" max="100" value="'+Math.round(birds.volume*100)+'" oninput="volumeBirds(this.value)"></label>'+(winter?'<button class="manager" id="flakes">Chute de neige · '+(falling?'activée':'désactivée')+'</button>':'')+'<button class="manager" data-flight>Revoir l’arrivée en avion</button><button class="manager" data-fullscreen>Plein écran</button><p>Version 0.7 · La partie est sauvegardée dans ce navigateur. Les gains hors ligne sont limités à 4 heures.</p><button class="danger" data-reset>Réinitialiser la partie solo</button>',"settings")}
function help(){modal('<h2 id="modalTitle">Comment jouer ?</h2><p>Sélectionnez un établissement ouvert et touchez Visiter pour voir les clients servis. La lumière alterne toutes les dix minutes.</p><p><b>Construisez</b> un établissement en dépensant votre argent, puis surveillez les arrivées au ponton. Les clients paient après le service. Un bateau accoste toutes les 24 secondes. Le potentiel par minute suppose que chacun est servi. Chaque amélioration agrandit le bâtiment jusqu’au niveau 50. Les niveaux cumulés étendent la côte. Consultez le Bilan pour voir le prochain palier.</p><p>La jauge verte indique le service. La jauge jaune indique la patience restante. Un client à bout de patience repart sans payer. Dans Équipe, recrutez puis spécialisez vos responsables. Ajoutez une place avant de lancer une campagne de publicité. Dans Bilan, débloquez les îlots. Sur téléphone, pincez à deux doigts pour zoomer. Une alerte signale les longues attentes. Sélectionnez-la pour intervenir. Faites glisser la carte pour explorer les îlots.</p><p><b>Améliorez</b> les bâtiments pour augmenter leur rentabilité. Dès le niveau 3, engagez un responsable pour obtenir +50 % de revenus.</p><p>Dans Défis, envoyez votre voilier en expédition dès le niveau 2 de la buvette. Validez son retour pour améliorer vos ventes.</p><p><b>Accueillez</b> des visiteurs et réclamez les récompenses dans l’onglet Défis. Le boost double les gains de tous les bâtiments pendant 30 secondes.</p><p>La partie solo continue à rapporter, à 65 % du revenu normal, jusqu’à 4 heures en votre absence.</p><button class="action" data-close>À moi le lagon !</button>',"help")}
$("panel").addEventListener("click",e=>{let el=e.target.closest("[data-buy],[data-manager],[data-select],[data-claim]");if(!el)return;if(el.dataset.buy!==undefined)buy(+el.dataset.buy);else if(el.dataset.manager!==undefined)openTeam(+el.dataset.manager);else if(el.dataset.claim)claim(el.dataset.claim);else select(+el.dataset.select)});
document.querySelectorAll(".tab").forEach(el=>el.addEventListener("click",()=>{tab=el.dataset.tab;$("panel").scrollTop=0;render(true)}));
$("settingsBtn").onclick=settings;$("helpBtn").onclick=help;$("closeModal").onclick=closeModal;$("modal").onclick=e=>{if(e.target===$("modal"))closeModal()};document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
$("modalBody").addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;let d=b.dataset;if("flight" in d){closeModal();beginFlight()}else if("sound" in d){muted=!muted;save();settings()}else if("fullscreen" in d){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().then(()=>{if(compact.matches)screen.orientation?.lock?.("portrait").catch(()=>{})}).catch(()=>toast("Plein écran indisponible · ajoute le jeu à l’écran d’accueil"))}catch(e){toast("Ajoute le jeu à l’écran d’accueil pour le plein écran")}closeModal()}else if("reset" in d){modal('<h2 id="modalTitle">Repartir de zéro ?</h2><p>Votre argent, vos bâtiments et vos objectifs solo seront définitivement réinitialisés sur cet appareil.</p><button class="danger" data-confirm-reset>Oui, réinitialiser</button><button class="manager" data-close>Annuler</button>',"reset")}else if("confirmReset" in d){solo=fresh();newIsland=true;selected=0;dockClose();resetView();beginFlight();tab="buildings";closeModal();save();render(true);}else if("close" in d)closeModal()});
$("boostBtn").onclick=boost;$("welcomeBtn").onclick=welcome;$("zoomIn").onclick=()=>zoom=Math.min(1.5,zoom+.15);$("zoomOut").onclick=()=>zoom=Math.max(.65,zoom-.15);$("zoomReset").onclick=()=>zoom=1;
let wasHidden=false
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){solo.last=Date.now();wasHidden=true;save()}
 else if(wasHidden){
  if(!solo.pendingIntro)earn(solo,baseRate(solo)*Math.min(14400,Math.max(0,(Date.now()-solo.last)/1000))*.65)
  wasHidden=false;lastTick=Date.now();save();render(true)
 }
})
let notifiedReturn=0
function tick(){
 if(document.hidden||wasHidden||solo.pendingIntro){lastTick=Date.now();return}
 const now=Date.now(),dt=Math.max(0,(now-lastTick)/1000);lastTick=now
 simulate(solo,Math.min(dt,14400),now)
 if(atPort(solo)&&notifiedReturn!==solo.voyage.end){notifiedReturn=solo.voyage.end;toast("Voilier de retour ! Ouvre Défis.")}
 if(now-lastSave>5000){save();lastSave=now}
 render(false)
}
/* Original isometric scene renderer. Every structure is drawn independently from the game state. */
const canvas=$("island");let ctx=canvas.getContext("2d");let W=1000,H=650,TW=49,TH=25,OX=503,OY=105,screenScale=1,screenX=0,screenY=0,dpr=1,cw=0,ch=0,hits=[];
const P=(x,y,z=0)=>[OX+(x-y)*TW,OY+(x+y)*TH-z];
const pal={sand:"#fce29b",sandEdge:"#e7b770",grass:"#aedb78",grassDark:"#96cb68",path:"#f6edce",stone:"#e5cda0",water:"#45bebd"};
function poly(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function strokeLine(points,color,width=1){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()}
function ellipse(x,y,rx,ry,fill,stroke){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function round(x,y,w,h,r,fill,stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function diamond(x,y,w,h,z,col,edge){poly([P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)],col,edge)}
function block(x,y,w,h,z,hgt,top,left,right,stroke){let a=P(x,y,z+hgt),b=P(x+w,y,z+hgt),c=P(x+w,y+h,z+hgt),d=P(x,y+h,z+hgt),B=P(x+w,y,z),C=P(x+w,y+h,z),D=P(x,y+h,z);poly([d,c,C,D],left,stroke);poly([b,c,C,B],right,stroke);poly([a,b,c,d],top,stroke)}
function shaded(col,amount){let n=parseInt(col.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amount)),g=Math.max(0,Math.min(255,((n>>8)&255)+amount)),b=Math.max(0,Math.min(255,(n&255)+amount));return "#"+((r<<16)|(g<<8)|b).toString(16).padStart(6,"0")}
function shadow(x,y,w,h){diamond(x+.13,y+.16,w,h,0,"#487a5c35");diamond(x+.19,y+.22,w,h,0,"#36694e19")}
function roof(x,y,w,h,z,rise,col){let a=P(x-.12,y-.12,z),b=P(x+w+.12,y-.12,z),c=P(x+w+.12,y+h+.12,z),d=P(x-.12,y+h+.12,z),r1=P(x-.12,y+h*.5,z+rise),r2=P(x+w+.12,y+h*.5,z+rise);poly([r1,r2,c,d],col);poly([r1,a,b,r2],shaded(col,19));poly([b,r2,c],shaded(col,-18));strokeLine([r1,r2],shaded(col,34),2.5);for(let t=.15;t<1;t+=.18){let rx=x-.12+(w+.24)*t;strokeLine([P(rx,y+h*.5,z+rise),P(rx,y+h+.12,z)],shaded(col,-12)+"80",1.3)}if(winter)frostRoof(a,b,c,d,r1,r2)}
function facade(x,y,w,h,z,kind="front",col="#4b8f96"){let pts=kind==="front"?[P(x,y,z),P(x+w,y,z),P(x+w,y,z+h),P(x,y,z+h)]:[P(x,y,z),P(x,y+w,z),P(x,y+w,z+h),P(x,y,z+h)];if(panes)panes.push(pts);poly(pts,col,"#fff9de",1.7);let a=kind==="front"?P(x+w/2,y,z):P(x,y+w/2,z),b=kind==="front"?P(x+w/2,y,z+h):P(x,y+w/2,z+h);strokeLine([a,b],"#d4f1de",1)}
function door(x,y,w,z,h,kind="front"){let pts=kind==="front"?[P(x,y,z),P(x+w,y,z),P(x+w,y,z+h),P(x,y,z+h)]:[P(x,y,z),P(x,y+w,z),P(x,y+w,z+h),P(x,y,z+h)];poly(pts,"#527e7a","#fff1c8",1.6);let v=kind==="front"?P(x+w*.8,y,z+h*.5):P(x,y+w*.8,z+h*.5);ellipse(v[0],v[1],1.2,1.3,"#fbd476")}
function platform(x,y,w,h){shadow(x,y,w+.1,h+.1);block(x-.08,y-.08,w+.16,h+.16,0,6,"#f9edc8","#c9ad7e","#dfc195");}
function palm(x,y,size=1,phase=0){if(winter){fir(ctx,...P(x,y),size*.86,phase===1);return}let a=P(x,y),tr=36*size,xx=a[0]+5*size,yy=a[1]-tr;ellipse(a[0]+5,a[1]+1,14*size,6*size,"#38745624");strokeLine([a,[a[0]+3*size,a[1]-tr*.52],[xx,yy]],"#a98044",5*size);strokeLine([[a[0]-1,a[1]],[a[0]+1,a[1]-tr*.52],[xx-1,yy]],"#e1ba76",1.8*size);for(let k=1;k<5;k++){let q=k/5;strokeLine([[a[0]+q*4-2,a[1]-q*tr],[a[0]+q*4+2,a[1]-q*tr+1]],"#8d6b3f",1)}
 const leaves=[[-27,-5,-11,-13],[-24,9,-12,-6],[-12,-23,-5,-13],[9,-24,8,-12],[26,-12,12,-14],[29,5,14,-2],[14,17,11,1]];for(let i=0;i<leaves.length;i++){let [dx,dy,mx,my]=leaves[i],col=["#439c61","#288e60","#66b86a","#70c875","#40a667","#329e69","#2d8e60"][i];ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+mx*size,yy+my*size,xx+dx*size,yy+dy*size);ctx.quadraticCurveTo(xx+dx*.38*size,yy+dy*.7*size+6*size,xx,yy);ctx.fillStyle=col;ctx.fill();strokeLine([[xx,yy],[xx+dx*.76*size,yy+dy*.76*size]],shaded(col,26),.8)}
 ellipse(xx,yy,4*size,3*size,"#87c65c");ellipse(xx+3,yy+2,2*size,2*size,"#966944")}
function shrub(x,y,size=1,flower=false){let a=P(x,y);ellipse(a[0],a[1]+1,11*size,5*size,"#5a875033");ellipse(a[0]-5*size,a[1]-4*size,7*size,7*size,"#62b96f");ellipse(a[0]+4*size,a[1]-3*size,7*size,6*size,"#459d63");ellipse(a[0],a[1]-8*size,7*size,6*size,"#85ce76");if(winter)ellipse(a[0],a[1]-10*size,7*size,4*size,"#f7feff");if(flower){for(let i=0;i<3;i++){ellipse(a[0]+(i-1)*6*size,a[1]-5*size-(i%2)*5*size,2.4*size,2.4*size,i%2?"#fbe68e":"#ef9f93")}}}
function rock(x,y,s=1){let a=P(x,y);ellipse(a[0],a[1],10*s,4*s,"#52847c38");poly([[a[0]-8*s,a[1]-2*s],[a[0]-4*s,a[1]-9*s],[a[0]+4*s,a[1]-11*s],[a[0]+10*s,a[1]-4*s],[a[0]+6*s,a[1]+2*s],[a[0]-3*s,a[1]+3*s]],"#8faeaa");poly([[a[0]-8*s,a[1]-2*s],[a[0]-4*s,a[1]-9*s],[a[0]+4*s,a[1]-11*s],[a[0]+1*s,a[1]-2*s]],"#c5d6c6")}
function umbrella(x,y,color="#ff8f78",s=1){let a=P(x,y),b=P(x,y,25*s);ellipse(a[0]+3,a[1]+1,11*s,4*s,"#296b602b");strokeLine([a,b],"#fff4d2",2.5*s);let points=[];for(let i=0;i<8;i++){let t=Math.PI*2*i/8;points.push([b[0]+Math.cos(t)*18*s,b[1]+Math.sin(t)*8*s+6*s])}for(let i=0;i<8;i++)poly([[b[0],b[1]-5*s],points[i],points[(i+1)%8]],i%2?color:"#fff1c5");ellipse(b[0],b[1]-5*s,2*s,1.7*s,"#fcf9cc")}
function booth(x,y){platform(x,y,1.65,1.35);block(x,y,1.65,1.35,6,37,"#ffeab1","#f6d69d","#d6a86f");facade(x+.19,y+1.35,1.14,16,19,"front","#427c7a");facade(x+1.65,y+.32,.72,16,17,"side","#79c3bd");let a=P(x-.12,y+1.36,44),b=P(x+1.77,y+1.36,44),c=P(x+1.77,y+1.79,30),d=P(x-.12,y+1.79,30);for(let i=0;i<8;i++){let t=i/8,u=(i+1)/8,lerp=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];poly([lerp(a,b,t),lerp(a,b,u),lerp(d,c,u),lerp(d,c,t)],i%2?"#fff1c6":"#ed8370");}roof(x,y,1.65,1.35,43,20,"#ee9772");let sign=P(x+.84,y+1.34,48);round(sign[0]-19,sign[1]-9,38,12,4,"#fff3ca","#cd775c");ctx.fillStyle="#a45b44";ctx.font="800 8px system-ui";ctx.textAlign="center";ctx.fillText("JUS FRAIS",sign[0],sign[1]);umbrella(x+1.85,y+1.06,"#e8c35e",.89)}
function cabin(x,y,w=1.15,h=1.08,col="#f7d8aa",r="#d6a871",z=34){platform(x,y,w,h);block(x,y,w,h,6,z,"#ffe0ae",col,shaded(col,-28));door(x+.42*w,y+h,w*.31,6,z*.75);facade(x+.08*w,y+h,w*.24,15,12);facade(x+w,y+.25*h,h*.49,16,12,"side");roof(x,y,w,h,z+6,z*.63,r)}
function cabins(x,y){cabin(x+.05,y+.08,1.03,1.2,"#f5d2a2","#c99466",34);cabin(x+1.17,y+.28,.98,1.08,"#fce5b5","#d8aa72",29);diamond(x+.08,y+1.44,2.02,.34,4,"#ceab79");umbrella(x+.25,y+1.90,"#ec9675",.65);shrub(x+2.03,y+1.68,.7,true)}
function diving(x,y){platform(x,y,1.7,1.43);block(x,y,1.7,1.43,6,32,"#b8e3d1","#ecedc3","#89c9be");roof(x,y,1.7,1.43,38,19,"#38a9a7");door(x+.12,y+1.43,.44,6,23);facade(x+.73,y+1.43,.74,15,15);facade(x+1.7,y+.25,.82,14,16,"side");let a=P(x+1.78,y+.78,10);for(let i=0;i<3;i++){ctx.save();ctx.translate(a[0]+i*9,a[1]+i*4);ctx.rotate(.2);round(-4,-23,10,26,4,["#f2a456","#f7df65","#79cfd3"][i],"#f9f4d0");ctx.restore()}umbrella(x+.41,y+1.87,"#50b7be",.82)}
function restaurant(x,y){platform(x,y,2,1.55);block(x,y,2,1.55,6,45,"#ffe4b2","#f5d6ae","#d9b795");facade(x+.16,y+1.55,.62,14,23);door(x+.95,y+1.55,.40,6,35);facade(x+1.46,y+1.55,.38,16,22);facade(x+2,y+.14,.51,18,22,"side");facade(x+2,y+.82,.52,18,22,"side");roof(x,y,2,1.55,51,23,"#d66e60");block(x+.21,y+.15,.23,.30,64,15,"#ecd5b2","#c1a08a","#ad886f");let a=P(x+.52,y+1.87);ellipse(a[0],a[1],15,7,"#a8b48a");umbrella(x+.52,y+1.84,"#ec8e76",.75);umbrella(x+1.55,y+1.8,"#e7c56e",.75)}
function hotel(x,y){platform(x,y,1.70,1.49);block(x,y,1.70,1.49,6,79,"#f9f0c3","#efe4bc","#d0caab");for(let z=18;z<=65;z+=21){for(let k=0;k<3;k++)facade(x+.13+k*.48,y+1.49,.33,12,z);for(let k=0;k<2;k++)facade(x+1.70,y+.20+k*.65,.39,13,z,"side")}block(x-.08,y-.08,1.86,1.65,85,6,winter?"#f5fcff":"#6dc8aa","#46a394","#338f86");block(x+.29,y+.20,1.08,.95,91,9,"#f8e4ae","#dcbf87","#b6a16c");roof(x+.29,y+.20,1.08,.95,100,14,"#77ac78");door(x+.64,y+1.49,.43,6,17);umbrella(x+.26,y+1.81,"#e0c65e",.7)}
function marina(x,y){platform(x,y,1.77,1.55);block(x,y,1.77,1.55,6,37,"#f5e1b4","#eaf1de","#b1cfcd");roof(x,y,1.77,1.55,43,23,"#6b9fbb");door(x+.19,y+1.55,.47,6,27);facade(x+.84,y+1.55,.69,15,18);facade(x+1.77,y+.25,1.02,16,19,"side");for(let i=0;i<3;i++)block(x+1.85,y+.1+i*.54,.12,.12,0,15,"#e9bf7f","#a47a4e","#bc9353")}
const drawBuildings=[booth,cabins,diving,restaurant,hotel,marina];
const footprintWidths=[1.65,2.2,1.7,2,1.7,1.77];
function boat(x,y,t,col="#f6ad71",s=1,sail=false){let a=P(x,y),bob=Math.sin(t*1.6+x)*1.7;a[1]+=bob;let X=a[0],Y=a[1];ellipse(X,Y+6,25*s,9*s,"#147f9740");poly([[X-23*s,Y-4*s],[X+8*s,Y-12*s],[X+26*s,Y-2*s],[X+8*s,Y+9*s],[X-15*s,Y+3*s]],"#fff2d6");poly([[X-23*s,Y-4*s],[X-15*s,Y+3*s],[X+8*s,Y+9*s],[X+26*s,Y-2*s],[X+18*s,Y+7*s],[X+2*s,Y+13*s],[X-17*s,Y+7*s]],col);poly([[X-15*s,Y-3*s],[X+6*s,Y-8*s],[X+17*s,Y-2*s],[X+6*s,Y+4*s]],"#d5b68b");if(sail){strokeLine([[X,Y+2*s],[X,Y-40*s]],"#886a41",2.3*s);poly([[X-1,Y-39*s],[X-18*s,Y-3*s],[X-1,Y+1*s]],"#fff5d5");poly([[X+1,Y-35*s],[X+16*s,Y-3*s],[X+1,Y+2*s]],"#78d4ce")}else{round(X-2*s,Y-14*s,14*s,10*s,2,"#fff1d2");round(X+2*s,Y-12*s,8*s,4*s,1,"#69b0b4")}}
function dock(){block(-.95,3.54,1.1,1.73,-4,9,"#daba82","#a77e4f","#c09659");block(-2.2,4.0,1.38,.8,-4,8,"#dcbb83","#a77e4f","#c09659");for(let x=-2.18;x<.1;x+=.21)strokeLine([P(x,4.02,5),P(x,4.78,5)],"#a47b4670",1.6);for(let y of [3.58,5.2])for(let x of [-.9,.05])block(x-.045,y-.045,.11,.11,-8,26,"#e6c997","#96794f","#b6935c")}
function beachChair(x,y,dir=0){let a=P(x,y);diamond(x,y,.44,.67,2,"#baac86");diamond(x+.02,y+.02,.40,.48,7,"#fff1c6");diamond(x+.02,y+.13,.40,.10,7,"#76c9be");diamond(x+.02,y+.40,.40,.09,7,"#76c9be")}
const decor=[
 [.55,1.1,"p",1.1],[.48,2.75,"p",.9],[.7,6.65,"p",1.02],[1.1,7.28,"p",.84],[2.5,7.55,"p",.92],[4.15,7.56,"p",1.13],[6.4,7.56,"p",1],[8.65,7.54,"p",1.12],[9.58,6.6,"p",.9],[9.69,3.5,"p",.99],[9.1,.38,"p",1],[6.85,.49,"p",.95],[4.35,.55,"p",1.03],[1.5,.51,"p",.85],
 [1.1,1.45,"s",.95],[3.77,1.23,"s",.9],[4.03,5.62,"s",.8],[5.01,7.18,"s",.8],[7.54,1.3,"s",.9],[7.5,5.55,"s",.82],[8.85,4.43,"s",.8],[1.1,5.01,"s",1],[2,4.12,"s",.66],[.28,7.1,"r",1],[9.7,.54,"r",.85],[.16,.68,"r",.8],[9.7,7.3,"r",.9]
];
function label(i,b,can){let d=defs[i],height=b.lv?([90,86,82,101,135,95][i]*sizeFactor(b.lv)+13):66,v=P(d.x+footprintWidths[i]*.54,d.y+.81,height);let chosen=selected===i;
if((hideLabels||screenScale<.6)&&!chosen&&!pressure(state(),i)){
 const pos=P(d.x+footprintWidths[i]*.5,d.y+.8)
 hits.push({i,bx:pos[0]-78,by:pos[1]-height-10,bw:156,bh:height+46})
 return
}
let text=b.lv?d.short+"  ·  "+b.lv+(pressure(state(),i)?"  !":""):d.short;ctx.font="800 "+Math.min(23,Math.max(13,12/screenScale))+"px system-ui";let wid=ctx.measureText(text).width+25;let xx=v[0]-wid/2,yy=v[1]-16;ctx.shadowColor="#174b4450";ctx.shadowBlur=6;ctx.shadowOffsetY=3;round(xx,yy,wid,25,9,pressure(state(),i)?"#aa472c":chosen?"#174b4d":b.lv?"#fffbed":"#f5f2d9",chosen?"#fff0a5":b.lv?"#ffffff":"#e5d7a9");ctx.shadowColor="transparent";ctx.shadowBlur=0;ctx.shadowOffsetY=0;poly([[v[0]-5,yy+24],[v[0]+5,yy+24],[v[0],yy+30]],chosen?"#174b4d":"#fffbed");ctx.fillStyle=chosen||pressure(state(),i)?"#fff8dd":b.lv?"#38695c":can?"#8b682d":"#455e53";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,v[0],yy+12.5);ctx.textBaseline="alphabetic";let p=P(d.x+footprintWidths[i]*.5,d.y+.8,0);hits.push({i,x:xx-3,y:yy-3,w:wid+6,h:31,bx:p[0]-63,by:p[1]-height-10,bw:126,bh:height+41});if(b.lv&&b.manager){ellipse(xx+wid-4,yy-3,8,8,"#36aa74","#f9f4ce");ctx.fillStyle="#fff";ctx.font="900 10px system-ui";ctx.fillText("✓",xx+wid-4,yy+.4)}}
function burst(i,msg){let d=defs[i];let p=P(d.x+.9,d.y+.75,msg.startsWith('+')?36:70);particles.push({x:p[0],y:p[1],msg,at:performance.now()})}
let previousFrame=-100,viewportDirty=true
if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>viewportDirty=true).observe(canvas)
window.addEventListener("resize",()=>viewportDirty=true)
function draw(time){
 requestAnimationFrame(draw)
 if(document.hidden||!arrival.hidden||landscape.matches||time-previousFrame<(compact.matches&&document.body.classList.contains("managing")?48:15))return
 previousFrame=time
 if(modalType==="visit"){roomFrame(time/1000);return}
 let t=time/1000;if(viewportDirty){viewportDirty=false;const rect=canvas.getBoundingClientRect();cw=rect.width;ch=rect.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(cw*dpr));canvas.height=Math.max(1,Math.round(ch*dpr))}
 ctx.setTransform(dpr,0,0,dpr,0,0);let bg=ctx.createLinearGradient(0,0,cw,ch);bg.addColorStop(0,winter?"#337ba1":"#78d8c8");bg.addColorStop(.45,winter?"#3697b6":"#50c6bd");bg.addColorStop(1,winter?"#124767":"#2fa9ad");ctx.fillStyle=bg;ctx.fillRect(0,0,cw,ch);
 // Reflections scattered across the water.
 for(let k=0;k<62;k++){let x=((k*167.3+Math.sin(k*21)*50)%Math.max(1,cw)+cw)%Math.max(1,cw),y=((k*71.8+30)%Math.max(1,ch));ctx.globalAlpha=.12+.07*Math.sin(t*.6+k);strokeLine([[x,y],[x+10+(k%5)*8,y+1],[x+20+(k%5)*8,y-1]],"#e5fff2",1.6);ctx.globalAlpha=1}
 camera();ctx.translate(screenX,screenY);ctx.scale(screenScale,screenScale);hits=[];shoals(t);seaLife(t);drawVoyage(state(),t);
 // Seagrass and reef patches submerged off the shore.
 for(let k=0;k<8;k++){let x=k<4?85+k*33:805+(k-4)*28,y=k<4?440+Math.sin(k*2)*28:180+Math.sin(k*2)*31;ellipse(x,y,27,13,"#27989d25");ellipse(x-9,y+2,11,5,"#227b9423");for(let q=0;q<3;q++)strokeLine([[x+7*q-6,y+4],[x+7*q-9,y-5],[x+7*q-4,y-8]],"#278d8c52",2)}
 ferry(state(),t);boat(12.3+coastStage(state())*.24,3.1,t,"#5fbcbb",.9,true);boat(6.7,10.64+coastStage(state())*.24,t,"#f3c470",.82,true);drawGround(t);
 let s=state(),objects=[];drawIsles(s,t);
 for(let [x,y,type,sz] of decor)objects.push({sort:x+y,fn:()=>type==="p"?palm(x,y,sz,x===4.15||x===1.5||x===9.1?1:0):type==="r"?rock(x,y,sz):shrub(x,y,sz,true)});
 // Beach furniture and amenities.
 objects.push({sort:2.1+7.5,fn:()=>{umbrella(2.1,7.1,"#ef927b",.73);beachChair(2.38,7.2)}});
 objects.push({sort:7.95+7.25,fn:()=>{umbrella(7.7,7.2,"#65c5c6",.78);beachChair(7.99,7.3)}});
 defs.forEach((d,i)=>objects.push({sort:d.x+d.y+1.5,fn:()=>{let b=s.b[i],can=s.cash>=upgradeCost(i,s);if(selected===i){diamond(d.x-.24,d.y-.25,footprintWidths[i]+.48,2.08,3,"#fff0a860","#fbffc9");strokeLine([P(d.x-.24,d.y-.25,3),P(d.x+footprintWidths[i]+.24,d.y-.25,3),P(d.x+footprintWidths[i]+.24,d.y+1.83,3),P(d.x-.24,d.y+1.83,3),P(d.x-.24,d.y-.25,3)],"#fff3a7",3)}drawLot(i,b,can,t)}}));
 promenade(objects,s,t);drawPeople(s,objects,t);
 objects.sort((a,b)=>a.sort-b.sort).forEach(o=>o.fn());lightScene(s,t);defs.forEach((d,i)=>label(i,s.b[i],s.cash>=upgradeCost(i,s)));
 snow(ctx,cw,ch,t,dpr);confetti(time);particles=particles.filter(p=>time-p.at<1450);for(let p of particles){let age=(time-p.at)/1450;ctx.globalAlpha=1-age;ctx.font="900 21px system-ui";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#fff9d6";ctx.strokeText(p.msg,p.x,p.y-age*55);ctx.fillStyle="#1a8763";ctx.fillText(p.msg,p.x,p.y-age*55);ctx.globalAlpha=1}
}
canvas.addEventListener("click",e=>{if(suppress)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-screenX)/screenScale,y=(e.clientY-r.top-screenY)/screenScale;let hit=[...hits].reverse().find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)||[...hits].reverse().find(h=>x>=h.bx&&x<=h.bx+h.bw&&y>=h.by&&y<=h.by+h.bh);if(hit){selected=hit.i;tab="buildings";render(true);if(!compact.matches)document.querySelector('[data-id="'+hit.i+'"]')?.scrollIntoView({block:"nearest"})}});
function boot(){lighting(solo);resetView();if(!newIsland&&seconds>1){offline=baseRate(solo)*seconds*.65;earn(solo,offline)}solo.last=Date.now();
render(true);requestAnimationFrame(draw);setInterval(tick,200);if(!getStored("lagon-arrival")||newIsland||(winter&&getStored("snow-flight")!==season))beginFlight();save();if(offline>0&&seconds>45){modal('<div class="trophy">🌴</div><h2 id="modalTitle">Bon retour sur l’île !</h2><p>Votre complexe a continué à générer des revenus pendant votre absence.</p><div class="score">Revenus hors ligne <b>+'+money(offline)+'</b></div><button class="action" data-close>Récupéré !</button>',"offline")}
}
