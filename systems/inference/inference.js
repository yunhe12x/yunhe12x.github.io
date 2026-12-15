(() => {
  const el = id => document.getElementById(id);
  function choices(group, render) {
    const options = group.querySelectorAll('button');
    for (const btn of options) btn.addEventListener('click', () => {
      for (const option of options) option.setAttribute('aria-pressed',String(btn===option));
      render(btn);
    });
    render(group.querySelector('[aria-pressed="true"]'));
  }
  function measure(button) {
    const {kernelUs:[before,after],timesMs} = measurements[button.dataset.length];
    const median = list => [...list].sort((a,b)=>a-b)[1];
    const times = Object.entries(timesMs).map(([name,trials])=>({name,trials,mid:median(trials)}));
    const baseline=median(timesMs.NInfer), optimized=median(timesMs.Wavefill);
    el('speedup').textContent=(before/after).toFixed(2)+'×';
    el('micro').textContent=(before/1000).toFixed(2)+' → '+(after/1000).toFixed(2)+' ms';
    el('reduction').textContent=((1-optimized/baseline)*100).toFixed(1)+'%';
    el('http').textContent=Math.round(baseline)+' → '+Math.round(optimized)+' ms';
    const max = Math.max(...times.map(t=>t.mid));
    el('bars').innerHTML=times.map(({name,mid}) =>
      '<div class="row"><span>'+name+'</span><div class="track"><div style="width:'+mid/max*100+'%"></div></div><b>'+Math.round(mid)+'</b></div>'
    ).join('');
    el('times').innerHTML=times.map(({name,trials}) =>
      '<tr><th scope="row">'+name+'</th>'+trials.map(t=>'<td>'+t.toFixed(2)+'</td>').join('')+'</tr>'
    ).join('');
  }
  const sm=170;
  const grid=el('sm-grid');
  for(let i=0;i<sm;i++) grid.append(document.createElement('i'));
  function schedule(button) {
    const n=Number(button.dataset.shards);
    const total=48*n, waves=Math.ceil(total/sm), last=total-sm*(waves-1);
    [...grid.children].forEach((cell,i)=>cell.classList.toggle('busy',i<last));
    el('parts').textContent=n;
    el('occupancy').textContent=total+' 个线程块，分 '+waves+' 波执行。'+
      (waves===1 ? '这一波有 '+(sm-last)+' 个 SM 空闲。' : '第一波占满，第二波只剩 '+last+' 个线程块。');
    el('wave').textContent='最后一波 '+last+' / '+sm+'　·　平均波次利用率 '+(100*total/(sm*waves)).toFixed(1)+'%';
  }
  choices(document.querySelector('#measure .choices'),measure);
  choices(document.querySelector('#kernel .choices'),schedule);
})();
