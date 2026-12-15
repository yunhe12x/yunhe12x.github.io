// Browser replay of saved observations. No model or hardware access.
(() => {
  const get = id => document.getElementById(id)
  const set = (id,value) => { get(id).textContent = value }
  const all = key => [...document.querySelectorAll('[data-'+key+']')]
  const select = (key,value) => {
    for(const btn of all(key)) btn.setAttribute('aria-pressed',btn.dataset[key]===value)
  }
  for(const btn of all('tool')) btn.addEventListener('click',()=>{
    select('tool',btn.dataset.tool)
    for(const panel of all('panel'))panel.hidden = panel.dataset.panel !== btn.dataset.tool
  })
  let method = 'round'
  let extent = 'partial'
  const stories = {
    native:'两次原生执行共享输入和条件。参考 hook 在正式测量前移除。曲线在零线上重合。',
    eager:'在这个小模型中，只让 Dynamo 捕获图，后端仍用 eager 运行。结果和原生对照一致。',
    aot_eager:'加入 AOT 路径后，十步结果仍与基准一致。该测试没有覆盖 Inductor 的生成代码。',
    round:'每步写回 BF16 再转回 FP32，十步多出 20 次转换。同输入误差始终低于 0.002，独立滚动的最大误差在第九步超过 0.008。误差没有逐步单调增加。',
    repair:'移除人为插入的 BF16 往返，保留相同的 AOT 路径。额外转换消失，十步都回到参考值。这次修正只针对所构造的舍入问题。'
  }

  function draw(row,i){
    const x = n => 60 + 44*n
    const y = err => 184-err*16500
    const out = []
    for (const v of [0,.0025,.005,.0075,.01]){
      out.push('<path d="M54 '+y(v)+'H470" class="gridline"/><text x="49" y="'+(y(v)+4)+'" text-anchor="end">'+(+v.toFixed(4))+'</text>')
    }
    for (let n=0;n<10;n++) out.push('<text x="'+x(n)+'" y="208" text-anchor="middle">'+(n+1)+'</text>')
    out.push('<path d="M'+x(i)+' 12V188" class="marker"/>')
    for(const group of ['roll','local']){
      const vals = row[group].max
      const points = vals.map((v,k)=>x(k)+','+y(v)).join(' ')
      out.push('<g class="'+group+'"><polyline points="'+points+'"/><circle cx="'+x(i)+'" cy="'+y(vals[i])+'" r="'+(group==='roll'?6:4)+'"/></g>')
    }
    get('drift-plot').innerHTML=out.join('')
  }
  function cpu(){
    const i = Number(get('step').value)-1
    const row=vlaData.cpu[method], k=row.roll.argmax[i]
    select('path',method)
    set('step-label',(i+1)+' / 10')
    set('local-max',row.local.max[i].toFixed(7))
    set('roll-max',row.roll.max[i].toFixed(7))
    set('roll-mae',row.roll.mae[i].toFixed(7))
    set('roll-index',row.roll.max[i]===0?'无差异':'['+Math.floor(k/14)+', '+k%14+']')
    const {fresh,propagated,total}=row.signed
    const signed=v=>(v>0?'+':'')+v.toFixed(8)
    set('fresh',signed(fresh[i]))
    set('propagated',signed(propagated[i]))
    set('total',signed(total[i]))
    const polarity=fresh[i]*propagated[i]
    const detail=polarity<0?'两项方向相反，抵消了一部分。':polarity>0?'两项方向相同，偏差叠加。':'这一步两条路径从同一个状态出发。'
    set('signed-reading',row.roll.max[i]===0?'本步所有坐标均与原生结果一致。':
      '第 '+(i+1)+' 步，动作序列第 '+(Math.floor(k/14)+1)+' 帧、第 '+(k%14+1)+' 维。'+detail+
      (Math.abs(propagated[i])>Math.abs(fresh[i])?'在这个坐标，先前状态的影响更大。':'')+
      '每一步都重新选取坐标，不能把图中两条曲线的最大值直接相减。')
    set('mm',row.counts['aten::mm']+' 次')
    set('copies',row.counts['aten::_to_copy']+' 次')
    set('cpu-finding',stories[method])
    draw(row,i)
  }
  function gpu(){
    const prompt=Number(get('prompt').value), horizon=Number(get('horizon').value)
    const fill=Number(get('fill').value), full=extent==='full'
    const row=vlaData.gpu.rows.find(d=>d.prompt===prompt&&d.horizon===horizon&&d.fill===fill&&d.full===full)
    const n=968+horizon
    const missed=Math.max(0,n-row.cover)
    select('cover',extent)
    set('gpu-label',vlaData.gpu.device.replace('NVIDIA GeForce ','')+' · CUDA 实测')
    set('address','有效前缀 '+(768+prompt)+'　/　物理长度 968 + '+horizon+' = '+n+'　/　覆盖宽度 '+row.cover)
    const cells=row.tail.map((v,k)=>{
      const col=n-8+k, stale=col>=row.cover
      const item=document.createElement('div')
      item.className=stale?'stale':k>=4?'hot':''
      const tag=stale?'未写入':k>=4?'高权重':'已写入'
      item.innerHTML='<b>'+col+'</b><span>'+tag+'</span><code>'+v.toFixed(5)+'</code>'
      return item
    })
    get('columns').replaceChildren(...cells)
    set('mass',row.mass.toFixed(6))
    set('observed',row.context.toFixed(6))
    set('reference',row.ref.toFixed(6))
    set('omitted',missed)
    let message='这一行全部覆盖，GPU 结果与解析值在 10⁻⁶ 内一致。'
    if(missed>0) {
      message = fill===0 ? '概率和依然接近 1，但有 '+missed+' 列没写。输出的绝对误差是 '+Math.abs(row.context-row.ref).toFixed(6)+'。把旧值换成 1/256，再看输出是否变化。' :
        '只改变旧缓冲，概率和多出 '+(missed/256).toFixed(6)+'。即使模型输入完全相同，未写列也会带回之前的值。切换到按物理长度扩展再核对。'
    }else if(n<=1024)message+=' 把动作步数切到 57，观察刚越过边界的一列。'
    else message+=' 保持覆盖宽度，切换旧值后结果仍应不变。'
    set('gpu-finding',message)
  }
  for(const b of all('path'))b.onclick=()=>{method=b.dataset.path;cpu()}
  for(const b of all('cover'))b.onclick=()=>{extent=b.dataset.cover;gpu()}
  for(const id of ['prompt','horizon','fill'])get(id).onchange=gpu
  get('step').oninput=cpu
  cpu()
  gpu()
})()
