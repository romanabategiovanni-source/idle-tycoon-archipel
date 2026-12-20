"use strict"
function winterYear(now=new Date()){
 const m=now.getMonth()
 return m===11?now.getFullYear():m===0&&now.getDate()<=6?now.getFullYear()-1:0
}
let season=winterYear()
let winter=!!season
const still=matchMedia('(prefers-reduced-motion: reduce)')
let falling=getStored('winter-flakes')??true
const giftGoals=[5,25,75]
function seasonal(s){
 if(!season)return null
 if(s.christmas?.year!==season)s.christmas={year:season,base:port(s).happy,prize:Math.ceil(baseRate(s)*12),step:0}
 return s.christmas
}
function countdown(s){
 const m=seasonal(s)
 return m?Math.max(0,port(s).happy-m.base):0
}
function giftReady(s){const m=seasonal(s);return !!m&&m.step<3&&countdown(s)>=giftGoals[m.step]}
function winterStatus(s){
 const year=winterYear()
 if(year!==season){season=year;winter=!!year;ground=null;lots.length=0;travelers.clear()}
 document.body.classList.toggle('winter',winter)
 const btn=$('xmas')
 btn.hidden=!winter
 if(!winter)return
 const g=seasonal(s)
 const text=g.step===3?'Noël · 3/3 cadeaux':giftReady(s)?'Noël · Ouvrir le cadeau':'Noël · '+countdown(s)+' / '+giftGoals[g.step]
 if(btn.textContent!==text)btn.textContent=text
 btn.classList.toggle('reward',giftReady(s))
}
function winterPanel(s){
 if(!winter)return ''
 const g=seasonal(s),n=countdown(s),done=g.step===3
 return '<div class="daily festive"><h3>Noël au lagon</h3><p>Du 1ᵉʳ décembre au 6 janvier inclus</p><p>'+ (done?'Les trois cadeaux sont ouverts. Joyeux Noël !':'Fais repartir '+giftGoals[g.step]+' clients satisfaits. Les attentes courtes comptent !')+'</p><div class="parcels">'+giftGoals.map((goal,i)=>'<span class="'+(i<g.step?'taken':i===g.step?'current':'')+'">'+(i<g.step?'✓':goal+' ♥')+'<br>'+money(g.prize*[1,3,7][i])+'</span>').join('')+'</div>'+(done?'':'<progress max="'+giftGoals[g.step]+'" value="'+Math.min(giftGoals[g.step],n)+'"></progress><button id="unwrap" '+(giftReady(s)?'':'disabled')+'>'+(giftReady(s)?'Ouvrir mon cadeau':n+' / '+giftGoals[g.step]+' clients satisfaits')+'</button>')+'</div>'
}
$('xmas').onclick=()=>{dockOpen('missions');$('panel').querySelector('.festive')?.scrollIntoView({block:'start'})}
$('panel').addEventListener('click',e=>{
 if(e.target.id!=='unwrap'||!giftReady(solo))return
 const g=seasonal(solo),amount=g.prize*[1,3,7][g.step++]
 earn(solo,amount);save();ping('coin');render(true)
 modal('<div class="trophy">🎁</div><h2 id="modalTitle">Cadeau de Noël · '+g.step+'/3</h2><div class="score">Ajouté au trésor <b>+'+money(amount)+'</b></div><button class="action" data-close>Merci Maya !</button>')
})
$('modalBody').addEventListener('click',e=>{
 if(e.target.id!=='flakes')return
 falling=!falling
 try{localStorage.setItem('winter-flakes',JSON.stringify(falling))}catch{}
 settings()
})
function glitter(g,x,y,r,color='#ffe795'){
 g.fillStyle=color;g.beginPath()
 for(let j=0;j<8;j++){const a=j*Math.PI/4,d=j%2?r*.27:r;g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}
 g.closePath();g.fill()
}
function glow(g,x,y,r,color){
 const light=g.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color);light.addColorStop(1,'#ffb35400')
 g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r)
}
function snow(g,w,h,t,d,cinema=false){
 if(!winter||!falling||still.matches)return
 g.save();g.setTransform(d,0,0,d,0,0)
 const count=Math.min(cinema?210:108,Math.ceil(w*h/(cinema?2100:4200)))
 for(let k=0;k<3;k++){
  g.beginPath();g.fillStyle=['#ffffff70','#ffffffac','#ffffffe0'][k]
  for(let i=k;i<count;i+=3){
   const x=((i*173.7+Math.sin(i*17)*83+t*(8+k*5)+Math.sin(i+t*.9)*11+300)%(w+38))-19
   const y=(i*91.37+t*(17+17*k+i%11))%(h+16)-8,r=(.65+k*.65)*(cinema?1.26:1)
   g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2)
  }
  g.fill()
 }
 g.restore()
}
function fir(g,x,y,size,lights=false,t=0){
 g.save();g.translate(x,y);g.scale(size,size)
 g.fillStyle='#784a38';g.fillRect(-4,-15,8,15)
 for(let j=0;j<3;j++){
  const w=24-j*5,b=-8-j*15
  g.fillStyle=['#075455','#0a6960','#147567'][j]
  g.beginPath();g.moveTo(-w,b);g.lineTo(0,b-32);g.lineTo(w,b);g.quadraticCurveTo(0,b+9,-w,b);g.fill()
  g.fillStyle='#ebfbff';g.beginPath();g.moveTo(-w*.86,b-5);g.lineTo(0,b-33);g.lineTo(w*.86,b-5)
  for(let n=3;n>=-3;n--)g.lineTo(n*w*.23,b-10+(n%2===0?0:5))
  g.fill()
  if(lights)for(let k=-1;k<=1;k++){
   let a=k*w*.56,v=b-1-k*2
   g.fillStyle=['#ff5264','#ffcb4e','#ffefd2'][(k+j+1)%3];g.beginPath();g.arc(a,v,2.4,0,7);g.fill()
   glow(g,a,v,7,'#ffd77b88')
  }
 }
 if(lights){glow(g,0,-70,18,'#ffcb59cd');glitter(g,0,-70,8+Math.sin(t*2),'#ffdf67')}
 g.restore()
}
function frostRoof(a,b,c,d,r1,r2){
 const mix=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]
 poly([a,b,r2,r1],'#bfdfef')
 const edge=[]
 for(let j=0;j<=16;j++){
  const u=j/16,v=.79+.08*Math.sin(j*2.7)
  edge.push(mix(mix(r1,r2,u),mix(d,c,u),v))
 }
 poly([r1,...edge,r2],'#f4fcff')
 strokeLine(edge,'#d7eaf6',3)
 strokeLine([r1,r2],'#ffffff',4)
 strokeLine([d,c],'#1b6359',3)
 for(let j=0;j<=8;j++){
  const [x,y]=mix(d,c,j/8)
  ellipse(x,y+2,2.5,2.8,['#fc5151','#ffea71','#7be3db'][j%3])
 }
}
function iceTrail(){
 for(let j=0;j<45;j++){
  let a=P(-1.85+j*.25,4.35+(j%2?.09:-.09)+.09*Math.sin(j),6)
  ellipse(...a,2.4,1.3,'#88b6d685')
 }
 for(let [x,y] of [[.35,3.55],[4.8,4.88],[7.02,3.42],[3.78,6.83],[8.95,4.92]]){
  const [a,b]=P(x,y,5)
  strokeLine([[a,b],[a,b-28]],'#28526a',3);round(a-5,b-38,10,12,2,'#ffe79d','#315870')
  glow(ctx,a,b-32,17,'#ffc347b0');ellipse(a,b-39,7,2.6,'white')
 }
}
function parcel(g,x,y,w,color){
 g.fillStyle=color;g.fillRect(x,y-w*.81,w,w*.81)
 g.fillStyle='#ffdf86';g.fillRect(x+w*.4,y-w*.81,w*.19,w*.81);g.fillRect(x-1,y-w*.68,w+2,w*.12)
 for(let i of [-1,1]){g.beginPath();g.ellipse(x+w*.5+i*w*.13,y-w*.88,w*.15,w*.08,i*.5,0,7);g.fill()}
}
function polarSky(w,h,t){
 const grad=c.createLinearGradient(0,-h,0,0)
 grad.addColorStop(0,'#071738');grad.addColorStop(.58,'#134674');grad.addColorStop(.86,'#5795ae');grad.addColorStop(1,'#ffd3ab')
 box(-w,-h,2*w,h+1,0,grad)
 for(let i=0;i<96;i++){
  let x=Math.sin(79*i)*w,y=-h*(.1+.89*(i*.617%1))
  if(i%8===0)glitter(c,x,y,2.7+1.4*Math.cos(i+t*2),'#f9edc9')
  else oval(x,y,.95,.95,'#fcfffbc7')
 }
 for(let j=0;j<2;j++){
  const y=-h*(.48+j*.12),g=c.createLinearGradient(0,y-140,0,y+60)
  g.addColorStop(0,'#70e1e000');g.addColorStop(.65,j?'#8f9bff36':'#6fffd852');g.addColorStop(1,'#a1ffe900')
  c.fillStyle=g;c.beginPath();c.moveTo(-w,y-170)
  for(let n=0;n<=100;n++){let x=w*(n/50-1);c.lineTo(x,y+47*Math.sin(x*.008+t*.35+j)+20*Math.sin(x*.014+t*.24))}
  c.lineTo(w,y-170);c.fill()
 }
 const my=-Math.min(155,h*.64)
 glow(c,178,my,119,'#fff5b579');oval(178,my,43,43,'#fff2c8')
 for(let j=-5;j<=5;j++){
  const a=j*231+20,b=-90+40*Math.sin(j*21)
  shape('#476792',a-182,5,a,b,a+152,6)
  shape('#d3e6fb',a-88,b*.50,a,b,a+74,b*.5,a+32,b*.66,a+20,b*.54,a-11,b*.74,a-42,b*.55,a-53,b*.62)
 }
 for(let i=-48;i<49;i++)fir(c,i*24,7,.33+.38*Math.abs(Math.sin(i*49)))
 let u=t%9
 if(u<1.6&&!still.matches){
  const x=-w*.83+u*w*.8,y=-h*.85+u*92
  line('#ffe6ae80',2,x-82,y-18,x,y);glitter(c,x,y,6)
 }
}
function frostPier(t,q){
 shape('#c4dced',-93,105,780,105,780,169,-103,169)
 shape('#eefbff',-93,100,780,100,780,160,-103,160)
 for(let i=0;i<39;i++){
  const x=-93+i*19
  oval(x,159,11,5+Math.sin(i*1.6)*3,'#f8feff')
  if(i%3===0)shape('#cef1ff',x,162,x+3,175+i%8,x+6,161)
 }
 for(let i=0;i<9*q;i++)oval(-24+17*i,117+3*i+(i%2?5:-3),5,2.5,'#abcadf')
 for(let j=0;j<7;j++){
  const x=-67+156*j
  oval(x,170,14,5,'#ecfbff')
  c.beginPath();c.moveTo(x,176);c.quadraticCurveTo(x+78,216,x+156,176);c.strokeStyle='#173e44';c.lineWidth=3;c.stroke()
  for(let k=1;k<8;k++){
   let f=k/8,a=x+156*f,b=180+80*f*(1-f)
   glow(c,a,b,13+2*Math.sin(t*3+k),'#ffc350a5')
   oval(a,b,3.8,5,['#ff6269','#ffeaa3','#68ffd9'][k%3])
  }
 }
 fir(c,246,132,2.16,true,t)
 parcel(c,188,148,34,'#c02b47');parcel(c,224,151,23,'#0e8a77');parcel(c,255,148,42,'#e35249')
}
function littleWaves(t,x,y){
 for(let j=0;j<3;j++){
  let f=(t*.65+j/3)%1
  c.globalAlpha=(1-f)*.65;c.beginPath();c.ellipse(x,y+63,137+93*f,6+17*f,0,0,7);c.strokeStyle='#dbfaff';c.lineWidth=2;c.stroke()
 }
 c.globalAlpha=1
 if(t>2.65&&t<4.8){
  for(let i=0;i<48;i++){
   let f=(t-2.65+i*.171)%1
   oval(x+88-i*5-80*f,98-(1-f)*f*(42+i%6*15),2.6*(1-f),2.6*(1-f),'#e2ffff')
  }
 }
}
function flightEffects(t,x,y,q,w,h,d){
 if(!still.matches){
  glow(c,x+155,y+1,25+5*Math.sin(t*5),'#ffe380ba')
  glow(c,x-216,y-89,12,'#ff5537a0')
  if(q>.95){
   const f=t%2
   for(let j=0;j<3;j++)oval(151+10*f+j*4,64-f*15-j*2,4+2*f,3+f,'rgba(250,255,255,'+(.24-f*.12)+')')
  }
 }
 snow(c,w,h,t,d,true)
}
function pierReflections(t){
 for(let k=0;k<11;k++){
  const x=-62+k*40
  for(let n=0;n<11;n++){
   c.globalAlpha=.38*(1-n/11)
   oval(x+Math.cos(k+3*n+t*1.6)*(n+3),254+n*8+4*Math.sin(k+t),4+n*.55,1.3,['#ff8b79','#ffd968','#73ffdb'][k%3])
  }
 }
 c.globalAlpha=1
}
function winterGuest(a,b,id){
 const red=id%2?'#c3304a':'#276299'
 round(a-7,b-30,14,7,4,red)
 round(a-8,b-26,16,3,1.5,'#fff9e0')
 ellipse(a,b-31,2.7,2.7,'#fff9e0')
 round(a-6,b-16,12,3,1.5,red)
}
function snowFriend(x,y){
 let [a,b]=P(x,y,5)
 ellipse(a,b,17,5,'#8fbad1')
 ellipse(a,b-11,13,14,'#dcf2ff','#98c2dc')
 ellipse(a,b-12,11,12,'white')
 ellipse(a,b-29,10,10,'#f8fdff','#b3d5ec')
 round(a-11,b-24,22,5,2,'#d72c49')
 round(a+4,b-22,5,11,1,'#c11f43')
 round(a-12,b-37,24,4,2,'#233c59')
 round(a-8,b-46,16,10,2,'#233c59')
 for(let j of [-1,1])ellipse(a+j*4,b-30,1.5,1.5,'#273454')
 poly([[a,b-28],[a+12,b-26],[a,b-25]],'#ff872e')
 for(let h of [8,14])ellipse(a,b-h,1.7,1.7,'#314361')
}
