// Seeded landscape studies keep the demo offline and independent of any user library.
function landscape(id){
 const canvas=document.createElement('canvas')
 canvas.width=600;canvas.height=740
 const c=canvas.getContext('2d')
 let seed=id*383+41
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const [sky,light,haze,dark]=[
 ['#77969c','#ffdb9d','#da8954','#092f35'],
 ['#536b93','#ffd4b8','#ad777c','#142542'],
 ['#8ebfbf','#fff5bd','#81aaa1','#082e33']
 ][id]
 const gradient=c.createLinearGradient(0,0,0,490)
 gradient.addColorStop(0,sky);gradient.addColorStop(.8,light);gradient.addColorStop(1,haze)
 c.fillStyle=gradient;c.fillRect(0,0,600,740)
 c.fillStyle='#fff7cf';c.shadowBlur=60;c.shadowColor=light
 c.beginPath();c.arc([385,205,315][id],[197,245,160][id],58,0,7);c.fill();c.shadowBlur=0
 for(let i=0;i<9;i++){
  const phase=random()*6
  const color=c.createLinearGradient(0,195+i*53,0,430+i*48)
  color.addColorStop(0,dark);color.addColorStop(1,i<6?haze:dark)
  c.fillStyle=color;c.globalAlpha=.23+.095*i
  let offset=0
  for(let x=0;x<600;x++){
   offset=offset*.985+(random()-.5)*7
   const y=300+i*49+70*Math.sin(phase+x/155)+21*Math.cos(x/51+phase)+offset
   c.fillRect(x,y,1,740-y)
   if(i>4 && random()<.28){
    const h=(random()+.15)*Math.pow(i-4,2)*6
    for(let j=0;j<h;j++){
     const r=(.06+random()*.13)*j
     c.fillRect(x-r,y-h+j,r*2+1,2)
    }
   }
  }
 }
 const frame=c.getImageData(0,0,600,740)
 for(let i=0;i<frame.data.length;i+=4){
  const grain=(random()-.5)*25
  for(let k=0;k<3;k++)frame.data[i+k]+=grain
 }
 c.putImageData(frame,0,0)
 return canvas
}
const art=[0,1,2].map(landscape),pair=document.querySelector('.pair')
let order,choices
function render(){
 pair.replaceChildren()
 const done=order.length===3
 const ids=done?order:order.length===1?[0,1]:[2,order[choices===1?0:1]]
 document.querySelector('output').textContent=done?'已完成':(choices+1)+' / 3'
 document.querySelector('#hint').textContent=done?'从左到右按偏好排序 · 共 '+choices+' 次比较':'点击喜欢的一幅，或按 ← →'
 ids.forEach((id,i)=>{
  const el=document.createElement(done?'figure':'button')
  el.append(art[id],(done?'#'+(i+1)+' ':'')+'IMG_00'+(id+1))
  if(!done)el.onclick=()=>{
   if(!choices)order=i?[1,0]:[0,1]
   else if(!i)order.splice(choices-1,0,2)
   else if(choices===2)order.push(2)
   choices++;render()
  }
  pair.append(el)
 })
}
function reset(){choices=0;order=[0];render()}
document.querySelector('#reset').onclick=reset
document.onkeydown=e=>{
 if(!e.repeat && ['ArrowLeft','ArrowRight'].includes(e.key))pair.querySelectorAll('button')[Number(e.key==='ArrowRight')]?.click()
}
reset()
