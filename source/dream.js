// All dictionaries are bundled at build time. No requests leave the report.
function mountDream(games,names){
 const box=document.getElementById('dream'),get=id=>box.querySelector('#'+id)
 const aliases=@@ALIASES@@,letters=@@INITIALS@@
 const py=new Map(Object.entries(letters).flatMap(([key,chars])=>[...chars].map(c=>[c,key])))
 const clean=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{Script=Han}a-z0-9]/gu,'')
 const variants={'战争交响乐':'zzjxy','灵魂乐流':'lhyl','多重射击':'dcsj','三重射击':'scsj','弹跳蜜蜂':'ttmf','弹球':'tq','魄罗之王的弹跳':'plzwdtt','乐芙兰':'yfl','回力OK镖':'hlb', '掷骰狂人':'zskr'}
 const initials=s=>[...s].map(c=>py.get(c)||c).join('')
 const known=g=>g.aug.length>0
 const rows=games.map(g=>({...g,h:String(g.h),aug:[...new Set((g.aug||[]).map(String))]})).sort((a,b)=>b.t-a.t)
 const ids={h:new Set(Object.keys(names.heroes)),a:new Set(Object.keys(names.augments))}
 const maxPicks=6,frequent=new Map()
 // Enumerate sets of one to three for the shortcuts only. Manual queries allow all six slots.
 function register(g,aug,start,picks){
  for(let j=start;j<aug.length;j++){
   const chosen=picks.concat(aug[j]),key=[g.h,...chosen].join(':')
   if(!frequent.has(key))frequent.set(key,{h:g.h,chosen,n:0,w:0})
   const entry=frequent.get(key)
   entry.n++;entry.w+=Number(g.w)
   if(chosen.length<3)register(g,aug,j+1,chosen)
  }
 }
 for(const g of rows){
  ids.h.add(g.h)
  for(const a of g.aug)ids.a.add(a)
  register(g,g.aug.slice().sort(),0,[])
 }
 const popular=[]
 for(const entry of frequent.values()){
  const size=entry.chosen.length,prev=popular[size]
  if(!prev||entry.n>prev.n||entry.n===prev.n&&entry.w>prev.w)popular[size]=entry
 }
 frequent.clear()
 const labels={h:'英雄',a:'海克斯'}
 const options={h:[],a:[]}
 for(const k of ['h','a'])for(const id of ids[k]){
  const label=k==='h'?names.heroes[id]||'英雄 '+id:names.augments[id]?.[0]||'强化 '+id
  const nick=k==='h'?(aliases[id]||'').split(' ').filter(x=>x!==label&&x):[]
  const keys=[label,...nick].flatMap(s=>[clean(s),initials(clean(s)),variants[s]]).filter(Boolean)
  const meta=k==='h'?nick.find(s=>/[\u3400-\u9fff]/.test(s))||'':({silver:'白银',gold:'黄金',prismatic:'棱彩'}[names.augments[id]?.[1]]||'')
  options[k].push({id,label,keys:[...new Set([...keys,id])],meta})
 }
 if(D.season?.n)prepareBridge(D.season,options.h,clean)
 const lookup=k=>new Map(options[k].map(x=>[x.id,x.label]))
 const hn=lookup('h'),an=lookup('a')
 const field=(k,hint)=>`<div class="wishField"><label for="wish-${k}">${labels[k]}</label>
 <div class="wishInput"><input id="wish-${k}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wishList" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${hint}" maxlength="64"><button id="wishClear-${k}" aria-label="清除${labels[k]}输入">×</button></div></div>`
 box.querySelector('h2').insertAdjacentHTML('beforeend','<button id="wishReset">清空选择</button>')
 box.insertAdjacentHTML('beforeend',`<p>用汉字或拼音首字母搜索。可选 1～6 个海克斯，只统计同一局全部拿齐的场次。</p>
 <div class="wishForm">${field('h','寒冰 / HB / AX')}<span aria-hidden="true">＋</span>${field('a','大法师 / DFS')}</div>
 <div id="wishPicks" class="flex" aria-label="已选海克斯" hidden></div>
 <div id="wishChoices" hidden><div id="wishHint"></div><div role="listbox" id="wishList"></div></div>
 <div id="wishResult" aria-live="polite"></div><div id="wishGames"></div>
 <details id="wishQuick" open><summary>全报告最常见的组合</summary>
 <div class="wishExamples">${popular.map((entry,size)=>`<button data-wish="${size===1?'top':'top'+size}"><small>${size} 项</small><span>${[hn.get(entry.h),...entry.chosen.map(id=>an.get(id))].map(esc).join(' ＋ ')}</span><b>${entry.n} 局 · ${pct(entry.w,entry.n)}</b></button>`).join('')||'<small>缺少强化记录，暂无推荐。</small>'}</div></details>
 <div class="flex wishShortcuts"><small>快捷查询</small><button data-wish="22:2087">寒冰 ＋ 大法师</button><button data-wish="48:2129">巨魔 ＋ 地形专家</button></div>
 <p class="wishNote">范围为本报告的 ${rows.length} 局海斗。仅统计结算记录中实际选取的海克斯，同一组合每局只计一次。</p>`)
 const fields={h:get('wish-h'),a:get('wish-a')},selected={h:'',a:[]}
 const list=get('wishList'),menu=get('wishChoices')
 let open='',items=[],index=-1
 function hasAll(g){return selected.a.every(id=>g.aug.includes(id))}
 function draw(){
  const {h,a}=selected,amount=a.length
  const base=rows.filter(g=>!h||g.h===h)
  const checked=base.filter(known)
  const found=amount?checked.filter(hasAll):base
  const wins=found.filter(g=>g.w).length
  const missing=base.length-checked.length
  const incomplete=!h&&fields.h.value.trim()
  const title=[h&&hn.get(h),...a.map(id=>an.get(id))].filter(Boolean).map(esc).join(' ＋ ')
  const chips=get('wishPicks')
  chips.hidden=!amount
  chips.innerHTML=amount?`<small>已选 ${amount} / ${maxPicks}</small>`+a.map(id=>`<button data-remove-wish="${esc(id)}" aria-label="移除${esc(an.get(id))}">${esc(an.get(id))} <span aria-hidden="true">×</span></button>`).join('')+`<button id="wishClearAll">清空海克斯</button>`:''
  fields.a.disabled=amount>=maxPicks
  fields.a.placeholder=fields.a.disabled?'已选满，移除后可更换':amount?'继续添加海克斯':'大法师 / DFS'
  const parent=get('wishResult'),log=get('wishGames')
  log.replaceChildren()
  for(const b of box.querySelectorAll('[data-wish]')){
   const [hero,...ids]=shortcut(b.dataset.wish)
   b.setAttribute('aria-pressed',hero===h&&amount===ids.length&&ids.every(id=>a.includes(id)))
  }
  for(const k of ['h','a'])get('wishClear-'+k).disabled=!fields[k].value
  if(incomplete||(!h&&!amount)){
   parent.innerHTML=incomplete?'<p class="wishEmpty">请选择英雄，或清空英雄栏以查询全部英雄。</p>':''
   return
  }
  const denom=amount?checked.length:rows.length
  const unavailable=amount&&base.length&&!checked.length
  const count=unavailable?'—':found.length
  const ratio=pct(found.length,denom)
  const detail=unavailable?'这些对局均缺少海克斯记录，无法判断。':!base.length?'查询范围内没有使用过这位英雄。':amount?
   `${h?esc(hn.get(h))+' 出场 '+base.length+' 局，':''}${missing||!h?checked.length+' 局有强化记录，':''}${amount>1?'拿齐比例':'选取率'} ${ratio}。${missing?missing+' 局缺少记录，未参与占比计算。':''}`:
   `占全部海斗的 ${ratio}。再选一个海克斯，可查看组合场次。`
  parent.innerHTML=`<div class="wishSummary"><div class="wishTitle">${title}</div>
  <div class="stats"><div><b id="wishCount">${count}</b><small>${amount>1?'拿齐场次':amount?(h?'组合场次':'选取场次'):'出场次数'}</small></div><div><b>${unavailable?'—':wins+' / '+(found.length-wins)}</b><small>胜场 / 负场</small></div><div><b>${pct(wins,found.length)}</b><small>胜率</small></div></div>
  <p>${detail}</p></div>`
  if(!found.length)return
  log.innerHTML=`<details><summary>查看 ${found.length} 局明细 · 最近一次 ${date(found[0])}</summary><div class="scroll"></div></details>`
  const details=log.firstElementChild
  details.ontoggle=()=>{
   const target=details.querySelector('.scroll')
   if(!details.open||target.childElementCount)return
   target.innerHTML=found.map(g=>`<div class="row"><div class="key"><b><em class="${g.w?'':'loss'}">${g.w?'胜':'负'}</em>　${esc(hn.get(g.h))}　${kda(g)}</b><small>${date(g)} ${time(g)} · ${Math.floor(g.sec/60)} 分 ${g.sec%60} 秒</small><br><small>${g.aug.map(id=>a.includes(id)?'<mark>'+esc(an.get(id))+'</mark>':esc(an.get(id))).join(' · ')||'无强化记录'}</small></div></div>`).join('')
  }
 }
 function close(){
  if(open){fields[open].setAttribute('aria-expanded','false');fields[open].removeAttribute('aria-activedescendant')}
  open='';menu.hidden=true;index=-1
 }
 function shortcut(key){
  if(!key.startsWith('top'))return key.split(':')
  const item=popular[Number(key.slice(3))||1]
  return [item.h,...item.chosen]
 }
 function setHero(id){selected.h=id;fields.h.value=hn.get(id)||''}
 function preset([h,...augments]){
  close();setHero(h);selected.a=augments;fields.a.value='';draw()
 }
 function choose(i){
  if(!open||!items[i])return
  const input=fields[open],id=items[i].id
  if(open==='h')setHero(id)
  else if(selected.a.length<maxPicks&&!selected.a.includes(id)){
   selected.a.push(id);input.value=''
  }
  close();draw();input.blur()
 }
 get('wishPicks').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  close()
  selected.a=btn.id==='wishClearAll'?[]:selected.a.filter(id=>id!==btn.dataset.removeWish)
  fields.a.value='';draw()
 }
 function highlight(i){
  if(!items.length)return
  if(index>=0)list.children[index].setAttribute('aria-selected','false')
  index=(i+items.length)%items.length
  const el=list.children[index];el.setAttribute('aria-selected','true')
  fields[open].setAttribute('aria-activedescendant',el.id)
  if(el.offsetTop<list.scrollTop)list.scrollTop=el.offsetTop
  else if(el.offsetTop+el.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=el.offsetTop+el.offsetHeight-list.clientHeight
 }
 function search(k){
  close();open=k
  const input=fields[k],hits=new Map()
  const raw=k==='h'&&selected.h?'':input.value.trim(),q=clean(raw)
  for(const g of rows){
   if((k==='a'&&selected.h&&g.h!==selected.h)||!hasAll(g))continue
   for(const id of k==='a'?g.aug:[g.h])hits.set(id,(hits.get(id)||0)+1)
  }
  const rank=x=>!raw?0:x.label===raw?-1:!q?(x.label.includes(raw)?0:4):x.keys.includes(q)?0:x.keys.some(s=>s.startsWith(q))?1:x.keys.some(s=>s.includes(q))?2:4
  items=options[k].filter(x=>k==='h'||!selected.a.includes(x.id)).map(x=>({...x,rank:rank(x),n:hits.get(x.id)||0}))
   .filter(x=>x.rank<4).sort((x,y)=>x.rank-y.rank||y.n-x.n||x.label.localeCompare(y.label,'zh-CN'))
  input.setAttribute('aria-expanded','true');menu.hidden=false
  list.setAttribute('aria-label',labels[k]+'搜索结果')
  const dup=k==='a'&&selected.a.some(id=>an.get(id)===raw||id===raw)
  get('wishHint').textContent=dup&&!items.length?'这个海克斯已选，点标签可移除。':items.length?items.length+' 项 · '+(selected.a.length?'右侧为加入后同局拿齐的场次':k==='a'&&selected.h?'右侧为该英雄选取的场次':'右侧为本报告中的场次'):'没有匹配的'+labels[k]+'，试试换个名字或首字母。'
  list.innerHTML=items.map((x,i)=>`<div id="wishOpt${i}" role="option" aria-selected="false" data-idx="${i}"><span>${esc(x.label)} ${x.meta?'<small>'+esc(x.meta)+'</small>':''}</span><b>${x.n} 局</b></div>`).join('')
  list.scrollTop=0;highlight(0)
 }
 for(const k of ['h','a']){
  const input=fields[k]
  input.onfocus=()=>{if(k==='h'&&selected.h)input.select();search(k)}
  input.onclick=()=>{if(!open)search(k);if(k==='h'&&selected.h)input.select()}
  input.oninput=()=>{if(k==='h')selected.h='';search(k);draw()}
  input.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Escape'||e.key==='Tab'){close();return}
   if(e.key==='Enter'&&open){e.preventDefault();choose(index);return}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    if(!open)search(k);else highlight(index+(e.key==='ArrowDown'?1:-1))
   }
  }

  get('wishClear-'+k).onclick=()=>{close();if(k==='h')setHero('');else input.value='';draw();input.focus()}
 }
 list.onmousedown=e=>e.preventDefault()
 list.onclick=e=>{const item=e.target.closest('[data-idx]');if(item)choose(+item.dataset.idx)}
 document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!e.target.closest('.wishInput'))close()})
 document.addEventListener('focusin',e=>{if(!box.contains(e.target))close()})
 for(const b of box.querySelectorAll('[data-wish]'))b.onclick=()=>{preset(shortcut(b.dataset.wish));get('wishResult').scrollIntoView({block:'nearest'})}
 document.addEventListener('diarywish',e=>{preset(e.detail);const log=get('wishGames').querySelector('details');if(log)log.open=true})
 get('wishReset').onclick=()=>preset([''])
 draw()
 return {options,clean,rows}
}
