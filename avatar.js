const canvas=document.getElementById('view'),g=canvas.getContext('2d')
const portrait=new Image()
portrait.src='presenter.png'
const idle=[[0,-.7,0],[.5,0,0],[-.5,0,0],[.69,.84,0],[-.69,.84,0],[.56,1.61,0],[-.56,1.61,0]]
function letterWrist(l,t){
 const path=l==='J'?[[0,-42],[0,65],[32,91],[66,58]]:l==='Z'?[[48,-50],[-34,-50],[42,26],[-38,26]]:[[0,0],[0,0]]
 const u=Math.min(.999,t)*(path.length-1),j=Math.floor(u)
 const shift=path[j].map((v,i)=>v+(path[j+1][i]-v)*(u-j))
 return [300+shift[0],415+shift[1]]
}
let presenterMessage='Loading 3D presenter…'
function draw(frame,letter,t,next){
 if(window.signRig)return window.signRig(frame,letter,t,next)
 g.clearRect(0,0,1100,850)
 g.fillStyle='rgba(6,19,45,.76)'
 g.fillRect(0,356,1100,120)
 g.fillStyle='white';g.textAlign='center';g.font='bold 32px sans-serif'
 g.fillText(presenterMessage,550,428,1040)
}
