const $=id=>document.getElementById(id),words=Object.keys(lessons),cap=w=>w[0]+w.slice(1).toLowerCase()
const activeModels=()=>$('scope').value==='100'?expanded.models:classifiers.citizen20
const vocabulary=()=>activeModels().SVM.labels
if(typeof expanded==='undefined'){
 $('scope').value='20';$('scope').options[0].disabled=true
 
}else benchmarks.push(...expanded.report)
const pages=['Home','Learn','Recognize','Quiz','Analyze','Dashboard']
let current='Home',quiz=[],step=0,points=0,answered=false,stream,url,token=0,busy=false,timer,engine,output
const video=$('video')
for(const key of pages){
 const b=document.createElement('button');b.textContent=key;b.onclick=()=>go(key);$('nav').append(b)
}
function go(key){
 if(!pages.includes(key))key='Home'
 stopCamera();clearInterval(timer);$('film').replaceChildren()
 current=key;if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+'#'+key)
 for(const s of document.querySelectorAll('section'))s.hidden=s.id!==(['Quiz','Recognize'].includes(key)?'camera':key)
 for(const b of $('nav').children)b.classList.toggle('active',b.textContent===key)
 $('challenge').hidden=key!=='Quiz';$('heading').textContent=key==='Quiz'?'Practice quiz':'Sign recognition'
 $('answer').textContent='';$('votes').replaceChildren()
 if(key==='Learn')lesson(selected)
 if(key==='Quiz'){if(!quiz.length)reset();else showRound()}
 if(key==='Analyze'){$('dock').append(canvas);render()}
 if(key==='Home'){$('screen').prepend(canvas);if(typeof paint==='function')paint(true)}
 window.scrollTo(0,0)
}
let selected='WATER'
function lesson(w){
 selected=w
 $('lesson').textContent=cap(w)
 const [href,id]=lessons[w]
 $('film').innerHTML=id?'<iframe title="Sign demonstration" src="https://www.youtube-nocookie.com/embed/'+id+'?rel=0" allowfullscreen></iframe>':'<p>This sign has an external lesson. Open it to see the demonstration.</p>'
 $('links').innerHTML='<a href="'+href+'" target="_blank" rel="noopener">Open the Lifeprint lesson ↗</a><small>ASL University · Bill Vicars. Use the lesson link for images or if no video is available.</small>'
 for(const b of $('words').children)b.classList.toggle('active',b.dataset.word===w)
}
for(const w of words){
 const b=document.createElement('button');b.textContent=cap(w);b.dataset.word=w;b.onclick=()=>lesson(w);$('words').append(b)
}
$('search').oninput=e=>{for(const b of $('words').children)b.hidden=!b.dataset.word.includes(e.target.value.trim().toUpperCase())}
function refreshScope(){
 const list=vocabulary()
 $('supported').textContent=list.map(cap).join(' · ')
 const row=benchmarks.find(r=>r.dataset==='citizen'+list.length&&r.model==='SVM')
 $('scopeInfo').textContent='SVM test accuracy '+(100*row.accuracy).toFixed(2)+'% across '+row.test+' held-out clips. Changing vocabulary resets the quiz.'
}
$('scope').onchange=()=>{quiz=[];refreshScope();go(current)}
refreshScope()
function reset(){
 quiz=[...vocabulary()];for(let i=quiz.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[quiz[i],quiz[j]]=[quiz[j],quiz[i]]}
 quiz=quiz.slice(0,5);step=points=0;answered=false;showRound()
}
function showRound(){
 $('target').textContent=quiz[step];$('round').textContent='Sign '+(step+1)+' of 5'
 $('points').textContent='Score '+points+' / 5';$('advance').disabled=!answered||step===4
 if(step===4&&answered)$('round').textContent='Round complete'
}
$('reset').onclick=()=>{stopCamera();$('answer').textContent='';$('votes').replaceChildren();reset()}
$('hint').onclick=()=>window.open(lessons[quiz[step]][0],'_blank','noopener')
$('advance').onclick=()=>{if(!answered||step===4||busy)return;step++;answered=false;$('answer').textContent='';$('votes').replaceChildren();showRound()}
function classify(x){
 const res=Object.entries(activeModels()).map(([k,m])=>[k,predict(m,x)])
 const label=Object.fromEntries(res).SVM
 const ranked=predict(activeModels().SVM,x,true)
 const other=ranked.slice(1,3).map(r=>r[0]).join(' · ')
 $('votes').innerHTML=res.map(([k,v])=>'<div class="word">'+(k==='NB'?'Naive Bayes':k)+'<b>'+v+'</b></div>').join('')
 $('votes').insertAdjacentHTML('beforeend','<p>Other possible matches: '+other+'</p>')
 let msg=res.some(r=>r[0]!=='SVM'&&r[1]===label)?label:'Possible: '+label
 if(current==='Quiz'){
 const ok=label===quiz[step]
 if(!answered){points+=Number(ok);answered=true;showRound();msg=(ok?'Match · ':'Different sign · ')+label}
 else msg='Practice only · '+label
 }
 $('answer').textContent=msg;$('answer').className='score'
}
function state(s){$('status').textContent=s}
function lock(value){
 busy=value;$('record').disabled=busy||!stream;$('enable').disabled=$('upload').disabled=busy
 $('advance').disabled=busy||!answered||step===4
}
function stopCamera(){
 token++;stream?.getTracks().forEach(t=>t.stop());stream=null
 if(url)URL.revokeObjectURL(url)
 url=null;video.pause();video.srcObject=null;video.removeAttribute('src');video.load();$('upload').value=''
 lock(false);state('Frame both shoulders and hands. Use good lighting.')
}
$('stop').onclick=stopCamera
window.addEventListener('pagehide',stopCamera)
$('enable').onclick=async()=>{
 stopCamera();const id=token;lock(true)
 try{
 const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
 if(id!==token){media.getTracks().forEach(t=>t.stop());return}
 stream=media;video.srcObject=media;video.controls=false;await video.play();state('Ready. Press Record and perform one sign.')
 }catch(e){if(id===token)state('Camera unavailable. Allow camera access or upload a clip.')}
 finally{if(id===token)lock(false)}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function init(){
 if(engine)return
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/holistic@0.5.1675471629/'
 if(!window.Holistic)await new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src=base+'holistic.js';s.onload=resolve;s.onerror=()=>reject(Error('MediaPipe unavailable. Check your connection.'));document.head.append(s)
 })
 const h=new Holistic({locateFile:f=>base+f})
 h.setOptions({modelComplexity:1,smoothLandmarks:true,selfieMode:false,enableSegmentation:false,refineFaceLandmarks:false})
 h.onResults(r=>{output=structuredClone({poseLandmarks:r.poseLandmarks,leftHandLandmarks:r.leftHandLandmarks,rightHandLandmarks:r.rightHandLandmarks})})
 await h.initialize();engine=h
}
function event(name){
 return new Promise((resolve,reject)=>{
 const finish=e=>{clearTimeout(timeout);video.removeEventListener(name,finish);video.removeEventListener('error',finish);if(e?.type===name)resolve();else reject(Error('Cannot read clip. Try a short MP4 or WebM.'))}
 const timeout=setTimeout(finish,10000)
 video.addEventListener(name,finish);video.addEventListener('error',finish)
 })
}
async function run(file){
 if(busy)return
 if(file)stopCamera()
 const id=token,frames=[],results=[]
 lock(true);$('votes').replaceChildren();$('answer').textContent=''
 try{
 if(file){
 url=URL.createObjectURL(file);video.controls=false
 const loaded=event('loadeddata');video.src=url;await loaded
 if(!Number.isFinite(video.duration)||video.duration>30)throw Error('Use a clip of up to 30 seconds with a known duration.')
 }else{
 for(let i=3;i;i--){if(id!==token)return;state('Start in '+i+'…');await wait(1000)}
 }
 for(let i=0;i<20;i++){
 if(id!==token)return
 if(file){const seek=event('seeked');video.currentTime=(video.duration-.001)*(i+.5)/20;await seek}
 else state('Recording · '+(i+1)+' / 20')
 if(id!==token)return
 const f=document.createElement('canvas');f.width=Math.min(video.videoWidth,720);f.height=Math.round(f.width*video.videoHeight/video.videoWidth)
 const ctx=f.getContext('2d');if($('flip').checked){ctx.translate(f.width,0);ctx.scale(-1,1)}ctx.drawImage(video,0,0,f.width,f.height);frames.push(f)
 if(!file)await wait(150)
 }
 state('Loading hand tracking…');await init()
 if(id!==token)return
 await engine.reset()
 for(const f of frames){
 if(id!==token)return
 state('Analyzing frame '+(results.length+1)+' / 20');output=null
 await engine.send({image:f});results.push(output||{})
 }
 if(id===token){classify(summarize(results));state('Complete · 20 frames processed locally.')}
 }catch(e){if(id===token)state(e.message||'Tracking failed. Try again.')}
 finally{if(id===token){video.controls=!!file;lock(false)}}
}
$('record').onclick=()=>run()
$('upload').onchange=e=>{const file=e.target.files[0];if(file)run(file)}
function render(){if(current==='Analyze')draw(null,$('letter').textContent||'A',.5,null)}
$('play').onclick=()=>{
 clearInterval(timer);const letters=$('spell').value.toUpperCase().replace(/[^A-Z]/g,'')
 if(!letters){$('letter').textContent='Enter English letters';return}
 let i=0;timer=setInterval(()=>{const j=Math.floor(i/20);$('letter').textContent=letters[j];draw(null,letters[j],i%20/20,letters[j+1]);if(++i>=letters.length*20)clearInterval(timer)},45)
}
function analyze(){
 const t=$('sentence').value.trim(),n=t?t.split(/\s+/).length:0,l=t.length,p=(t.match(/[!-/:-@\[-`{-~]/g)||[]).length,q=(t.match(/\?/g)||[]).length,d=(t.match(/\d/g)||[]).length
 $('stats').textContent=n+' words · '+l+' characters'
 $('textOutput').innerHTML=n?[['Complexity','aslg_pc12',[n,l,p,+!!q]],['Gloss length','kaggle_asl',[n,l,l/n,p,q,d]],['Duration','how2sign',[n,l]]].map(([label,key,x])=>'<div class="word">'+label+'<b>'+predict(classifiers[key].ID3,x)+'</b></div>').join('')+'<p>Three ID3 estimates. How2Sign duration bands use 3.67 and 7.25 seconds as cutoffs.</p>':''
}
$('sentence').oninput=analyze;analyze()
const titles={aslg_pc12:'ASLG-PC12',kaggle_asl:'Kaggle ASL',how2sign:'How2Sign',signavatars_wlasl:'SignAvatars',citizen100:'ASL Citizen 100',citizen20:'ASL Citizen 20'}
const notes={aslg_pc12:'English counts → gloss complexity. Grouped feature vectors.',kaggle_asl:'English length and punctuation → gloss length. Grouped English text.',how2sign:'Transcript features → duration. Disjoint source videos.',signavatars_wlasl:'Temporal pose features → 124 sign labels. Supplied splits.',citizen100:'100 isolated signs. Shoulder-normalized landmarks and hand geometry. Signers are separate across splits.',citizen20:'Body and hand landmarks → 20 signs. Disjoint signers.'}
const table=(headers,rows)=>'<table><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table>'
$('scores').innerHTML=table(['Dataset','Model','Fit','Test','Train acc.','Test acc.','Precision','Recall','F1'],benchmarks.map(r=>[titles[r.dataset],r.model,r.train,r.test,...['trainAccuracy','accuracy','precision','recall','f1'].map(k=>(100*r[k]).toFixed(2)+'%')]))
benchmarks.forEach((r,i)=>$('which').add(new Option(titles[r.dataset]+' · '+r.model,i)))
function matrix(){
 const r=benchmarks[$('which').value]
 chart(r)
 $('features').textContent=notes[r.dataset]
 $('matrix').innerHTML=table(['Actual',...r.labels],r.matrix.map((a,i)=>[r.labels[i],...a.map((n,j)=>n?'<b style="color:'+(i===j?'green':'#ae4b22')+'">'+n+'</b>':'·')]))
}
$('which').value=benchmarks.findIndex(r=>r.dataset==='citizen'+vocabulary().length&&r.model==='SVM')
$('which').onchange=matrix;matrix();go(location.hash.slice(1)||'Home')


function chart(r){
 const group=benchmarks.filter(t=>t.dataset===r.dataset)
 const bar=(v,color)=>'<div style="background:#eef2fa;height:10px;border-radius:8px;overflow:hidden"><div style="height:100%;background:'+color+';width:'+100*v+'%"></div></div>'
 const percent=v=>(v*100).toFixed(1)+'%'
 const gap=(r.trainAccuracy-r.accuracy)*100
 let html='<h2>Generalization · '+titles[r.dataset]+'</h2><small>Blue = training accuracy · Green = test accuracy</small>'
 for(const t of group)html+='<p>'+t.model+' · '+percent(t.trainAccuracy)+' / '+percent(t.accuracy)+'</p>'+bar(t.trainAccuracy,'#1961c7')+bar(t.accuracy,'#168474')
 html+='<p>'+r.model+' train–test gap: '+gap.toFixed(2)+' percentage points. '+(gap>15?'A large gap suggests overfitting.':'Compare the confusion matrix and macro F1 as well.')+'</p>'
 const tree=(r.dataset==='citizen100'?expanded.models:classifiers[r.dataset])?.ID3
 if(tree){
 const totals={}
 function visit(n){
 if(!n.children)return
 const i=tree.keep?tree.keep[n.feature]:n.feature
 const key=r.dataset.startsWith('citizen')?(i<63?'Upper body':i<189?'Finger geometry':i<199?'Fingertip distances':i<203?'Tracking coverage':'Hand position and motion'):(r.dataset==='aslg_pc12'?['Words','Characters','Punctuation','Question flag']:['Words','Characters','Mean word length','Punctuation','Questions','Digits'])[i]
 totals[key]=(totals[key]||0)+n.samples*n.gain
 Object.values(n.children).forEach(visit)
 }
 visit(tree.tree)
 const sum=Object.values(totals).reduce((a,b)=>a+b,0)
 html+='<h2>ID3 feature importance</h2><small>Share of information gain weighted by node sample count.</small>'
 for(const [name,value] of Object.entries(totals).sort((a,b)=>b[1]-a[1]))html+='<p>'+name+' · '+percent(value/sum)+'</p>'+bar(value/sum,'#6049b6')
 }
 $('review').innerHTML=html
}

