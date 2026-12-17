// Use the same spellings, aliases and per-game deduplication as the combination search.
const tierLookup=(()=>{
 const {rows,options,clean}=tierIndex
 const panel=document.getElementById('tierLookup'),get=s=>panel.querySelector(s)
 const label={a:'海克斯',h:'英雄'},chosen={a:null,h:null},keys=['a','h'],inputs={}
 const byId=k=>new Map(options[k].map(x=>[x.id,x]))
 const dict={h:byId('h'),a:byId('a')}
 const img=(k,id)=>{const url=k==='h'?icon(id):gem(id);return url?`<img alt="" src="${url}">`:''}
 let current=null,order='count'
 const field=k=>`<div><label for="tier-${k}">${label[k]}</label><div class="bridgeFind">
 <input id="tier-${k}" type="text" role="combobox" aria-label="按${label[k]}查胜率" aria-controls="tier-list-${k}" aria-autocomplete="list" aria-expanded="false" autocomplete="off" maxlength="64" spellcheck="false" placeholder="${k==='a'?'大法师 / DFS':'寒冰 / HB / AX'}">
 <button class="bxClear" aria-label="清除${label[k]}筛选">×</button>
 <div class="bridgeMenu" id="tier-list-${k}" role="listbox" aria-label="${label[k]}候选" hidden></div></div></div>`
 panel.innerHTML=`<div class="pair"><h3>查英雄与海克斯</h3><button id="tier-reset">重置</button></div>
 <p>选海克斯看哪些英雄拿过，选英雄看它用过的海克斯。也可以两项一起查。</p>
 <div class="tierFields">${keys.map(field).join('')}</div>
 <div id="tier-data" aria-live="polite"></div>
 <small class="tierNote">查本人全部 ${rows.length} 局海斗，不受上方榜单门槛限制。支持汉字和拼音首字母，每局只计一次。</small>`
 const out=get('#tier-data')
 function summarize(){
  const {a,h}=chosen
  if(!a&&!h)return null
  const base=rows.filter(g=>!h||h.id===g.h),known=base.filter(g=>g.aug.length)
  const found=a?known.filter(g=>g.aug.includes(a.id)):base
  const other=a?'h':'a',unavailable=!!(a&&base.length&&!known.length)
  const breakdown=a&&h?[]:rank(found,g=>a?[g.h]:g.aug)
  if(order==='rate')breakdown.sort((x,y)=>y.rate-x.rate||y.n-x.n)
  const title=[h,a].filter(Boolean).map(x=>x.label).join('  ×  ')
  const wins=win(found),n=found.length,rate=pct(wins,n)
  const missing=base.length-known.length
  const note=unavailable?'这些对局缺少强化记录，无法判断是否拿过。':!base.length?'没有使用过这位英雄。':
   (h?'英雄出场 '+base.length+' 局，胜率 '+pct(win(base),base.length)+'。':'')+
   (a?'有强化记录的 '+known.length+' 局中，选取率 '+pct(n,known.length)+'。':'')+
   (missing?missing+' 局缺少强化记录。':'')+(n&&n<5?'样本不足 5 局。':'')
  return {a,h,title,n,wins,rate,note,found,other,breakdown,unavailable}
 }
 function draw(){
  current=summarize()
  for(const k of keys)inputs[k].value=chosen[k]?.label||''
  if(!current){
   out.innerHTML='<div class="tierStart">常用海克斯 '+A.slice(0,3).map(r=>`<button data-a="${esc(r.id)}">${esc(aug(r.id))}</button>`).join('')+(A.length?'':'暂无强化记录')+'</div>';return
  }
  const {a,h,title,n,wins,rate,note,found,other,breakdown,unavailable}=current
  const head=`<div class="tierHead">${h?img('h',h.id):''}${a?img('a',a.id):''}<b>${esc(title)}</b></div>
  <div class="tierNumbers">${[[unavailable?'—':n,a?'选取场次':'出场次数'],[unavailable?'—':wins+' / '+(n-wins),'胜场 / 负场'],[rate,'胜率']].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
  ${note?`<p>${esc(note)}</p>`:''}`
  const table=breakdown.length?`<div class="tierNav"><b>${a?'英雄分布':'海克斯分布'} · ${breakdown.length}</b><div>${['count','rate'].map((o,i)=>`<button data-order="${o}" aria-pressed="${o===order}">${i?'胜率':'场次'} ↓</button>`).join('')}</div></div>
   <div class="tierList">${breakdown.map(r=>`<button data-${other}="${esc(r.id)}">${img(other,r.id)}<span>${esc(dict[other].get(r.id).label)}<small>${r.n} 局 · ${r.w} 胜 ${r.n-r.w} 负</small></span><b>${pct(r.w,r.n)} ›</b></button>`).join('')}</div>`:''
  out.innerHTML=head+table+(a&&h?'<button data-back="h">看全部英雄</button> <button data-back="a">看全部海克斯</button>':'')+(n?`<details><summary>查看 ${n} 局明细</summary><div class="scroll"></div></details>`:'')
  const details=out.querySelector('details')
  if(details)details.ontoggle=()=>{
   const log=details.lastElementChild
   if(!details.open||log.childElementCount)return
   log.innerHTML=found.map(g=>`<div class="review"><b>${date(g)} ${time(g)} · ${esc(dict.h.get(g.h).label)} · ${g.w?'胜':'负'} · ${kda(g)}</b><br><small>${g.aug.map(id=>id===a?.id?'<mark>'+esc(aug(id))+'</mark>':esc(aug(id))).join(' · ')||'无强化记录'}</small></div>`).join('')
  }
 }
 for(const k of keys){
  const input=inputs[k]=get('#tier-'+k),menu=get('#tier-list-'+k)
  let hits=[],pos=0
  function close(){
   menu.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')
   input.value=chosen[k]?.label||''
  }
  function move(i){
   if(!hits.length)return
   pos=(i+hits.length)%hits.length
   for(const row of menu.children)row.setAttribute('aria-selected',row===menu.children[pos])
   const active=menu.children[pos];input.setAttribute('aria-activedescendant',active.id)
   if(active.offsetTop<menu.scrollTop)menu.scrollTop=active.offsetTop
   if(active.offsetTop+active.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=active.offsetTop+active.offsetHeight-menu.clientHeight
  }
  function search(){
   const word=clean(input.value),scope=rows.filter(g=>k==='a'?(!chosen.h||g.h===chosen.h.id):(!chosen.a||g.aug.includes(chosen.a.id)))
   const counts=new Map(rank(scope,g=>k==='a'?g.aug:[g.h]).map(r=>[r.id,r.n]))
   const grade=x=>!word?0:clean(x.label)===word?-1:x.keys.includes(word)?0:x.keys.some(key=>key.startsWith(word))?1:x.keys.some(key=>key.includes(word))?2:3
   hits=options[k].filter(x=>grade(x)<3).sort((x,y)=>grade(x)-grade(y)||(counts.get(y.id)||0)-(counts.get(x.id)||0))
   menu.innerHTML=hits.map((x,i)=>`<div id="tier-${k}-${i}" role="option" data-index="${i}">${img(k,x.id)}<strong>${esc(x.label)}</strong><span>${esc(x.meta)}</span><small>${counts.get(x.id)||0} 局</small></div>`).join('')||'<div class="bridgeEmpty">没有匹配项，试试名字或首字母。</div>'
   menu.hidden=false;menu.scrollTop=0;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');move(0)
  }
  function pick(i){if(hits[i]){chosen[k]=hits[i];close();draw();input.blur()}}
  input.onfocus=()=>{input.value='';search()}
  input.oninput=search
  input.onblur=close
  input.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Escape'){input.blur();return}
   if(e.key==='Enter'&&!menu.hidden){e.preventDefault();pick(pos)}
   if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();move(pos+(e.key==='ArrowUp'?-1:1))}
  }
  menu.onmousedown=e=>e.preventDefault()
  menu.onclick=e=>{const row=e.target.closest('[data-index]');if(row)pick(+row.dataset.index)}
  input.nextElementSibling.onclick=()=>{chosen[k]=null;draw()}
 }
 get('#tier-reset').onclick=()=>{chosen.h=chosen.a=null;order='count';draw()}
 out.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.order){order=b.dataset.order;draw();return}
  if(b.dataset.back)chosen[b.dataset.back]=null
  for(const k of keys)if(b.dataset[k])chosen[k]=dict[k].get(b.dataset[k])
  draw();panel.scrollIntoView({block:'start'})
 }
 document.getElementById('boards').onclick=e=>{
  const b=e.target.closest('[data-tier-pick]');if(!b)return
  chosen.h=null;chosen.a=dict.a.get(b.dataset.tierPick);draw();panel.scrollIntoView({block:'start'})
 }
 draw()
 return ()=>current
})()

