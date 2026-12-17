// A single index and selection shared between the diary and the full report.
let bridge
function prepareBridge(season,heroes,clean){
 const recent=season.events.slice().sort((a,b)=>b.t-a.t)
 const full=recent.filter(g=>g.lineup?.length===10)
 const legacy=!full.length,oldIds=new Set([17,22,48]),entries=new Map()
 const events=legacy?recent:full
 function addHero(x){
  entries.set(+x.id,{...x,id:+x.id,available:!legacy||oldIds.has(+x.id),sides:[[],[],[]],n:0})
 }
 heroes.forEach(addHero)
 for(const g of events){
  const teams=legacy?[0,1,2].map(i=>g.picks.filter(p=>p.side===i).map(p=>p.h)):[[g.lineup[0]],g.lineup.slice(1,5),g.lineup.slice(5)]
  const seen=new Set()
  teams.forEach((list,side)=>{
   for(const value of new Set(list)){
    const id=+value
    if(!entries.has(id))addHero({id,label:'英雄 '+id,keys:[String(id)],meta:''})
    entries.get(id).sides[side].push(g)
    if(side)seen.add(id)
   }
  })
  for(const id of seen)entries.get(id).n++
 }
 const ordered=[...entries.values()].sort((x,y)=>y.n-x.n||Number(y.available)-Number(x.available)||x.id-y.id)
 for(const x of ordered)x.w=x.sides.map(arr=>win(arr))
 const top=(side,sign)=>ordered.filter(x=>x.sides[side].length>=5).sort((a,b)=>sign*(a.w[side]/a.sides[side].length-b.w[side]/b.sides[side].length)||b.sides[side].length-a.sides[side].length)[0]
 const picks=legacy?[22,17,48].map(id=>['',entries.get(id)]):[['最常遇到',ordered[0]],['同队胜率最高',top(1,-1)],['对阵最难赢',top(2,1)]].filter(([,x])=>x)
 let current=ordered[0]
 const views=[]
 function choose(x){current=x;views.forEach(fn=>fn(x))}
 function mount(container,icon,update){
  const compact=!!update,key=compact?'diaryHero':'statHero'
  const note=legacy?'旧存档仅含寒冰、提莫、巨魔，均不限出装。重新生成可查全英雄。':`按全部出装统计 · ${full.length} 局完整阵容${full.length!==season.n?'，已排除阵容缺失的场次':''}`
  container.innerHTML=`<div class="bridgeBox">
    <div class="bridgeFind"><label for="${key}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="10" cy="10" r="6.75"/><path d="m15 15 6 6"/></svg></label>
    <input id="${key}" type="text" role="combobox" aria-label="搜索相遇英雄" placeholder="搜英雄名、别名或首字母" maxlength="36" aria-expanded="false" aria-controls="${key}List" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button type="button" class="bxClear" aria-label="清空英雄搜索">×</button>
    <div class="bridgeMenu" id="${key}List" role="listbox" aria-label="英雄搜索结果" hidden></div></div>
    <div class="bridgePicks">${picks.map(([title,x],i)=>`<button type="button" data-quick="${i}" title="${esc(x.label)}">${title||({22:"寒冰",48:"巨魔"})[x.id]||esc(x.label)}</button>`).join('')}</div>
    <div class="bridgeResult" aria-live="polite"></div>
    <div class="bridgeNote">${note}${!legacy&&picks.length>1?' · 胜率推荐至少 5 局':''}</div>
    <div class="bridgeLogs"></div></div>`
  const get=s=>container.querySelector(s),field=get('input'),menu=get('.bridgeMenu'),log=get('.bridgeLogs')
  let hits=[],pos=0
  function hide(){menu.hidden=true;field.setAttribute('aria-expanded','false');field.removeAttribute('aria-activedescendant')}
  function cursor(i){
   if(!hits.length)return
   pos=(i+hits.length)%hits.length
   const active=menu.children[pos]
   for(const row of menu.children)row.setAttribute('aria-selected',row===active)
   field.setAttribute('aria-activedescendant',active.id)
   if(active.offsetTop<menu.scrollTop)menu.scrollTop=active.offsetTop
   if(active.offsetTop+active.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=active.offsetTop+active.offsetHeight-menu.clientHeight
  }
  function search(){
   const q=clean(field.value)
   const grade=x=>!q?0:clean(x.label)===q?-1:x.keys.includes(q)?0:x.keys.some(k=>k.startsWith(q))?1:x.keys.some(k=>k.includes(q))?2:3
   hits=ordered.filter(x=>grade(x)<3).sort((a,b)=>grade(a)-grade(b))
   menu.innerHTML=hits.map((x,i)=>`<div role="option" data-hit="${i}" id="${key}Item${i}"><img alt="" src="${icon(x.id)}"><strong>${esc(x.label)}</strong><span>${esc(x.meta||'')}</span><small>${x.available?x.n+' 局':'旧版未记录'}</small></div>`).join('')||'<div class="bridgeEmpty">没找到这位英雄，试试名字或首字母。</div>'
   menu.hidden=false;menu.scrollTop=0;field.setAttribute('aria-expanded','true');field.removeAttribute('aria-activedescendant');cursor(0)
  }
  function pick(i){if(hits[i]){choose(hits[i]);field.blur()}}
  field.onfocus=()=>{field.select();search()}
  field.onclick=()=>{if(menu.hidden){field.select();search()}}
  field.oninput=search
  field.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229)return
   if(e.key==='Escape'){hide();field.value='';field.blur();return}
   if(e.key==='Enter'&&!menu.hidden){e.preventDefault();pick(pos)}
   if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(menu.hidden)search();else cursor(pos+(e.key==='ArrowDown'?1:-1))}
  }
  field.onblur=()=>{hide();field.value=''}
  menu.onmousedown=e=>e.preventDefault()
  menu.onclick=e=>{const hit=e.target.closest('[data-hit]');if(hit)pick(+hit.dataset.hit)}
  get('.bxClear').onclick=()=>{field.value='';field.focus();search()}
  get('.bridgePicks').onclick=e=>{const b=e.target.closest('[data-quick]');if(b)choose(picks[+b.dataset.quick][1])}
  function draw(x){
   field.value='';hide();log.replaceChildren()
   const self=x.sides[0],name=esc(x.label)
   const card=(side,heading)=>{
    const n=x.sides[side].length,w=x.w[side]
    return `<div class="bridgeCard"><strong>${heading} · ${n} 局</strong><b>${pct(w,n)}</b><span>${n?w+' 胜 '+(n-w)+' 负':'暂无对局'}</span><i><u style="width:${n?w/n*100:0}%"></u></i></div>`
   }
   get('.bridgeResult').innerHTML=`<div class="bridgeName"><img alt="" src="${icon(x.id)}"><strong>${name}</strong><span>${x.available?'遇到 '+x.n+' 局 · 我方胜率':'缺少双方记录'}</span></div>`+(x.available?
    `<div class="bridgeGrid">${card(1,'作为队友')}${card(2,'作为对手')}</div>
    <div class="bridgeSelf">自己玩了 ${self.length} 局${self.length?'　'+x.w[0]+' 胜 '+(self.length-x.w[0])+' 负 · '+pct(x.w[0],self.length):''}</div>`:
    `<div class="bridgeEmpty">旧版没有保存${name}的队友和对手记录，无法计算胜率。</div>`)
   for(const b of container.querySelectorAll('[data-quick]'))b.setAttribute('aria-pressed',picks[+b.dataset.quick][1]===x)
   if(update)update(x)
   else if(x.available){
    for(const side of [1,2,0]){
     const games=x.sides[side]
     if(!games.length)continue
     const d=document.createElement('details')
     d.innerHTML=`<summary>${sideText[side]}${name} · ${games.length} 局明细</summary><div class="scroll"></div>`
     d.ontoggle=()=>{if(d.open&&!d.lastElementChild.childElementCount)d.lastElementChild.innerHTML=games.map(g=>`<div class="bridgeGame"><span>${date(g)} ${time(g)}</span><span>${g.lineup?'我用 '+esc(hero(g.lineup[0])):''}</span><strong>${g.w?'我方胜':'我方负'}</strong></div>`).join('')}
     log.append(d)
    }
   }
  }
  views.push(draw);draw(current)
 }
 bridge={mount,current:()=>current}
}
