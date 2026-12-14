async function startPresenter(){
 const {THREE:T,HumanAvatar,loadHumanPackage}=HF
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(1100,850,false)
 const model=new HumanAvatar(await loadHumanPackage('model',{
  fetch:async k=>Uint8Array.from(atob(humanData[k]),x=>x.charCodeAt(0)).buffer,
  loadTexture:k=>new T.TextureLoader().loadAsync('data:image/webp;base64,'+humanData[k])
 }))
 await model.setConfig({gender:1,age:.25,weight:.42,hair:'short02',skin:'young_caucasian_male',clothes:['male_elegantsuit01']})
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
 function arm(i,frame,letter,t,following){
  const s=i?1:-1,p=i?'Right':'Left',a=p+'Arm',f=p+'ForeArm',h=p+'Hand'
  const spelling=i&&letter
  let [x,y]=frame?frame[5+i]:idle[5+i]
  let {r,k,h:depth}=frame?.hands[i]||{r:3,k:'flat',h:1}
  if(spelling){
   const point=letterPose(letter,t)[0]
   x=(point[0]-550)/279;y=(point[1]-380)/267
   k=letter;r=({G:-1.45,H:-1.5,P:-2.6,Q:-2.8,J:-ease((t-.42)*2)})[k]||0
  }
  const target=V(x*.279,1.395-y*.267,.29+(i?.045:0)+.11*(1-depth))
  if(target.y<1.1){target.z*=Math.max(.18,(target.y-.92)/.18);target.x-=s*.064}
  const lift=Math.max(0,target.y-1.38)
  orient(p+'Shoulder',Q().setFromAxisAngle(V(0,0,1),-s*lift*.8))
  const root=pos(bones[a]),dir=target.sub(root)
  const upper=vec(a,f),lower=vec(f,h),l=upper.length(),m=lower.length()
  const d=T.MathUtils.clamp(dir.length(),.075,l+m-.002)
  dir.normalize()
  const along=(d*d+l*l-m*m)/(2*d)
  const pole=V(-s*.48,-1,.14)
  pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
  orient(a,Q().setFromUnitVectors(upper.normalize(),elbow.clone().normalize()))
  const fore=dir.multiplyScalar(d).sub(elbow).normalize()
  const side=vec(h+'Pinky1',h+'Index1').multiplyScalar(s)
  const base=basis(side,vec(h,h+'Middle1'))
  const palm=Q().setFromEuler(new T.Euler(-(1-depth)*1.48,s*(k==='flat'?-.44:0),-r,'ZXY'))
  const roll=V(1,0,0).applyQuaternion(palm)
  const foreQ=basis(roll,fore.clone()).multiply(basis(side,lower).invert())
  orient(f,foreQ)
  const rot=palm.clone().multiply(base.clone().invert())
  orient(h,rot)
  const open={'5':'1234',flat:'1234',B:'1234',D:'1',F:'234',G:'1',H:'12',I:'4',J:'4',K:'12',L:'1',P:'12',Q:'1',R:'12',U:'12',V:'12',W:'123',Y:'4',Z:'1'}
  for(const [n,name] of ['Index','Middle','Ring','Pinky','Thumb'].entries()){
   const thumb=n===4,straight=open[k]?.includes(String(n+1))
   const bend=straight?[.04,.04,.02]:k==='O'||k==='C'?(k==='C'?[.4,.45,.2]:[.8,.75,.48]):k==='X'&&!n?[.06,1.25,.7]:[1.55,1.65,1.04]
   const spread=({'5':.21,V:.46,W:.32,K:.35,P:.35,R:-.32})[k]||0
   let curl=0
   for(let j=1;j<=3;j++){
    const key=h+name+j
    curl+=bend[j-1]
    let q
    if(thumb){
     const variation=({M:.48,N:.26,T:.05,E:.67,F:-.28,K:-.35,P:-.35})[k]||0
     const extended=['5','L','Y','A'].includes(k)
     q=Q().setFromEuler(new T.Euler(extended?-.35:.32,extended?0:-s*.65,s*(extended?(k==='A'?.35:-.18):.55+j*.24+variation),'ZXY'))
    }else{
     const angle=s*(spread*(n-(k==='5'?1.5:k==='W'?1:.5))+.06*(1.5-n))
     q=Q().setFromEuler(new T.Euler(curl,0,angle,'ZXY'))
    }
    orient(key,palm.clone().multiply(q).multiply(base.clone().invert()))
   }
  }
 }
 window.signRig=(frame,l,t,next)=>{
  arm(0,frame,l,t,next);arm(1,frame,l,t,next)
  if(l&&next&&t>.76){
   const right=model.bones.filter(b=>b.name.includes('Right'))
   const initial=right.map(b=>b.quaternion.clone())
   arm(1,null,next,0,null)
   const u=ease((t-.76)/.24)
   right.forEach((b,j)=>b.quaternion.slerp(initial[j],1-u))
  }
  const phase=performance.now()*.001
  orient('Head',Q().setFromEuler(new T.Euler(.018*Math.sin(phase*2.1),.035*Math.sin(phase*1.5),0)))
  renderer.render(scene,camera)
  g.clearRect(0,0,1100,850);g.drawImage(renderer.domElement,0,0)
 }
 if(current==='Home')paint(!live);else render()
}

