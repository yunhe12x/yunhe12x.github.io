const shots=[
 ['map','选择未来节点，指定房间类型或遭遇。'],
 ['editor','组合触发条件与效果，应用到本局。'],
 ['kits','用模板替换初始牌组，或轮换选牌奖励。'],
 ['immediate','在局内调整资源，查看和修改永久牌组。']
]
const buttons=document.querySelectorAll('button')
function show(i){
 const [file,note]=shots[i],img=document.querySelector('img')
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 img.src=document.querySelector('#zoom').href=document.querySelector('#full').href=file+'.png'
 img.alt=buttons[i].textContent
 document.querySelector('#caption').textContent=note
}
buttons.forEach((b,i)=>b.onclick=()=>show(i))
show(0)
