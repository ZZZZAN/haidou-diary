function favoritesOf(list,key){
 const freq=new Map()
 for(const p of list)for(const value of [].concat(p[key]||[]))freq.set(value,(freq.get(value)||0)+1)
 return [...freq].map(([id,n])=>({id,n})).sort((a,b)=>b.n-a.n)
}
$('.stage').classList.add('group')
$('h1').innerHTML='开黑<span>日记</span>'
$('.bubble').innerHTML='人齐啦，开一把！'+svg('heart')
$('.coverArt').insertAdjacentHTML('beforeend',`<img class="buddy" src="${fluff}" alt="">`)
function chapters(){
 const list=rows.slice().reverse(),count=list.length,w=wins(list),size=selected.length
 const ps=selected.map(profile),party=list.flatMap(g=>selected.map(i=>({...seat(g,i),t:g.t,w:g.w})))
 const nickname=p=>name(p.i),rate=pct(w,count),hours=(add(list,'sec')/3600).toFixed(1)
 const face=p=>icon(favoritesOf(p.ps,'h')[0].id),allHeroes=favoritesOf(party,'h')
 const bestDmg=topBy(ps,'dmg'),guard=topBy(ps,'taken'),mvp=topBy(ps,'kda'),peak=topBy(party,'dmg')
 const artHero=[peak.h,...allHeroes.map(r=>r.id)].find(id=>skins(id).length)||peak.h
 const first=list[0],last=list.at(-1),days=new Set(list.map(day)).size
 let run=0,streak=0;for(const g of list){run=g.w?run+1:0;streak=Math.max(streak,run)}
 front(list,`${size} 人同行，共 <b>${count}</b> 局`,'魄罗日记 · 多人开黑')
 $('#groupTools').innerHTML=`<div class="quick">${D.fixed?'': [2,3,4,5].map(i=>`<button data-pick="${i}" aria-pressed="${best(i)?.ids.join()===selected.join()}" ${best(i)?'':'disabled'}>${i} 人</button>`).join('')+more('picker','选队友')}</div><small>${D.fixed?'队伍分享版 · 仅含所选成员的同队对局':`共 ${G.length} 局可选 · 人数按钮切换最常同队组合`}</small>`
 all('[data-pick]').forEach(b=>b.onclick=()=>document.querySelector('[data-size="'+b.dataset.pick+'"]').click())
 sheet('roster','集合点名',`刚好，<br><em>${size}</em> 个位置。`,`<p>${day(first)}，手记里第一次出现了你们这组人。${D.fixed?'这份分享只保留了这组人的共同记录。':`从 ${D.scanned} 局全模式里找到 ${G.length} 局有效海斗，其中 ${count} 局你们全在一边。`}</p>`+vals([[w,'共同胜场'],[rate,'同队胜率'],[streak,'最长连胜']])+'<p>只看所有选中成员在同一队的对局，无法判断当时是否一起排队。</p>',paper('这次谁上车？',ps.map(p=>row(nickname(p),p.i===0?'本人':'同队',label(favoritesOf(p.ps,'h')[0].id),face(p))).join(''),'右侧为这组对局里各自最常用的英雄'),D.fixed?'':more('picker','更换队友与组合'))
 const by=(k,f)=>[...ps].sort((a,b)=>b[k]-a[k]).map(p=>row(nickname(p),'',f(p[k]),face(p))).join('')
 sheet('output','火力担当','这次，<br>火力全开。',`<p>选中成员里，<strong>${nickname(bestDmg)}</strong> 的场均对英雄伤害最高。给这份火力留一张合影。</p>`+vals([[num(bestDmg.dmg),'场均伤害'],[bestDmg.leads.dmg,'队内第一 / 局'],[bestDmg.kda.toFixed(2),'综合 KDA']]),paper('场均对英雄伤害',by('dmg',num),'头像取自共同对局里各自常用的英雄'),more('compare','查看各项队内第一'))
 sheet('guard','前排后盾',`有人向前，<br>有人<em>兜底。</em>`,`<p><strong>${nickname(guard)}</strong> 场均承伤 ${num(guard.taken)}，在你们几位中最多。${nickname(mvp)} 的综合 KDA 达到 ${mvp.kda.toFixed(2)}。</p>`+vals([[guard.leads.taken,'承伤第一 / 局'],[guard.leads.k,'击杀第一 / 局'],[guard.leads.d,'死亡第一 / 局']]),paper('场均承受伤害',by('taken',num),'队内第一按当局己方全队比较，并列也计入'),more('compare','查看承伤与 KDA'))
 sheet('burst','伤害纪录',`<em>${num(peak.dmg)}</em><br>这局真尽兴。`,`<p>${day(peak)}，<strong>${nickname(peak)}</strong> 的${label(peak.h)}打出了所选成员中的单局最高伤害。那天的强化还记得吗？</p>`+chips(peak.aug),album(peak.h)+mini(peak,label(peak.h)),more('history','查看每个人当局的战绩'))
 for(const p of ps){
  const r=favoritesOf(p.ps,'h')[0],hit=topBy(p.ps,'dmg'),j=p.ps.indexOf(hit)
  sheet('seat'+p.i,p.i?'队友手记 '+ps.indexOf(p):'我的手记',`<span class="player">${nickname(p)}</span>`,`<p>这 ${count} 局里，<strong>${label(r.id)}</strong> 出场 ${r.n} 次。场均击杀、死亡、助攻是 ${p.avg}。</p>`+vals([[p.kda.toFixed(2),'综合 KDA'],[p.penta??'—','已记录五杀'],[p.leads.dmg,'伤害第一 / 局']])+'<h4>最常选的海克斯</h4>'+chips(favoritesOf(p.ps,'aug').slice(0,4)),album(hit.h)+mini({...hit,t:rows[j].t,w:rows[j].w},label(hit.h)+' · 个人伤害峰值'),more('cards','横向对比成员手记'))
 }
 if(!D.fixed){
  const pairs=ps.slice(1).map(p=>({p,a:matches([0,p.i]),b:G.filter(g=>g.vs.includes(p.i))}))
  sheet('meet','桥的另一头','队友，也会<br>变成<em>对手？</em>',`<p>回到全部 ${G.length} 局有效海斗，单独翻一翻你和每个人的记录。${pairs.some(p=>p.b.length)?'有时候，熟悉的名字真的在对面。':'这段记录里，还没看到他们站到对面。'}</p>`+pairs.map(({p,a,b})=>row(nickname(p),'同队 '+a.length+' 局','交手 '+b.length+' 局',face(p))).join(''),paper('两两同队胜率',pairs.map(({p,a})=>row(nickname(p),wins(a)+' 胜',pct(wins(a),a.length),face(p))).join(''),'从本人视角统计，无需其余成员在场'),more('versus','查看交手胜率'))
 }
 const combined=list.map(g=>({...g,total:add(selected.map(i=>seat(g,i)),'k')}))
 const fight=topBy(combined,'total')
 sheet('fight','默契一局',`合计 <em>${fight.total}</em> 杀，<br>记一笔！`,`<p>${day(fight)} ${clock(fight)}，你们 ${size} 个人合计拿下的击杀数，在这组记录里最多。</p>`+vals([[Math.floor(fight.sec/60),'对局 / 分钟'],[fight.total,'合计击杀'],[fight.w?'胜利':'落败','结果']]),paper('这一局的合影',selected.map(i=>{const p=seat(fight,i);return row(name(i),label(p.h),kda(p),icon(p.h))}).join(''),'击杀 / 死亡 / 助攻'),more('history','回看共同对局'))
 title=size+' 人同行';leftMedal='一起上桥  '+days+' 天';rightMedal='一起战斗  '+hours+' 小时'
 lastLine='一起赢了 '+w+' 场。下一次，还是这几个人。'
 finalStats=[[count,'共同对局'],[w,'胜场'],[rate,'胜率'],[days,'一起玩的天数'],[streak,'最长连胜'],[allHeroes.length,'用过的英雄']]
 finish(artHero,`从 ${day(first)} 到 ${day(last)}，你们一起打了 <strong>${hours}</strong> 小时。下一次，还是这几个人。`,[[icon(artHero),'原画主角',label(artHero)],[fluff,'一起走过',days+' 天']])
}
