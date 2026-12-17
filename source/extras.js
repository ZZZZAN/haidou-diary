// AP classification adapted from HongChenGG/hexprism, MIT, see HexPrism-LICENSE.txt.
const apItems=new Set([2503,6653,3118,4005,3089,4645,4628,3135,3157,3165,6655,6657,4633,3115,3100,3116,3040,3003,2522,3020,3802,1058])
const adItems=new Set([3031,6676,3153,3078,6672,3124,6692,3142,6696,3074,3748,6631,3036,3033,3072,6673,3508,3006,6610,3071])
function gearType(items){
 const ids=items.map(x=>x>=220000&&x<230000?x-220000:x)
 const ap=ids.filter(x=>apItems.has(x)).length
 const ad=ids.filter(x=>adItems.has(x)).length
 return {ap,ad,yes:ap>=2||(ap===1&&ad===0)}
}
function pills(g){
 return '<div class="pills">'+(g.aug.length?g.aug.map(id=>`<span class="${rarity(id)==='棱彩'?'prism':rarity(id)==='黄金'?'gilt':'plain'}">${aug(id)}</span>`).join(''):'<small>无强化记录</small>')+'</div>'
}
function bestSignature(){
 const all=G.filter(g=>g.h===home.id), top=rank(all,g=>g.aug).slice(0,4)
 const singles=new Map(scores.map(r=>[r.g,r.single]))
 const ratio=g=>(g.k+g.a)/Math.max(1,g.d)
 const game=all.slice().sort((a,b)=>(singles.get(b)||0)-(singles.get(a)||0)||ratio(b)-ratio(a)||b.k-a.k||b.t-a.t)[0]
 const metric=singles.has(game)?'单局战力 '+singles.get(game):'KDA '+ratio(game).toFixed(2)
 return {game,top,metric}
}
function signature(){
 const {game,top,metric}=bestSignature()
 return `<div class="spotlight">
 <div class="pair"><strong>${hero(game.h)} · 最佳一局</strong><em>${metric}</em></div>
 <p>${date(game)} ${time(game)} · ${game.w?'胜利':'失利'} · ${Math.floor(game.sec/60)} 分 ${game.sec%60} 秒</p>
 <div class="pair"><b class="combat">${kda(game)}</b><small>对英雄伤害　${game.dmg==null?'—':fmt(game.dmg)}</small></div>
 ${pills(game)}</div><p>优先取 Sona 单局战力最高的一局，同分按 KDA 排序。没有可评分场次时直接按 KDA 选取。</p>
 <h3>本命英雄最常拿的海克斯</h3><div class="favgrid">${top.map(r=>`<div><b>${aug(r.id)}</b><span>${r.n} 局 · ${r.w} 胜 · ${pct(r.w,r.n)}</span></div>`).join('')||'<p>没有强化记录</p>'}</div>
 <h3>英雄出场榜</h3>`
}
function highlightCard(label,key,g){
 return `<article class="record"><div class="pair"><b>${label}</b><em>${fmt(g[key])}</em></div>
 <div class="pair lineinfo"><span>${hero(g.h)} · ${g.w?'胜':'负'} · ${kda(g)}</span><small>${date(g)} ${time(g)}</small></div>${pills(g)}</article>`
}
function augBoards(min){
 const rows=A.filter(r=>r.n>=min)
 const order=sign=>rows.slice().sort((a,b)=>sign*(a.rate-b.rate)||b.n-a.n||Number(a.id)-Number(b.id))
 const top=order(-1), first=top[0], scope=min===1?'不限场次':'至少 '+min+' 局'
 $('augBest').textContent=first?`按当前门槛（${scope}），${aug(first.id)} 胜率最高，${first.w} 胜 / ${first.n} 局。`:''
 const info=`<p id="pool">${scope} · <strong>${rows.length} / ${A.length}</strong> 种海克斯符合条件。` 
 if(!first)return info+'可以调低门槛，查看更多记录。</p>'
 function col(sign){
  const candidates=sign<0?top:order(1)
  return `<div class="board ${sign<0?'high':'low'}"><h3>胜率${sign<0?'最高':'最低'} · 前 ${Math.min(4,rows.length)}</h3>${candidates.slice(0,4).map((r,i)=>`<button class="row" data-tier-pick="${esc(r.id)}"><span class="num">${pad(i+1)}</span><span class="key"><b>${esc(aug(r.id))}</b><small>${r.w} 胜 ${r.n-r.w} 负 · ${r.n} 局</small></span><strong>${pct(r.w,r.n)}</strong></button>`).join('')}</div>`
 }
 const caution=rows.length<8?'符合条件的种类少于 8 种，两榜有重叠。':min===1?'包含只拿过一次的强化。':'胜率相同时，场次较多的排在前面。'
 return info+caution+'</p><div class="twocol">'+col(-1)+col(1)+'</div>'
}

const jobs=[['assassin','刺客'],['fighter','战士'],['tank','坦克'],['mage','法师'],['marksman','射手'],['support','辅助']]
function categories(multi){
 const rows=jobs.map(([key,label])=>{
  const matches=G.filter(g=>multi?(N.roles[g.h]||[]).includes(key):N.roles[g.h]?.[0]===key)
  return {label,n:matches.length,w:win(matches),champs:rank(matches,g=>[g.h])}
 })
 const first=rows.slice().sort((a,b)=>b.n-a.n)[0]
 const total=rows.reduce((s,x)=>s+x.n,0)
 return `<p>${multi?'同一位英雄会计入所有官方标签，累计场次可能超过实际场次。':'按官方列表的第一个职业归类，每场只算一次。'}${!multi&&total<n?'另有 '+(n-total)+' 场缺少职业标签。':''}</p>
 <div class="ribbon">${rows.map((r,i)=>`<i style="width:${100*r.n/Math.max(1,total)}%;background:var(--job${i})"></i>`).join('')}</div>
 <p>你最常玩的是 <strong>${first.label}</strong>，共 ${first.n} 场，占所选海斗的 ${pct(first.n,n)}。点开职业可看英雄明细。</p>
 ${rows.map((r,i)=>`<details class="role"><summary><i style="background:var(--job${i})"></i><b>${r.label}</b><span>${r.n} 局 · ${r.w} 胜</span><strong>${pct(r.w,r.n)}</strong></summary><div class="scroll">${list(r.champs,hero)||'<p>本次统计没有该类英雄。</p>'}</div></details>`).join('')}`
}
const sideText=['自己玩','队友选','对面选']
function encounterRows(s,id,side,apOnly){
 const rows=[]
 for(const match of s.events){
  const pick=match.picks.find(p=>p.h===id && p.side===side && (!apOnly || gearType(p.items).yes))
  if(pick)rows.push({...match,pick})
 }
 return rows.sort((a,b)=>b.t-a.t)
}
function encounterCard(s,id,label,apOnly,skill){
 const rows=[2,1,0].map(side=>({side,games:encounterRows(s,id,side,apOnly)}))
 const self=rows[2].games, allMine=encounterRows(s,id,0,false)
 const seen=new Set(rows.slice(0,2).flatMap(r=>r.games.map(g=>g.t))).size
 const hit=arr=>arr.filter(m=>m.pick.hit).length
 const totalOthers=rows[0].games.length+rows[1].games.length
 const body=rows.map(({side,games})=>{
  const wins=win(games),cnt=games.length
  return `<tr data-side="${side}"><th scope="row">${sideText[side]}</th><td>${cnt}</td><td>${cnt?wins+' 胜 '+(cnt-wins)+' 负':'—'}</td><td><b>${pct(wins,cnt)}</b></td></tr>`
 }).join('')
 const log=rows.flatMap(r=>r.games).sort((a,b)=>b.t-a.t).map(g=>{
  const p=g.pick
  return `<div class="review"><b>${date(g)} ${time(g)} · ${sideText[p.side]} · ${g.w?'我方胜':'我方负'}</b>${p.hit&&skill?' <em>· '+skill+'</em>':''}<br><small>${p.items.filter(id=>![2052,220013].includes(id)).map(id=>esc(N.gear[id]||'装备 '+id)).join(' · ')||'无装备记录'}</small></div>`
 }).join('')
 return `<article class="enc" data-hero="${id}"><div class="pair"><h3>${label}</h3><small>遇到 ${seen} 场 · 自己玩 ${self.length} 场</small></div>
 <table><thead><tr><th>出场方</th><th>场次</th><th>我方胜负</th><th>我方胜率</th></tr></thead><tbody>${body}</tbody></table>
 ${skill?`<p class="skill"><strong>${id===22?'寒冰':'巨魔'} × ${skill}</strong><br>你玩${id===22?'寒冰':'巨魔'}共 ${allMine.length} 场，拿到「${skill}」<em>${hit(allMine)} 场</em>，其中 AP 出装拿到 ${hit(self)} 场。<br>在遇到的 ${label} 中，对面拿到 ${hit(rows[0].games)} 场，队友拿到 ${hit(rows[1].games)} 场。</p>`:''}
 ${log?`<details><summary>展开场次与出装${totalOthers>seen?'（双方同时出现的场次各列一次）':''}</summary><div class="scroll">${log}</div></details>`:''}</article>`
}
function encounters(){
 const s=D.season
 if(!s||!s.n)return '<p>没有可核对的当年十人战绩，无法统计相遇场次。</p>'
 const countMissing=s.events.flatMap(e=>e.picks).filter(p=>p.h!==17&&!p.items.length).length
 return `<p>${s.from} — ${s.to} · ${s.n} 局有效海斗，按北京时间统计。</p>
 ${!s.prior?`<p class="preview">${esc(s.reason)}。仅统计可读取的日期范围，无法确认是否覆盖年初。</p>`:''}
 <p>胜负和胜率均从你的视角计算。「遇到」包括队友和对面，不含自己。零场显示为 —。</p>
 <div id="bridgeStats"></div><h3>特别观察 · 出装与强化</h3>
 ${encounterCard(s,22,'AP 寒冰',true,'大法师')}
 ${encounterCard(s,17,'提莫',false,'')}
 ${encounterCard(s,48,'AP 巨魔',true,'地形专家')}
 <details><summary>AP 出装和相遇场次怎么算？</summary>
 <p>参考 HexPrism 的结算装备规则。识别到至少两件 AP 清单装备，或一件 AP 且没有 AD 清单装备，就计为 AP 玩法。依据终局装备推测，混装或中途换装可能误判。提莫不限出装。「大法师」和「地形专家」按对应英雄的实际强化记录统计，不作为 AP 判定条件。</p>
 <p>每场同一方至多计一次。如果双方都有该英雄，会分别计入两方，总相遇场次按对局去重。本人所玩场次单列。${s.missing||0} 场面板缺失，${s.undated||0} 条全模式记录缺少日期，均未纳入。${countMissing} 条寒冰或巨魔记录无可识别的装备栏。</p>
 <p>AP 清单 · ${[...apItems].map(k=>esc(N.gear[k]||k)).join('、')}</p>
 <p>AD 清单 · ${[...adItems].map(k=>esc(N.gear[k]||k)).join('、')}</p></details>`
}

