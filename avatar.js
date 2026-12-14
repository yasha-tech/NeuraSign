const canvas=document.getElementById('view'),g=canvas.getContext('2d')
const portrait=new Image(),handSheet=new Image()
const handArt={
 '5':[0,0,201,360,.44],flat:[420,0,612,360,.45],S:[850,0,1037,347,.41],
 D:[0,416,199,771,.46],W:[420,416,618,771,.46],U:[850,416,1026,771,.46],
 A:[0,835,233,1195,.43],O:[420,835,622,1183,.41],X:[850,835,1018,1185,.43]
}
handArt.B=handArt.flat
function presenterHand(a,key){
 const [x,y,cx,cy,s]=handArt[key.k],scale=s*(key.big?1.33:1)
 g.save()
 g.translate(...a.wrist)
 g.rotate(key.r+(1-key.h)*1.32)
 g.scale((a.i?1:-1)*scale,scale)
 const height=cy-y
 g.beginPath();g.moveTo(-218,-height);g.lineTo(218,-height)
 g.lineTo(218,-40);g.lineTo(74,-40)
 g.quadraticCurveTo(58,25,0,25);g.quadraticCurveTo(-58,25,-74,-40)
 g.lineTo(-218,-40);g.closePath();g.clip()
 g.drawImage(handSheet,x,y,410,height+26,x-cx,-height,410,height+26)
 g.restore()
}
portrait.onload=()=>{if(typeof render==="function")render()}
portrait.src='presenter.png'
const skin='#e9a685',shadow='#a4604e'
function oval(x,y,w,h,color,tilt=0){
 g.beginPath();g.ellipse(x,y,w,h,tilt,0,Math.PI*2);g.fillStyle=color;g.fill()
}
function shape(d,color,stroke=0){
 const path=new Path2D(d)
 if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.lineCap='round';g.lineJoin='round';g.stroke(path)}
 else{g.fillStyle=color;g.fill(path)}
}
function grad(x,y,x2,y2,...colors){
 const a=g.createLinearGradient(x,y,x2,y2)
 colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
}
function line(a,b,width,color){
 g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color;g.lineCap='round';g.lineWidth=width;g.stroke()
}
function limb(a,b,w1,w2,color){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
 g.save();g.translate(...a);g.rotate(angle)
 const len=Math.hypot(b[0]-a[0],b[1]-a[1])
 const brush=grad(0,-w1,0,w1,...color)
 shape('M0 '+(-w1)+' L'+len+' '+(-w2)+' L'+len+' '+w2+' L0 '+w1+'Z',brush)
 oval(0,0,w1,w1,brush);oval(len,0,w2,w2,brush);g.restore()
}
const openFingers=[[0,0],[25,-12],[46,-35],[60,-52],[67,-65],[29,-72],[33,-105],[34,-129],[35,-149],[8,-78],[9,-116],[10,-144],[11,-166],[-13,-74],[-15,-110],[-17,-136],[-19,-153],[-33,-64],[-38,-90],[-41,-110],[-44,-126]]
function letterPose(l,t){
 const p=openFingers.map(([x,y])=>[x,y])
 const straight={B:'1234',D:'1',F:'234',G:'1',H:'12',I:'4',J:'4',K:'12',L:'1',P:'12',Q:'1',R:'12',U:'12',V:'12',W:'123',Y:'4',Z:'1'}[l]||''
 for(let i=1;i<=4;i++){
  const k=4*i+1,[x,y]=p[k]
  if(!straight.includes(String(i))){
   p[k+1]=[x,y-16];p[k+2]=[x,y+9];p[k+3]=[x,y+27]
  }
 }
 function thumb(a,b,c){p[2]=a;p[3]=b;p[4]=c}
 thumb([34,-29],[12,-44],[-8,-44])
 if(l==='A')thumb([44,-30],[44,-53],[45,-72])
 if('LY'.includes(l))thumb([48,-11],[72,-13],[92,-14])
 if(l==='B')thumb([34,-33],[10,-46],[-14,-52])
 if('BUH'.includes(l))for(let i=1;i<5;i++)for(let j=1;j<=3;j++)p[4*i+1+j][0]=p[4*i+1][0]
 if('VKWYP'.includes(l))for(let i=1;i<=4;i++)if(straight.includes(String(i)))for(let j=1;j<4;j++)p[4*i+1+j][0]+=j*([0,10,-3,-11,-11][i])
 if(l==='R')for(let j=1;j<=3;j++){p[5+j][0]-=j*10;p[9+j][0]+=j*8}
 if('KP'.includes(l))thumb([35,-40],[24,-74],[19,-96])
 if(l==='F'){p[6]=[49,-89];p[7]=[66,-78];p[8]=[64,-54];thumb([41,-18],[56,-35],[64,-54])}
 if('OCD'.includes(l)){
  for(let i=l==='D'?2:1;i<=4;i++){
   const k=i*4+1
   p[k]=[-18-i*3,-68+i*2];p[k+1]=[6,-117+i*5];p[k+2]=[50,-119+i*5];p[k+3]=[75,(l==='C'?-95:-62)+i*3]
  }
  thumb([35,-21],[60,-29],[76,l==='C'?-29:-55])
 }
 if(l==='E')thumb([29,-20],[9,-36],[-19,-39])
 if('MNT'.includes(l)){let x={T:20,N:-3,M:-23}[l];thumb([33,-26],[x,-55],[x,-83])}
 if(l==='X'){p[6]=[22,-114];p[7]=[48,-133];p[8]=[66,-111]}
 if('GQ'.includes(l))thumb([46,-51],[51,-89],[51,-122])
 let rot=({G:-1.47,H:-1.51,P:-2.66,Q:-2.87,J:-1.1*Math.max(0,t-.46)*2}[l]||0)
 const path=l==='J'?[[0,-42],[0,65],[32,91],[66,58]]:l==='Z'?[[48,-50],[-34,-50],[42,26],[-38,26]]:[[0,0],[0,0]]
 const u=Math.min(.999,t)*(path.length-1),j=Math.floor(u)
 const shift=path[j].map((v,i)=>v+(path[j+1][i]-v)*(u-j))
 return p.map(([x,y])=>[300+shift[0]+1.35*(x*Math.cos(rot)-y*Math.sin(rot)),415+shift[1]+1.35*(x*Math.sin(rot)+y*Math.cos(rot))])
}

function hand(p,letter){
 const size=letter?1.2:1
 const palm=g.createRadialGradient(...p[0],5,...p[0],106*size)
 palm.addColorStop(0,'#cb8063');palm.addColorStop(.55,'#edaf90');palm.addColorStop(1,'#d18a72')
 g.beginPath()
 for(let i of [0,1,5,9,13,17])g.lineTo(...p[i])
 g.closePath();g.fillStyle=palm;g.strokeStyle=palm;g.lineJoin='round';g.lineWidth=22*size;g.stroke();g.fill()
 for(const i of (letter&&'MNT'.includes(letter)?[1,17,13,9,5]:[17,13,9,5,1])){
  const start=i===1?0:i
  for(const edge of [true,false]){
   for(let j=0;j<3+(i===1);j++){
    const k=start+j, w=(21-j*2-(i===17?3:0))*size
    if(edge)line(p[k],p[k+1],w+2,shadow)
    else limb(p[k],p[k+1],w*.515,w*.46,['#bd745d','#e09878','#f4c1a6','#e29c7c','#ba6b54'])
   }
  }
 }
}
const idle=[[0,-.7,0],[.5,0,0],[-.5,0,0],[.69,.84,0],[-.69,.84,0],[.56,1.61,0],[-.56,1.61,0]]
function draw(frame,letter,t,following){
 if(window.signRig){signRig(frame,letter,t,following);return}
 g.clearRect(0,0,1100,850)
 const pts=(frame||idle).map(([x,y])=>[550+x*279,380+y*267])
 const arms=[0,1].map(i=>{
  const k=7+i*21
  let fingers=pts.slice(k,k+21),wrist=pts[5+i],elbow=pts[3+i]
  if(letter&&i===1){
   fingers=letterPose(letter,t)
   if(following&&t>.76){
    const u=(t-.76)/.24
    fingers=mix(fingers,letterPose(following,0),u*u*(3-2*u))
    if(following===letter)fingers=fingers.map(([a,b])=>[a-32*Math.sin(u*Math.PI),b])
   }
   wrist=fingers[0];elbow=[346,679]}
  else if(!fingers.length||Math.hypot(fingers[9][0]-wrist[0],fingers[9][1]-wrist[1])<7){
   fingers=openFingers.map(([a,b])=>[wrist[0]+a*(i?-.64:.64),wrist[1]-b*.62])
  }
  if(frame){
   const length=Math.max(...fingers.map(p=>Math.hypot(p[0]-wrist[0],p[1]-wrist[1])))
   const scale=Math.min(.92,166/Math.max(1,length))
   fingers=fingers.map(p=>p.map((v,j)=>wrist[j]+scale*(v-wrist[j])))
   const dy=Math.max(0,15-Math.min(...fingers.map(p=>p[1])))
   const dx=Math.max(0,14-Math.min(...fingers.map(p=>p[0])))-Math.max(0,Math.max(...fingers.map(p=>p[0]))-1086)
   wrist=[wrist[0]+dx,wrist[1]+dy]
   fingers=fingers.map(([x,y])=>[x+dx,y+dy])
  }
  return {i,wrist,elbow,fingers,z:frame?.[5+i][2]||0}
 })

 const cloth=['#111025','#23223c','#1d1b35','#121127']
 for(const a of arms){
  const shoulder=[550+(a.i?-182:182),448]
  const e=a.elbow
  e[0]=a.i?Math.min(e[0],426):Math.max(e[0],674)
  limb(shoulder,e,51,44,cloth)
 }
 if(portrait.naturalWidth){
  g.save()
  g.translate(550,25);g.scale(.56,.56);g.translate(-512,0)
  g.clip(new Path2D('M0 0 H1024 V707 L887 736 Q853 808 798 876 L764 1250 L815 1536 H215 L254 1240 L222 878 Q177 789 134 736 L0 707Z'))
  g.drawImage(portrait,0,0)
  g.restore()
 }
 for(const a of arms.sort((a,b)=>b.z-a.z)){
  const d=Math.hypot(a.wrist[0]-a.elbow[0],a.wrist[1]-a.elbow[1])
  const cuff=a.wrist.map((n,i)=>n+(a.elbow[i]-n)*Math.min(.32,39/Math.max(1,d)))
  limb(a.elbow,cuff,44,28,cloth)
  limb(cuff,a.wrist,23,19,['#b97158','#ecb497','#d6876d'])
  const end=cuff.map((n,i)=>n*.84+a.elbow[i]*.16)
  limb(end,cuff,30,28,['#0e0d20','#1c1a32','#151528'])
  const key=frame?.hands?.[a.i]||(a.i&&letter&&['S','W','U','X'].includes(letter)?{k:letter,r:0,h:1,big:true}:null)
  if(key&&handSheet.naturalWidth){
   const axis=Math.atan2(a.wrist[1]-a.elbow[1],a.wrist[0]-a.elbow[0])
   g.save();g.translate(...cuff);g.rotate(axis)
   shape('M-8 -28 Q7 -31 18 -26 L18 26 Q7 30 -8 28Z',grad(0,-28,0,28,'#858ba4','#fafaff','#a0a6bb'))
   g.restore()
   presenterHand(a,key)
  }else hand(a.fingers,a.i===1?letter:null)
 }
}

