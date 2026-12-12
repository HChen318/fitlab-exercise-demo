const $ = id => document.getElementById(id);
const paths = {
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
  play: '<path fill="currentColor" d="M6 4v16l13-8Z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  heart: '<path d="M20.8 5.5a5.4 5.4 0 0 0-7.7 0L12 6.6l-1.1-1.1a5.4 5.4 0 0 0-7.7 7.7L12 21.5l8.8-8.3a5.4 5.4 0 0 0 0-7.7Z"/>',
  weight: '<path d="M6 4 3 7l4 4 3-3zM18 20l3-3-4-4-3 3zM9 9l6 6M2 4l2-2m16 20 2-2M4 4l-1-1m18 18-1-1"/>' ,
  down: '<path d="m6 9 6 6 6-6"/>',
  bars: '<path d="M5 19v-4m7 4V10m7 9V5" stroke-width="3"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(s => s.innerHTML=icon(s.dataset.icon));
const parts = ['全部','胸部','背部','肩部','手臂','腿部','臀部','核心','全身'];
const levels = ['全部难度','初级','中级','高级'];
let part = '全部', favoritesOnly = false;
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem('fitlab.saved') || '[]')); } catch {}
function selectOptions(id, options) {
  const select = $(id);
  options.forEach(text => select.add(new Option(text,text)));
  select.onchange = render;
}
selectOptions('gear',['全部器械',...new Set(exercises.map(e=>e.gear))]);
selectOptions('level',levels);
$('parts').innerHTML = parts.map(text=>'<button>'+text+'</button>').join('');
$('parts').onclick = event => {
  if (event.target.tagName !== 'BUTTON') return;
  part = event.target.textContent;
  render();
};
$('query').oninput = render;
$('favorites').onclick = () => {
  favoritesOnly = !favoritesOnly;
  clearFilters();
};
function clearFilters(){
  part='全部';
  $('gear').selectedIndex=$('level').selectedIndex=0;
  $('query').value='';
  render();
}
document.addEventListener('keydown', event=>{
  if(event.key==='/' && !$('modal').open && document.activeElement!==$('query')){
    event.preventDefault();
    $('query').focus();
  }
});
function heart(e){
  return '<button class="heart" data-save="'+e.id+'" aria-label="收藏'+e.name+'" aria-pressed="'+saved.has(e.id)+'">'+icon('heart')+'</button>';
}
function badge(e){
  return '<span class="badge l'+e.level+'"><i></i><i></i><i></i>'+levels[e.level]+'</span>';
}
function render(){
  $('favorites').setAttribute('aria-pressed',favoritesOnly);
  for(const b of $('parts').children) b.setAttribute('aria-pressed',b.textContent===part);
  for (const key of ['gear','level']) {
    $(key+'Label').textContent=$(key).value;
    $(key).parentNode.classList.toggle('active',$(key).selectedIndex>0);
  }
  const search = $('query').value.trim().toLowerCase();
  const list=exercises.filter(e=>
    (!favoritesOnly || saved.has(e.id)) &&
    (part==='全部' || e.part===part) &&
    (!$('gear').selectedIndex || e.gear===$('gear').value) &&
    (!$('level').selectedIndex || e.level===$('level').selectedIndex) &&
    [e.name,e.english,e.muscles,e.part,e.gear].some(value=>value.toLowerCase().includes(search))
  );
  $('results').innerHTML = list.map(e=>`
    <article>
      <button class="card" data-open="${e.id}" aria-label="查看${e.name}${e.id===1?' 3D 示范和':''}动作要领">
        <span class="photo"><img src="assets/${e.id}.webp" alt="${e.name}" />
          ${e.id===1?'<span class="chip3d">'+icon('cube')+'3D 示范</span>':''}
        </span>
        <span class="info">
          <span><strong>${e.name}</strong><small>${e.part}<em></em>${e.gear}</small></span>
          ${badge(e)}
        </span>
      </button>${heart(e)}
    </article>`).join('');
  if (!list.length) {
    const empty=favoritesOnly && !saved.size;
    $('results').innerHTML='<div class="empty">'+icon(empty?'heart':'search')+'<p>'+(empty?'还没有收藏动作':'没有符合条件的动作')+'</p><button>'+(empty?'浏览全部动作':'清除筛选')+'</button></div>';
    $('results').querySelector('button').onclick=()=>{
      if(empty) favoritesOnly=false;
      clearFilters();
    };
  }
}
const modal=$('modal');
function viewerMarkup(){
  return `<div class="viewer">
    <div class="viewerTitle">${icon('cube')} 3D 示范 <span id="phase"></span></div>
    <canvas aria-label="杠铃卧推三维动画，拖动可旋转视角"></canvas>
    <div class="hint">拖动旋转视角</div>
    <div class="controls">
      <button id="play" aria-label="暂停"></button>
      <input type="range" min="0" max="1000" value="0" id="progress" aria-label="动作进度">
      <button id="speed" aria-label="切换播放速度">1×</button>
      <button id="resetView" aria-label="重置视角" title="重置视角">${icon('reset')}</button>
    </div>
  </div>`;
}
function details(e){
  const photo='<img src="assets/'+e.id+'.webp" alt="'+e.name+'">';
  modal.classList.toggle('bench',e.id===1);
  modal.innerHTML=`
    <button id="close" aria-label="关闭">${icon('close')}</button>
    ${e.id===1?viewerMarkup():photo}
    <div class="details">
      <div class="heading"><h2 id="modalTitle">${e.name}</h2>${badge(e)}${heart(e)}</div>
      <p>${e.english} · ${e.gear}</p>
      <h3>主要发力</h3><p>${e.muscles}</p>
      <h3>动作要领</h3>
      <ol>${e.steps.map(step=>'<li>'+step+'</li>').join('')}</ol>
    </div>`;
  $('close').onclick=()=>modal.close();
  modal.showModal();
  modal.scrollTop=0;
  if(e.id===1){
    const viewer=modal.querySelector('.viewer');
    try {
      const dispose=startBench(viewer);
      modal.addEventListener('close',dispose,{once:true});
    } catch(error) {
      console.error(error);
      viewer.innerHTML=photo+'<p class="hint">3D 加载失败，请使用支持 WebGL 的浏览器。</p>';
    }
  }
}
modal.onclick=event=>{
  if(event.target!==modal) return;
  const bounds=modal.getBoundingClientRect();
  if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom) modal.close();
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if (!btn) return;
  if (btn.dataset.open) details(exercises.find(e=>e.id===Number(btn.dataset.open)));
  if (btn.dataset.save) {
    const id=Number(btn.dataset.save);
    saved.has(id)?saved.delete(id):saved.add(id);
    try{localStorage.setItem('fitlab.saved',JSON.stringify([...saved]));}catch{}
    document.querySelectorAll('[data-save="'+id+'"]').forEach(button=>button.setAttribute('aria-pressed',saved.has(id)));
    if(favoritesOnly) render();
  }
});
render();
