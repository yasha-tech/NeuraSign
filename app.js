const $=id=>document.getElementById(id),ctx=$('view').getContext('2d')
let queue=[],time=0,playing=false,angle=0,last=0,drag
const title={aslg_pc12:'ASLG-PC12',how2sign:'How2Sign',signavatars_wlasl:'SignAvatars',citizen20:'ASL Citizen · 20',kaggle_asl:'Kaggle ASL'}
$('metrics').innerHTML='<table><tr><th>Dataset</th><th>Model</th><th>Test size</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th></tr>'+results.map(r=>'<tr><td>'+title[r.dataset]+'</td><td>'+r.model+'</td><td>'+r.test+'</td>'+['accuracy','precision','recall','f1'].map(k=>'<td>'+(100*r[k]).toFixed(2)+'%<div class="bar" style="width:'+100*r[k]+'%"></div></td>').join('')+'</tr>').join('')+'</table>'
function tab(lab){
 $('analysis').hidden=!lab;$('demo').hidden=lab
 $('lab').classList.toggle('active',lab);$('studio').classList.toggle('active',!lab)
 if(lab)playing=false
}
$('studio').onclick=()=>tab(false);$('lab').onclick=()=>tab(true)
function predict(t){
 const n=t.split(/\s+/).length
 const x=[n,t.length,t.length/n,(t.match(/[!-/:-@\[-`{-~]/g)||[]).length,(t.match(/\?/g)||[]).length,(t.match(/\d/g)||[]).length]
 let node=treeData.tree
 while(node.children&&node.depth<treeData.depth){
  const i=node.feature,child=node.children[treeData.edges[i].filter(v=>x[i]>=v-1e-10).length]
  if(!child)break
  node=child
 }
 return treeData.labels[node.prediction]
}
function chip(id,text,fn){
 const b=document.createElement('button');b.className='chip';b.textContent=text;b.onclick=fn;$(id).append(b)
}
function update(){ $('count').textContent=$('entry').value.length+' / 300' }
function start(auto=true){
 update()
 const t=$('entry').value.trim(),tokens=t.toUpperCase().match(/[A-Z]+/g)||[]
 queue=tokens.filter(w=>motions[w])
 const skipped=tokens.filter(w=>!motions[w])
 $('warning').textContent=queue.length?(skipped.length?'Skipped: '+skipped.join(', '):''):'Choose a supported word from the library.'
 $('hint').textContent=t?predict(t)+' · English length features, trained on Kaggle ASL':'Enter a sentence'
 $('sequence').replaceChildren()
 queue.forEach((w,i)=>chip('sequence',w,()=>{time=i;playing=true}))
 time=0;playing=auto&&!!queue.length
}
$('entry').oninput=()=>start(false)
$('translate').onclick=()=>start()
for(const w of Object.keys(motions).sort())chip('library',w,()=>{$('entry').value=w;start()})
for(const t of ['Today my friend is at school.','Mother is happy.','Water please.'])chip('samples',t,()=>{$('entry').value=t;start()})
$('play').onclick=()=>{if(time>=queue.length)time=0;playing=!playing}
$('restart').onclick=()=>{time=0;playing=true}
$('front').onclick=()=>angle=0
$('seek').oninput=e=>{time=queue.length*e.target.value/1000;playing=false}
$('view').style.touchAction='none'
$('view').onpointerdown=e=>{drag=e.clientX;$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag!=null){angle=Math.max(-.75,Math.min(.75,angle+(e.clientX-drag)/180));drag=e.clientX}}
$('view').onlostpointercapture=()=>drag=null
function draw(frame){
 const c=ctx
 c.clearRect(0,0,900,720)
 const p=frame.map(([x,y,z])=>[450+260*(x*Math.cos(angle)+Math.max(-1,Math.min(1,z))*Math.sin(angle)),370+245*y])
 const skin='#ffc698',shade='#d58e6b',shirt='#887af3'
 function line(a,b,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
 }
 function oval([x,y],w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
 }
 const [x,y]=p[0],cx=(p[1][0]+p[2][0])/2
 line([cx,425],[cx,780],Math.abs(p[1][0]-p[2][0])+45,shirt)
 line([cx,381],[x,y+50],88,shade)
 oval([x,y-43],95,104,'#231e3f');oval([x,y],84,96,skin)
 oval([x-18,y-77],80,35,'#231e3f')
 for(const i of [-1,1]){
  const xx=x+i*39+angle*20
  oval([xx,y-6],8,11,'#27213f');line([xx-14,y-31],[xx+12,y-34],7,'#482f39')
 }
 c.beginPath();c.arc(x+angle*20,y+25,29,.55,2.59);c.strokeStyle='#954f4d';c.lineWidth=5;c.stroke()
 for(let i=0;i<2;i++){line(p[1+i],p[3+i],79,'#6557d1')}
 for(let i=0;i<2;i++){
  const k=7+21*i
  const wrist=Math.hypot(p[k][0]-p[5+i][0],p[k][1]-p[5+i][1])<130?p[k]:p[5+i]
  line(p[3+i],wrist,58,'#aa9eff')
  if(wrist!==p[k]||Math.hypot(p[k][0]-p[k+9][0],p[k][1]-p[k+9][1])<3){oval(wrist,22,23,skin);continue}
  c.fillStyle=skin;c.beginPath();for(const j of [0,1,5,9,13,17])c.lineTo(...p[k+j]);c.closePath();c.fill()
  for(let j=1;j<=20;j++){
   let a=p[k+(j%4===1?0:j-1)],b=p[k+j]
   line(a,b,14,shade);line(a,b,10,skin)
  }
 }
}
function tick(now){
 if(playing)time+=Math.min(80,now-last)*Number($('speed').value)/1800
 last=now
 if(time>=queue.length){time=queue.length;playing=false}
 const i=Math.min(Math.floor(time),queue.length-1),w=queue[i]
 $('play').disabled=$('restart').disabled=$('seek').disabled=!w
 $('play').textContent=playing?'Pause':'Play'
 $('word').textContent=w||'—';$('position').textContent=w?(i+1)+' of '+queue.length:'No signs'
 $('seek').value=w?1000*time/queue.length:0
 if(w){
  const f=motions[w],t=(time-i)*(f.length-1),a=Math.floor(t),b=Math.min(a+1,f.length-1)
  draw(f[a].map((v,j)=>v.map((n,k)=>n+(f[b][j][k]-n)*(t-a))))
 }else ctx.clearRect(0,0,900,720)
 requestAnimationFrame(tick)
}
start(false);requestAnimationFrame(tick)

