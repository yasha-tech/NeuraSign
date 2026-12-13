const $=id=>document.getElementById(id)
let preview=false,queue=[],playing=false,elapsed=0,duration=0,previousTime=0,lastIndex=-1,lastTick=0
const title={aslg_pc12:'ASLG-PC12',how2sign:'How2Sign',signavatars_wlasl:'SignAvatars',citizen20:'ASL Citizen · 20',kaggle_asl:'Kaggle ASL'}
$('metrics').innerHTML='<table><tr><th>Dataset</th><th>Model</th><th>Test size</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th></tr>'+results.map(r=>'<tr><td>'+title[r.dataset]+'</td><td>'+r.model+'</td><td>'+r.test+'</td>'+['accuracy','precision','recall','f1'].map(k=>'<td>'+(100*r[k]).toFixed(2)+'%<div class="bar" style="width:'+100*r[k]+'%"></div></td>').join('')+'</tr>').join('')+'</table>'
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

function tab(id){
 for(const [section,key] of [['demo','studio'],['dictionary','libraryTab'],['analysis','lab']]){
  $(section).hidden=id!==key
  $(key).classList.toggle('active',id===key)
 }
 playing=false;window.scrollTo(0,0)
}
for(const id of ['studio','libraryTab','lab'])$(id).onclick=()=>tab(id)
$('browse').onclick=()=>tab('libraryTab')
$('info').onclick=()=>{playing=false;$('guide').showModal()}
$('close').onclick=()=>$('guide').close()
$('expand').onclick=()=>{
 const big=$('stage').classList.toggle('big')
 $('expand').setAttribute('aria-label',big?'Exit expanded view':'Expand avatar')
 $('expand').textContent=big?'×':'⛶'
}
function button(id,text,action,style='chip'){
 const el=document.createElement('button')
 el.textContent=text;el.className=style;el.onclick=action;$(id).append(el);return el
}
function use(text){tab('studio');$('entry').value=text;prepare(true);$('stage').scrollIntoView({block:'nearest'})}
function library(){
 const keys=Object.keys(motions).sort().filter(w=>w.includes($('search').value.toUpperCase().trim()))
 $('library').replaceChildren()
 for(const key of keys)button('library','▷   '+(key==='THANKYOU'?'Thank you':key[0]+key.slice(1).toLowerCase()),()=>use(key==='THANKYOU'?'Thank you':key))
 $('search').placeholder='Search '+Object.keys(motions).length+' signs';if(!keys.length)button('library','Try spelling instead →',()=>use($('search').value.slice(0,180)))
}
$('search').oninput=library;library()
for(const text of ['Good morning','I love you','Thank you'])button('samples',text,()=>use(text))
function tokens(t){
 const words=t.toUpperCase().match(/[A-Z]+|[0-9]/g)||[],items=[]
 const digits=['ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE']
 for(let i=0;i<words.length;i++){
  let w=words[i],sign=w
  if(w==='THANK'&&words[i+1]==='YOU'&&motions.THANKYOU){sign='THANKYOU';w='THANK YOU';i++}
  if(w==='I')sign='ME'
  if(w==='THANKS')sign='THANKYOU'
  if(w==='HI')sign='HELLO'
  if(w==='THANKYOU')w='THANK YOU'
  if(/^\d$/.test(w))sign=digits[+w]
  items.push({w,sign,spell:!motions[sign]})
 }
 return items
}
function prepare(auto){
 const text=$('entry').value.trim()
 $('count').textContent=$('entry').value.length+' / 180'
 $('sequence').replaceChildren();queue=[];duration=0;lastIndex=-1
 let spelled=0
 for(const item of tokens(text)){
  const n=queue.length
  const chip=button('sequence',item.w,()=>{jump(n);playing=true},'chip'+(item.spell?' spell':''))
  chip.title=item.spell?'Fingerspelling preview':'Recorded sign motion'
  if(item.spell)spelled++
  for(const l of item.spell?[...item.sign]:[null]){
   const ms=l?860:2350
   queue.push({...item,chip,l,ms,start:duration})
   duration+=ms
  }
 }
 $('total').textContent=$('sequence').children.length+($('sequence').children.length===1?' word':' words')
 $('warning').textContent=(!queue.length?'Enter English words or digits.':spelled?'Amber words use approximate fingerspelling.':'All words have recorded sign motion.')+(/[^\x00-\x7f]/.test(text)?' Only English letters and digits are played.':'')
 $('hint').textContent=text?'Predicted gloss length: '+predict(text)+' · Kaggle ASL ID3, based on English text features.':'Enter a sentence to see the ID3 prediction.'
 for(const name of ['translate','play','restart','next','prev','seek'])$(name).disabled=!queue.length
 preview=!auto&&!!queue.length;elapsed=0
 playing=auto&&!!queue.length
 render()
}
function jump(i){preview=false;elapsed=queue[Math.min(queue.length-1,Math.max(0,i))]?.start||0;render()}
$('entry').oninput=()=>prepare(false)
$('clear').onclick=()=>{$('entry').value='';prepare(false);$('entry').focus()}
$('translate').onclick=()=>{prepare(true);$('stage').scrollIntoView({block:'nearest'})}
$('play').onclick=()=>{preview=false;if(elapsed>=duration)elapsed=0;playing=!playing;render()}
$('restart').onclick=()=>{preview=false;elapsed=0;playing=true}
$('prev').onclick=()=>jump(lastIndex-1)
$('next').onclick=()=>jump(lastIndex+1)
$('seek').oninput=e=>{preview=false;elapsed=duration*(+e.target.value/1000);playing=false;render()}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('stage').classList.contains('big'))$('expand').click()
 if(e.target===$('entry')&&e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('translate').click()
 if(e.target===document.body&&!$('demo').hidden&&e.code==='Space'){e.preventDefault();$('play').click()}
})
function mix(a,b,t){return a.map((p,i)=>p.map((v,k)=>v+(b[i][k]-v)*t))}
function pose(frames,t){
 const f=Math.max(0,Math.min(1,t))*(frames.length-1),i=Math.floor(f)
 const at=k=>frames[Math.max(0,Math.min(frames.length-1,k))]
 const smooth=k=>mix(at(k),mix(at(k-1),at(k+1),.5),.38)
 return mix(smooth(i),smooth(i+1),f-i)
}
function render(now=0){
 const index=queue.findLastIndex(q=>q.start<=elapsed),q=queue[index]
 if(!q){draw(null,null,0,false);$('word').textContent='Ready';$('position').textContent='0 / 0';$('mode').textContent='Studio';$('seek').value=0}
 else{
  if(lastIndex!==index){
   queue[lastIndex]?.chip.classList.remove('current')
   q.chip.classList.add('current')
   $('sequence').scrollTop=q.chip.offsetTop-$('sequence').firstChild.offsetTop
   lastIndex=index
  }
  const t=preview ? .54 : Math.min(1,(elapsed-q.start)/q.ms)
  let frame=null
  if(!q.l){
   frame=pose(motions[q.sign],t)
   const next=queue[index+1]
   if(t>.87&&next&&!next.l){
    const h=(t-.87)/.13
    frame=mix(frame,motions[next.sign][0],h*h*(3-2*h))
   }
  }
  draw(frame,q.l,t,queue[index+1]?.l)
  $('word').textContent=q.l?q.l:q.w
  $('mode').textContent=q.l?'Fingerspelling':'Sign motion'
  $('position').textContent=(index+1)+' / '+queue.length
  $('seek').value=1000*elapsed/duration
 }
 $('play').textContent=playing?'Ⅱ':'▶'
 $('play').setAttribute('aria-label',playing?'Pause':'Play')
}
function tick(now){
 if(playing&&!document.hidden){
  elapsed+=Math.min(now-previousTime,100)*Number($('speed').value)
  if(elapsed>=duration){elapsed=duration;playing=false}
  if(now-lastTick>25||!playing){render(now);lastTick=now}
 }else if($('play').textContent==='Ⅱ')render()
 previousTime=now;requestAnimationFrame(tick)
}
prepare(false);requestAnimationFrame(tick)
