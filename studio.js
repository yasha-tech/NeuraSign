const mix=(a,b,t)=>a.map((p,i)=>p.map((x,j)=>x+(b[i][j]-x)*t))
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const gestures='MAN WOMAN FATHER MOTHER HELLO HI I ME YOU MY YOUR LOVE WATER PLEASE THANKYOU THANKS YES HAPPY SORRY HELP NAME BOOK SCHOOL GOOD MORE EAT FRIEND WORK'.split(' ')
function pose(w,t){
 const f=idle.map(p=>p.slice()),u=ease((t-.27)/.42),v=Math.sin(4*Math.PI*t),b=(1-Math.cos(4*Math.PI*t))/2
 function arm(i,x,y,r,k,h=1){
 f.hands??=[]
 f.hands[i]={r,k,h}
 const s=i?1:-1,P=(a,c)=>[(a-550)/279,(c-380)/267,-1-i]
 f[3+i]=P(550-s*(190+Math.max(0,400-y)*.29),Math.min(750,y+188));f[5+i]=P(x,y)
 const points=k==='5'||k==='flat'?openFingers:letterPose(k,0).map(([a,c])=>[(a-300)/1.35,(c-415)/1.35])
 points.forEach(([a,c],j)=>{
 a*=s*(j<5?1:k==='5'?1.5:k==='flat'?.78:1)
 f[7+i*21+j]=P(x+a*Math.cos(r)-h*c*Math.sin(r),y+a*Math.sin(r)+h*c*Math.cos(r))
 })
 }
 const R=(...p)=>arm(1,...p),L=(...p)=>arm(0,...p)
 L(751,875,3,'flat');R(349,875,3,'flat')
 switch(w){
 case 'FATHER':case 'MOTHER':case 'MAN':case 'WOMAN':{
 const y=['MAN','FATHER'].includes(w)?183:346,m=w.endsWith('MAN')?u:0
 R(450-15*b+m*29,y+(498-y)*m,-.26+.13*v,'5');break}
 case 'HELLO':case 'HI':R(447-178*u,230-12*u,-.25-.82*u,'flat');break
 case 'I':case 'ME':R(405,521,1.22,'D');break
 case 'YOU':R(404,456-26*u,.48,'D',1-.65*u);break
 case 'MY':R(430,520,1.09,'flat');break
 case 'YOUR':R(430,470-55*u,.05,'B');break
 case 'LOVE':R(654,425,.95,'S');L(446,425,-.95,'S');break
 case 'WATER':R(458-18*b,395,.32,'W');break
 case 'THANKYOU':case 'THANKS':R(488-88*u,413+90*u,.36-.88*u,'flat');break
 case 'YES':R(427,472,.03,'S',1-.64*b);break
 case 'SORRY':case 'PLEASE':R(471+51*Math.cos(4*Math.PI*t),515+51*v,1.14,w==='PLEASE'?'flat':'S');break
 case 'HAPPY':R(426,585-110*b,1.02,'flat');L(674,585-110*b,-1.02,'flat');break
 case 'HELP':L(651,586-119*u,-1.57,'flat');R(529,550-119*u,.15,'A');break
 case 'NAME':L(618,544,-1.1,'U');R(450,480+44*b,1.32,'U');break
 case 'BOOK':R(519,543,-1.45*u,'B');L(581,543,1.45*u,'B');break
 case 'SCHOOL':L(633,538,-1.57,'flat');R(461,454+61*b,1.57,'flat');break
 case 'GOOD':L(639,552,-1.57,'flat');R(481,409+120*u,.35+1.18*u,'flat');break
 case 'MORE':R(404+58*b,494,1.56,'O');L(696-58*b,494,-1.56,'O');break
 case 'EAT':R(426-17*b,326,.33,'O');break
 case 'FRIEND':R(463,533-50*v,1,'X');L(637,533+50*v,-1,'X');break
 case 'WORK':R(491,440+68*b,1,'S');L(610,553,-1,'S');break
 }
 return f
}
let parts=[],ms=0,total=0,live=false,stamp=0,active=-1
function prepareStudio(auto=false){
 live=false;parts=[];ms=0;total=0;active=-1;$('flow').replaceChildren()
 const tokens=$('script').value.toUpperCase().replace(/\bTHANK\s+YOU\b/g,'THANKYOU').match(/[A-Z]+/g)||[]
 for(const w of tokens){
 const start=total,spell=!gestures.includes(w),chip=document.createElement('button')
 chip.textContent=w==='THANKYOU'?'THANK YOU':w;chip.className=spell?'letters':'signed'
 chip.onclick=()=>{ms=start;live=true;paint()};$('flow').append(chip)
 for(const l of spell?[...w]:[null]){
 const len=l?840:1930
 parts.push({w,l,chip,start:total,len});total+=len
 }}
 $('note').textContent=!parts.length?'Type an English word to start.':parts.some(q=>q.l)?'Amber words are spelled letter by letter.':'Each word has an animated gesture.'
 $('show').disabled=$('toggle').disabled=$('timeline').disabled=!total
 live=auto&&!!total;paint(!auto)
}
function paint(preview=false){
 const i=parts.findLastIndex(q=>q.start<=ms),q=parts[i]
 if(!q){draw(null,null,0);$('caption').textContent='Ready';$('timeline').value=0;return}
 if(active!==i){parts[active]?.chip.classList.remove('now');q.chip.classList.add('now');active=i}
 const t=preview ? .25 : Math.min(1,(ms-q.start)/q.len)
 let frame=q.l?null:pose(q.w,t)
 const next=parts[i+1]
 if(frame&&next&&!next.l&&t>.78){
 const dest=pose(next.w,0),u=ease((t-.78)/.22)
 const hands=frame.hands.map((a,j)=>{
 const b=dest.hands[j],delta=b.r-a.r
 return {k:u<.5?a.k:b.k,r:a.r+u*Math.atan2(Math.sin(delta),Math.cos(delta)),h:a.h+(b.h-a.h)*u}
 })
 frame=Object.assign(mix(frame,dest,u),{hands})
 }
 draw(frame,q.l,t,next?.l)
 $('caption').textContent=q.l?q.w+' · '+q.l:q.chip.textContent
 $('toggle').textContent=live?'Ⅱ':'▶';$('timeline').value=1000*ms/total
}
function loop(now){
 if(current!=='Home')live=false
 if(live&&!document.hidden){ms=Math.min(total,ms+Math.min(90,now-stamp)*Number($('rate').value));if(ms===total)live=false;paint()}
 stamp=now;requestAnimationFrame(loop)
}
$('show').onclick=()=>{prepareStudio(true);$('stage').scrollIntoView({block:'nearest'})}
$('script').oninput=()=>prepareStudio()
$('toggle').onclick=()=>{if(ms>=total)ms=0;live=!live;paint()}
$('timeline').oninput=e=>{live=false;ms=total*e.target.value/1000;paint()}
function example(s){go('Home');$('script').value=s;$('show').click()}
for(const text of ['Man','I love you','Water please','Hello friend','Thank you']){
 const b=document.createElement('button');b.textContent=text;b.onclick=()=>example(text);$('examples').append(b)
}
$('dictionary').textContent=gestures.join(' · ')
portrait.addEventListener('load',()=>{if(current==='Home')paint(true)})
handSheet.onload=()=>{if(current==='Home')paint(!live);else render()}
handSheet.src='hands.png'
prepareStudio();requestAnimationFrame(loop)

startPresenter().then(()=>$('rigStatus').textContent='3D presenter').catch(e=>{window.signRig=null;$('rigStatus').textContent='2D preview';console.warn('3D unavailable',e)})
