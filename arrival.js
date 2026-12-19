const birds=new Audio('https://audiocdn.epidemicsound.com/lqmp3/01KJAF2YCZQV2RQM71EDJF2CBY.mp3')
birds.loop=true
birds.volume=(getStored('lagon-volume')??35)/100
let unlocked=false
function playBirds(){
 if(document.hidden||!birds.volume){birds.pause();return}
 if(birds.paused)birds.play().then(()=>unlocked=true).catch(()=>{unlocked=false})
}
function volumeBirds(v){birds.volume=v/100;try{localStorage.setItem('lagon-volume',v)}catch{}playBirds()}
for(const event of ['click','keydown'])document.addEventListener(event,()=>{if(!unlocked)playBirds()},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)birds.pause();else if(unlocked)playBirds()})
const frame=$('flight'),c=frame.getContext('2d'),arrival=$('arrival')
let start,stage,anim
function beginFlight(){
 cancelAnimationFrame(anim)
 if(newIsland)solo.pendingIntro=true
 $('game').inert=true;arrival.hidden=false
 start=performance.now()-(matchMedia('(prefers-reduced-motion: reduce)').matches?6500:0)
 stage=-1
 $('speaker').textContent=winter?'Noël au lagon':'Île du Lagon'
 $('line').textContent=winter?'Sous les aurores boréales, le ponton s’illumine…':'Votre hydravion approche du ponton…'
 $('advance').textContent='Atterrir'
 $('advance').focus()
 anim=requestAnimationFrame(scene)
}
function finishFlight(){
 arrival.hidden=true;$('game').inert=false;cancelAnimationFrame(anim)
 if(newIsland){solo.pendingIntro=false;lastTick=Date.now();newIsland=false;save()}
 try{localStorage.setItem('lagon-arrival','true');if(winter)localStorage.setItem('snow-flight',JSON.stringify(season))}catch{}
 if(offline>0&&!$('modal').classList.contains('hidden'))$('closeModal').focus()
}
function talk(i){
 stage=i;$('speaker').textContent='Maya · Pilote du lagon'
 $('line').textContent=winter?[
 'Bienvenue au lagon ! Je suis Maya. J’ai caché trois cadeaux sous le sapin. Pour les ouvrir, fais repartir tes visiteurs avec le sourire.',
 newIsland?'Tes 80 $ suffisent pour améliorer la buvette. Les clients seront servis plus vite et chaque jus rapportera le double.':'Ton île est intacte sous la neige. Surveille les files et améliore le service pour garder tes visiteurs de bonne humeur.',
 'Touche le flocon sur la carte pour réclamer tes cadeaux après 5, 25 et 75 clients satisfaits. Joyeux Noël !'
 ][i]:[
 'Bienvenue au lagon ! Je suis Maya. Tu vois la petite buvette entre les palmiers ? C’est là que ton aventure commence.',
 'Au départ, tu as 80 $. Améliore la buvette pour doubler le prix du jus. Les clients du bateau paient après le service.',
 'Les ventes continuent pendant ton absence. Avec tes premiers bénéfices, ouvre les cabanes de plage pour 300 $ !'
 ][i]
 $('advance').textContent=i===2?'Jouer':'Suite'
}
$('advance').onclick=()=>{if(stage<0){start=performance.now()-6500;talk(0)}else if(stage<2)talk(stage+1);else finishFlight()}
$('skipFlight').onclick=finishFlight
document.addEventListener('keydown',e=>{if(!arrival.hidden&&e.key==='Escape')finishFlight()})
const clamp=v=>Math.min(1,Math.max(0,v))
function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function shape(color,...pts){c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
function line(color,width,...pts){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke()}
function pilot(x,y,k,t){
 c.save();c.translate(x,y);c.scale(k,k)
 const step=t<6.2?Math.sin(t*15)*7:0
 oval(0,0,31,6,'#123b4244')
 for(let j of [-1,1]){
 line('#25455b',13,j*9,-37,j*10+step*j,-7)
 box(j*10+step*j-8,-10,19,10,5,'#183344')
 line('#aa5d3c',10,j*18,-61,j*26,j===1&&t>6.2?-80+Math.sin(t*5)*4:-39)
 }
 box(-21,-74,42,44,10,'#fff6dd');box(-20,-41,40,6,2,'#674436')
 shape('#e45c41',-13,-73,14,-73,0,-58,-4,-48,-10,-48,-6,-61)
 oval(0,-95,32,34,'#4d302c');oval(0,-91,28,27,'#c87c50')
 for(let j of [-1,1]){oval(j*11,-94,3,4,'#35282b');oval(j*17,-86,5,3,'#eb986d')}
 c.beginPath();c.arc(0,-87,8,.35,2.8);c.strokeStyle='#773c2b';c.lineWidth=2.8;c.stroke()
 box(-31,-130,62,27,13,'#fff6df');box(-32,-112,64,9,4,'#193f50');oval(0,-119,7,6,'#f8bb42')
 if(winter){
  shape('#c02540',-31,-109,-22,-137,3,-150,38,-124,15,-128,29,-110)
  oval(38,-124,9,9,'white');box(-32,-115,64,11,5,'#fffaf4')
  box(-22,-75,44,10,5,'#cc263e');box(10,-71,9,28,3,'#cf2941');box(10,-52,9,4,0,'#ffecbc')
 }
 c.restore()
}
function scene(now){
 const t=still.matches?6.5:Math.max(0,(now-start)/1000),w=frame.clientWidth,h=frame.clientHeight,d=Math.min(devicePixelRatio,2)
 if(frame.width!==Math.round(w*d)||frame.height!==Math.round(h*d)){frame.width=Math.round(w*d);frame.height=Math.round(h*d)}
 const reserve=Math.min(h*.42,w<600?223:168),s=Math.min(w/660,(h-reserve-10)/415),Y=(h-reserve)*.51
 c.setTransform(d,0,0,d,0,0)
 let sky=c.createLinearGradient(0,0,0,Y);sky.addColorStop(0,'#52b9da');sky.addColorStop(1,'#ffecb4');box(0,0,w,h,0,sky)
 c.translate(w/2,Y);c.scale(s,s)
 if(winter)polarSky(w/(2*s)+1,Y/s+1,t);else{
 oval(178,-122,57,57,'#fff5b2')
 for(let j=-4;j<5;j++){
 let a=j*300+Math.sin(j)*51+Math.sin(t*.15)*12,b=-170+Math.cos(j*7)*45
 oval(a,b,78,13,'#fff9e8');oval(a-19,b-13,30,27,'#fff9e8');oval(a+12,b-7,35,19,'#fff9e8')
 }
 for(let j=-10;j<=10;j++){let x=j*160;oval(x,20,149,60+38*Math.cos(j*2),'#66b4a1');oval(x+50,29,149,48+26*Math.sin(j),'#349987')}
 }
 let sea=c.createLinearGradient(0,0,0,270);sea.addColorStop(0,winter?'#428aa4':'#60d7c6');sea.addColorStop(1,winter?'#0c294d':'#168fab');box(-w/s,0,2*w/s,h/s,0,sea)
 for(let i=0;i<95;i++){let x=Math.sin(47*i)*w/s*.54+9*Math.sin(i+t),y=(i*41)%350;oval(x,y,6+i%23,1.4,'#dbfff877')}
 if(winter){
  for(let i=0;i<36;i++)oval(178+Math.sin(i*53+t)*i*.93,i*3.1,3+i%9,1.3,'#ffe9a773')
  oval(463,47,285,23,'#dcebff')
  for(let j=0;j<8;j++)fir(c,201+j*55,47+Math.cos(j*2)*8,1.1+.68*Math.sin(j*21),j%3===0,t)
 }else{
 oval(463,47,285,23,'#f8db94')
 for(let j=0;j<7;j++){
 let x=233+j*67,y=42+j%3*5,H=78+35*Math.sin(j*8)
 line('#956237',9,x,y,x-9,y-H*.6,x-24,y-H)
 for(let a=-2;a<=2;a++){c.save();c.translate(x-24,y-H);c.rotate(a*.8);oval(0,-29,10,37,a%2?'#218465':'#4aab63');c.restore()}
 }
 }
 // Ponton en bois au premier plan
 for(let i=0;i<16;i++){
 let x=-93+52*i
 shape('#945d3d',x-11,164,x+44,164,x+44,183,x-11,183)
 shape(i%2?'#efbd76':'#f6ce8b',x,103,x+51,103,x+42,163,x-10,163)
 if(i%3===0){box(x+10,170,23,85,5,'#80553d');oval(x+21,170,12,5,'#bb835a')}
 oval(x+3,156,2,2,'#ac8257')
 }
 const u=clamp(t/4.4),land=clamp(t/3.2),q=clamp((t-4.45)/1.75)
 let x=-50-830*(1-u)**2,y=35-201*(1-land)**1.55+Math.sin(t*2)*2
 if(winter){pierReflections(t);frostPier(t,q)}
 oval(x,105,172,10,'#18798855')
 littleWaves(t,x,y)
 if(t>2.9&&t<4.4)for(let i=0;i<23;i++)oval(x-150-i*6,97-Math.abs(Math.sin(t*9+i))*24*(1-u)*3,6,3,'#ecfff7')
 c.save();c.translate(x,y);c.rotate(-.08*(1-land))
 const red=winter?'#c72943':'#e95f40',white='#fff7de',ink='#17485b'
 for(let i of [-93,78])line(ink,7,i,26,i+16,59)
 box(-148,51,290,18,9,ink);box(-148,50,290,10,5,white)
 shape(red,-160,4,-222,-92,-184,-92,-104,-10)
 shape(white,-205,-65,-171,-65,-158,-52,-197,-52)
 shape(white,-213,-15,-122,-17,-80,-36,116,-36,157,-15,169,4,144,26,-67,27,-211,1)
 oval(120,1,44,26,white)
 shape(red,-211,-5,159,1,151,15,-74,15)
 shape(ink,96,-33,115,-33,146,-13,96,-13)
 for(let i=-87;i<94;i+=36)box(i,-27,24,20,6,ink)
 box(2,-28,40,52,5,t>4.3?ink:'#e9cd9f')
 if(t>4.3){box(-24,-28,26,51,4,white);box(-20,-23,18,16,4,ink)}
 line(ink,5,-91,6,-36,-46);line(ink,5,81,3,44,-45)
 box(-140,-55,250,15,7,red);box(-137,-55,235,6,3,white)
 box(149,-18,24,40,10,red)
 let spin=45*Math.sin(Math.min(t,4.4)*33)
 line(ink,6,177,-spin,177,spin);oval(176,0,9,8,'#ffbb48')
 c.restore()
 if(t>4.45)pilot(-28+q*158,57+q*92-Math.sin(q*Math.PI)*13,.39+q*.61,t)
 if(winter)flightEffects(t,x,y,q,w,h,d)
 if(t>=6.2&&stage<0)talk(0)
 anim=requestAnimationFrame(scene)
}
boot()
