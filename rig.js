async function startPresenter(){
 const {THREE:T,HumanAvatar,loadHumanPackage}=HF
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(1100,850,false)
 const model=new HumanAvatar(await loadHumanPackage('model',{
  fetch:async k=>Uint8Array.from(atob(humanData[k]),x=>x.charCodeAt(0)).buffer,
  loadTexture:k=>new T.TextureLoader().loadAsync('data:image/webp;base64,'+humanData[k])
 }))
 await model.setConfig({gender:1,age:.25,weight:.42,detail:{shoulders:-.52,chest:-.12,waist:-.22,vShape:-.08},hair:'short02',skin:'young_caucasian_male',clothes:['male_elegantsuit01']})
 if(location.protocol!=='file:'){
  await portrait.decode()
  const skinMap=new T.Texture(portrait)
  skinMap.colorSpace=T.SRGBColorSpace
  skinMap.needsUpdate=true
  model.group.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   if(mesh.name.startsWith('clothes')){
    mesh.material.color.set('#97a9d6')
    return
   }
   mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.presenter={value:skinMap}
    shader.vertexShader='varying vec3 bindPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n bindPoint=position;')
    shader.fragmentShader='varying vec3 bindPoint; uniform sampler2D presenter;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 p=vec2(bindPoint.x,1.81-bindPoint.y)*1500.;
     float py=p.y<295.?266.+(p.y-295.)*1.29:266.+(p.y-295.)*1.30;
     float px=512.+p.x*mix(1.29,1.17,smoothstep(320.,450.,p.y));
     vec4 photo=texture2D(presenter,vec2(px/1024.,1.-py/1536.));
     float mask=(1.-smoothstep(430.,485.,p.y))*(1.-smoothstep(110.,133.,abs(p.x)));
     mask*=smoothstep(-.09,-.025,bindPoint.z)*smoothstep(0.,10.,py)*photo.a;
     float handMask=smoothstep(.38,.45,abs(bindPoint.x));
     outgoingLight*=mix(vec3(1.),vec3(.94,.89,.84),handMask);
     outgoingLight=mix(outgoingLight,photo.rgb,mask);
     #include <opaque_fragment>`)
   }
  })
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.55,.55,1.81,.96,.1,6)
 camera.position.z=3
 scene.add(model.group,new T.HemisphereLight(0xfffaff,0xdde5ff,1.65))
 function light(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
 }
 light(3,4,5,0xffebda,2);light(-3,3,-2,0xb9dfff,3)
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
 const pos=b=>b.getWorldPosition(V()),world=b=>b.getWorldQuaternion(Q())
 const bones={},bind={},rest={}
 model.group.updateMatrixWorld(true)
 for(const b of model.bones){
  const k=b.name.split(':').pop()
  bones[k]=b;bind[k]=pos(b);rest[k]=world(b)
 }
 const vec=(a,b)=>bind[b].clone().sub(bind[a])
 function orient(k,q){
  const b=bones[k]
  b.quaternion.copy(world(b.parent).invert()).multiply(q).multiply(rest[k])
 }
 function basis(x,y){
  y.normalize()
  const z=x.clone().cross(y).normalize()
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))
 }
 function arm(i,frame,letter,t){
  const s=i?1:-1,p=i?'Right':'Left',a=p+'Arm',f=p+'ForeArm',h=p+'Hand'
  const spelling=i&&letter
  let [x,y]=frame?frame[5+i]:idle[5+i]
  let {r,k,h:depth}=frame?.hands[i]||{r:3,k:'flat',h:1}
  if(spelling){
   const point=letterWrist(letter,t)
   x=(point[0]-550)/279;y=(point[1]-380)/267
   k=letter;r=({G:-1.45,H:-1.5,P:-2.6,Q:-2.8,J:-ease((t-.42)*2)})[k]||0
  }
  const target=V(x*.279,1.395-y*.267,.29+(i?.045:0)+.11*(1-depth))
  if(target.y<1.1){target.z*=Math.max(.18,(target.y-.92)/.18);target.x-=s*.04}
  const lift=Math.max(0,target.y-1.38)
  orient(p+'Shoulder',Q().setFromAxisAngle(V(0,0,1),-s*lift*.8))
  const root=pos(bones[a]),dir=target.sub(root)
  const upper=vec(a,f),lower=vec(f,h),l=upper.length(),m=lower.length()
  const d=T.MathUtils.clamp(dir.length(),.075,l+m-.002)
  dir.normalize()
  const along=(d*d+l*l-m*m)/(2*d)
  const pole=V(-s*(target.y<1.05?.18:.48),-1,.14)
  pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
  orient(a,Q().setFromUnitVectors(upper.normalize(),elbow.clone().normalize()))
  const fore=dir.multiplyScalar(d).sub(elbow).normalize()
  const side=vec(h+'Pinky1',h+'Index1').multiplyScalar(s)
  const base=basis(side,vec(h,h+'Middle1'))
  const palm=Q().setFromEuler(new T.Euler(-(1-depth)*1.48,s*({flat:-.16,O:-.76,C:-.88,S:-.28}[k]||0),-r,'ZXY'))
  if(frame?.word==='HELP'&&!i)palm.multiply(Q().setFromAxisAngle(V(0,1,0),1.4))
  if(frame?.word==='HELP'&&i)palm.multiply(Q().setFromAxisAngle(V(0,0,1),.65))
  const roll=V(1,0,0).applyQuaternion(palm)
  const foreQ=basis(roll,fore.clone()).multiply(basis(side,lower).invert())
  orient(f,foreQ)
  const rot=palm.clone().multiply(base.clone().invert())
  orient(h,rot)
  const open={'5':'1234',flat:'1234',B:'1234',D:'1',F:'234',G:'1',H:'12',I:'4',J:'4',K:'12',L:'1',P:'12',Q:'1',R:'12',U:'12',V:'12',W:'123',Y:'4',Z:'1'}
  const inv=base.clone().invert()
  const pinched=k==='O'||k==='F'||(k==='D'&&spelling)
  const thumbPath={
   '5':[[23,19,11],[31,30,4],[28,24,0]],
   flat:[[18,26,6],[2,44,4],[-3,33,0]],
   L:[[32,3,6],[44,0,2],[30,0,0]],
   A:[[24,22,7],[6,44,9],[-1,31,1]],
   O:[[0,16,28],[-19,39,10],[-11,31,5]],
   F:[[9,16,26],[-3,41,17],[-6,29,9]],
   D:[[5,16,28],[-15,40,16],[-14,29,9]],
   C:[[16,10,26],[2,18,38],[-5,18,26]],
   W:[[-6,12,29],[-35,22,12],[-29,8,-9]],
   B:[[-3,21,24],[-36,23,1],[-28,10,-5]],
   S:[[10,12,28],[-23,33,22],[-30,7,0]]
  }
  const thumb=(k==='D'&&!spelling?thumbPath.S:null)||thumbPath[k]||thumbPath[({Y:'L',G:'L',Q:'L',K:'D',P:'D',U:'W',V:'W',R:'W',H:'W',I:'S',J:'S'})[k]||'S']
  for(const [n,name] of ['Index','Middle','Ring','Pinky','Thumb'].entries()){
   const straight=open[k]?.includes(String(n+1))
   const bend=straight?[.015,.025,.025]:pinched?[.84,.92,.66]:k==='C'?[.46,.55,.39]:k==='X'&&!n?[.09,1.4,.84]:k==='E'?[.94,1.72,1.17]:[1.42,1.54,1.02]
   const fan=({'5':[-.36,-.1,.16,.41],V:[-.26,.26],W:[-.32,0,.32],K:[-.21,.24],P:[-.21,.24],R:[.24,-.23]})[k]
   const spread=straight?(fan?.[n]??[.085,0,-.035,-.065][n]):0
   let curl=0
   for(let j=1;j<=3;j++){
    const key=h+name+j
    const segment=h+name+Math.min(2,j)
    const axis=vec(segment,h+name+(Math.min(2,j)+1)).applyQuaternion(inv).normalize()
    curl+=bend[j-1]
    let turn
    if(n===4){
     const [x,y,z]=thumb[j-1]
     const shift=({M:-16,N:-6,T:14})[k]||0
     turn=Q().setFromUnitVectors(axis,V(s*(x+shift),y,z).normalize())
    }else{
     const aim=Q().setFromUnitVectors(axis,V(0,1,0))
     const inward=pinched&&k!=='F'?[-.37,0,.32,.6][n]:0
     turn=Q().setFromEuler(new T.Euler(curl,s*inward,s*spread,'ZYX')).multiply(aim)
    }
    orient(key,palm.clone().multiply(turn).multiply(inv))
   }
  }
 }
 const joints=model.bones.filter(b=>/:(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(b.name))
 const saved=joints.map(()=>Q())
 renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  unavailable('Graphics context lost')
 })
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  window.signRig=renderPose
  $('rigStatus').textContent='3D presenter'
  $('play').disabled=false
  if(current==='Home')paint(!live);else render()
 })
 function renderPose(frame,l,t,next){
  arm(0,frame,l,t);arm(1,frame,l,t)
  if(frame?.first&&t<.16){
   const amount=ease(t/.16)
   for(const joint of joints){
    if(!/Hand.+[123]$/.test(joint.name))continue
    const key=joint.name.split(':').pop(),parent=joint.parent.name.split(':').pop()
    const relaxed=rest[parent].clone().invert().multiply(rest[key])
    joint.quaternion.slerp(relaxed,1-amount)
   }
  }
  if(next&&t>.76){
   joints.forEach((b,j)=>saved[j].copy(b.quaternion))
   const letter=typeof next==='string'?next:next.l
   const target=letter?null:pose(next.w,0)
   arm(0,target,letter,0);arm(1,target,letter,0)
   const u=ease((t-.76)/.24)
   joints.forEach((b,j)=>b.quaternion.slerp(saved[j],1-u))
  }
  const phase=performance.now()*.001
  orient('Head',Q().setFromEuler(new T.Euler(.018*Math.sin(phase*2.1),.035*Math.sin(phase*1.5),0)))
  renderer.render(scene,camera)
  g.clearRect(0,0,1100,850);g.drawImage(renderer.domElement,0,0)
 }
 window.signRig=renderPose
 if(current==='Home')paint(!live);else render()
}


