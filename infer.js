function combined(x){
 const upper=[],shape=[],d=[],extra=[]
 for(let i=0;i<3;i++)for(let j of [0,13,14,15,16,19,20]){
 let k=i*258+j*4;upper.push(...x.slice(k,k+3))}
 for(let i=0;i<3;i++)for(let h=0;h<2;h++){
 let k=i*258+132+h*63,v=x.slice(k,k+63).map((n,j)=>n-x[k+j%3])
 const norm=j=>Math.hypot(...v.slice(j*3,j*3+3))
 if(!i){shape.push(...v.map(n=>n/Math.max(.03,norm(9))));d.push(...[4,8,12,16,20].map(norm))}
 for(let j=0;j<=60;j+=12)extra.push(...x.slice(k+j,k+j+3))
 }
 return [...upper,...shape,...d,...x.slice(-4),...extra]
}
function predict(m,x,rank=false){
 if(m.rich)x=richInput(x)
 let z=m.mean.map((n,i)=>(x[i]-n)/m.scale[i])
 if(m.key!='base')z=z.map(n=>Math.max(-4,Math.min(4,n)))
 if(m.multipliers)z=z.map((n,i)=>n*m.multipliers[i])
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
 if(m.tree){
 if(m.keep)z=m.keep.map(i=>z[i])
 let node=m.tree
 while(node.children){
 const i=node.feature,next=node.children[m.edges[i].filter(v=>z[i]>=v).length]
 if(!next)break
 node=next
 }
 return m.labels[node.prediction]
 }
 let scores
 if(m.linear){const n=Math.hypot(...z)||1;scores=m.linear.map((v,i)=>dot(z,v)/n+m.bias[i])}
 else if(m.mu)scores=m.mu.map((a,i)=>Math.log(m.prior[i])-.5*a.reduce((s,n,j)=>s+Math.log(m.variance[i][j])+(z[j]-n)**2/m.variance[i][j],0))
 else{
 const norm=Math.hypot(...z)||1
 scores=m.labels.map(()=>0)
 let k=0
 for(let i=0;i<scores.length;i++)for(let j=i+1;j<scores.length;j++){
 scores[dot(m.weights[k],z)/norm+m.bias[k]>0?i:j]++;k++
 }}
 if(rank)return scores.map((v,i)=>[m.labels[i],v]).sort((a,b)=>b[1]-a[1])
 return m.labels[scores.indexOf(Math.max(...scores))]
}
function summarize(frames){
 const x=Array(778).fill(0)
 for(let h=0;h<3;h++){
 const start=[0,132,195][h],size=[132,63,63][h]
 const arr=frames.map(r=>{
 const p=r.poseLandmarks,a=p?.[11],b=p?.[12],pts=[p,r.leftHandLandmarks,r.rightHandLandmarks][h]
 if(!a||!b||!pts||Math.min(a.visibility,b.visibility)<.5)return null
 const s=Math.hypot(a.x-b.x,a.y-b.y)
 if(s<.0001)return null
 return pts.flatMap(t=>[(t.x-(a.x+b.x)/2)/s,(t.y-(a.y+b.y)/2)/s,(t.z-(h?0:(a.z+b.z)/2))/s,...(h?[]:[t.visibility])])
 })
 const valid=arr.filter(Boolean)
 x[774+h]=valid.length/frames.length
 if(!valid.length)continue
 for(let j=0;j<size;j++){
 let k=start+j,mean=valid.reduce((s,v)=>s+v[j],0)/valid.length
 x[k]=mean;x[k+258]=Math.sqrt(valid.reduce((s,v)=>s+(v[j]-mean)**2,0)/valid.length)
 const motion=arr.flatMap((v,i)=>v&&arr[i-1]?[Math.abs(v[j]-arr[i-1][j])]:[])
 x[k+516]=motion.reduce((a,b)=>a+b,0)/(motion.length||1)
 }}
 x[777]=1
 if(!x.every(Number.isFinite)||x[774]<.5||Math.max(x[775],x[776])<.2)throw Error('Keep your shoulders and hands in view and try again.')
 return combined(x)
}

function richInput(x){
 const out=x.slice(),dist=(i,j)=>Math.hypot(...[0,1,2].map(k=>x[i+k]-x[j+k]))
 for(const start of [63,126])for(let i=1;i<=5;i++)for(let j=i+1;j<=5;j++)out.push(dist(start+12*i,start+12*j))
 for(let i=9;i<15;i++)out.push(x[i]-x[i%3])
 out.push(dist(9,12))
 return out
}

