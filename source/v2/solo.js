// Find a repeated combination on a single hero. Never combine picks from different games.
function wish(){
 const book=new Map()
 for(const g of G){
  
  const ids=[...new Set(g.aug.map(String))].sort().slice(0,6)
  for(let mask=1;mask<2**ids.length;mask++){
   const set=ids.filter((_,i)=>mask&(1<<i));if(set.length<2||set.length>4)continue
   const key=g.h+':'+set.join(',')
   if(!book.has(key))book.set(key,{h:g.h,set,games:[]})
   book.get(key).games.push(g)
  }
 }
 const list=[...book.values()].filter(x=>x.games.length>1&&skins(x.h).length)
 return list.sort((a,b)=>b.set.length-a.set.length||b.games.length-a.games.length||add(b.games,'a')-add(a.games,'a'))[0]||[...book.values()].filter(x=>skins(x.h).length).sort((a,b)=>b.set.length-a.set.length)[0]
}
function chapters(){
 const pctAll=pct(w,n),pet=G.filter(g=>g.h===home.id),bestHit=topBy(pet,'dmg'),petTop=rank(pet,g=>g.aug).slice(0,4),h=home.id
 const duration=(sum('sec')/3600).toFixed(1),first=G[0]
 front(G,`写给你的 <b>${n}</b> 局海斗`,'海克斯大乱斗 · '+day(end).slice(0,4))
 $('#groupTools').textContent=D.player
 sheet('summary','初上雪桥',`${days.length} 天，<br>${w} 次<em>胜利。</em>`,`<p>翻开最近 <strong>${D.scanned}</strong> 局全模式记录，里面夹了 <strong>${n}</strong> 张海斗车票。第一张上写着「${label(first.h)}」，那天的你打出了 ${kda(first)}。</p>`+vals([[pctAll,'海斗胜率'],[duration,'小时'],[maxStreak,'最长连胜']])+`<p class="aside">${svg('heart')}雪桥上的脚印，一直留到了今天。</p>`,album(first.h)+mini(first,'存档里的第一局'),more('cover','查看统计范围'))
 sheet('signature','本命英雄',h==901?'小火龙，<br>你又长大啦！':`又是你呀，<br><em>${label(h)}！</em>`,`<p>${H.length} 位英雄走过这座桥，你和<strong>${label(h)}</strong>最熟。${h==901?'后来，整座桥都知道你在等妈妈来。':`第一次牵手是 ${day(pet[0])}，一起赢下了 ${home.w} 局。`}</p>`+vals([[home.n,'出场 / 局'],[pct(home.w,home.n),'胜率'],[ratio(pet),'综合 KDA']])+'<h4>这位老朋友最常带走的海克斯</h4>'+chips(petTop),album(h)+mini(bestHit,bestHit.dmg==null?'本命出场':'本命最高伤害局'),more('champ','最佳一局与全部英雄'))
 const combo=wish()
 if(combo){
  const {games,set,h}=combo,c=games.length
  sheet('dream','梦想成真',`${['','','两个','三个','四个'][set.length]}愿望，<br>一局就够了。`,`<p><strong>${label(h)}</strong>在同一局里拿齐这套海克斯，${c>1?`这样的好运来了 ${c} 次。`:'这回真的凑齐啦！'}${h==16?'队友的血条，交给你保管了。':''}</p>`+chips(set)+vals([[c,'拿齐 / 局'],[pct(win(games),c),'胜率'],[add(games,'a'),'累计助攻']]),album(h)+`<div class="slip pairs">${games.slice(-2).map(g=>`<div><span>${stamp(g)}</span><b>${kda(g)}</b></div>`).join('')}</div>`,more('dream','查看组合明细，或自己选'))
  $('#dream .more').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('diarywish',{detail:[String(h),...set]})))
 }else sheet('dream','梦想成真','许个愿吧！','<p>这份记录里还没找到可展示的组合。可以自己选英雄和海克斯，看看它们有没有在同一局里相遇。</p>',album(h),more('dream','开始检索'))
 const pentas=G.filter(g=>g.penta>0),fights=pentas.length?pentas:[peak('k')],bestFight=topBy(fights,'k')
 sheet('penta',pentas.length?'五杀高光':'击杀高光',pentas.length?`五杀！<br>这声你听了 <em>${sum('penta')}</em> 次。`:`这一局，<br>拿下 <em>${bestFight.k}</em> 杀。`,`<p>${pentas.length?`${new Set(pentas.map(g=>g.h)).size} 位英雄陪你在 ${pentas.length} 场里拿过五杀。`:''}${day(bestFight)} 的${label(bestFight.h)}，一口气收了 <strong>${bestFight.k}</strong> 个人头。</p><div class="reel">${fights.map((g,i)=>`<button data-fight="${i}" title="${label(g.h)} · ${day(g)}"><img src="${icon(g.h)}" alt="${label(g.h)}"><small>${day(g).slice(5)}</small></button>`).join('')}</div><div id="loot"></div>`,album(bestFight.h)+'<div id="fight"></div>',more('leaders','队内第一与五杀明细'))
 function fight(g){
  all('[data-fight]').forEach((b,i)=>b.setAttribute('aria-pressed',fights[i]===g))
  $('#loot').innerHTML=`<h4>${label(g.h)}的海克斯</h4>`+chips(g.aug)
  $('#fight').innerHTML=mini(g,label(g.h)+(g.penta?' · 五杀 × '+g.penta:''))
  paint($('#penta .album'),g.h)
 }
 all('[data-fight]').forEach((b,i)=>b.onclick=()=>fight(fights[i]));fight(bestFight)
 if(A.length){
  const board=A.filter(a=>a.n>=initialMin).sort((x,y)=>y.rate-x.rate||y.n-x.n||+x.id-+y.id)
  const first=board[0]
  sheet('lucky','海克斯口袋',`你的常客，<br><em>${hex(fav.id)}。</em>`,`<p>这一路，你把 <strong>${A.length}</strong> 种海克斯装进了口袋。最常选的这一枚陪你赢了 ${fav.w} 场。</p>`+vals([[fav.n,'拿到 / 局'],[pct(fav.w,fav.n),'胜率'],[initialMin,'本页榜单门槛']])+'<h4>出场最多的四枚</h4>'+chips(A.slice(0,4)),paper('幸运强化 · 胜率榜',board.slice(0,4).map(a=>row(hex(a.id),a.n+' 局',pct(a.w,a.n),gem(a.id))).join(''),`每种至少 ${initialMin} 局。${first.n<10?'样本较少，看看就好。':'去完整统计可以切换门槛和查看低胜率榜。'}`),more('tiers','切换 30 / 50 局与双榜'))
 }
 const data=scores.length?scores:history,points=data.map(r=>r.score),hi=Math.max(...points),lo=Math.min(...points)
 const path=points.map((v,i)=>`${5+490*i/Math.max(1,points.length-1)},${165-(v-lo)*140/Math.max(1,hi-lo)}`).join(' ')
 const unit=scores.length?'':'%',high=topBy(data,'score')
 sheet('form','状态曲线',`翻过低谷，<br>也记住<em>山顶。</em>`,`<p>${day(high.g)}，你用 <strong>${label(high.g.h)}</strong> 打完那一局，${scores.length?'估算战力':'近十局胜率'}到了这段记录的最高点。</p>`+vals([[hi+unit,'峰值'],[points.at(-1)+unit,'最近'],[data.length,'有效记录']])+'<p>'+ (scores.length?'依据 Sona 算法估算个人表现，游戏官方隐藏分不可见。':'完整面板不足，展示滚动胜率，开头不足十局按实际局数统计。')+'</p>',paper(scores.length?'海斗战力走势':'近十局胜率',`<svg viewBox="0 0 500 192" class="curve"><polygon points="5,190 ${path} 495,190" fill="#a4ddee66"/><polyline points="${path}" stroke="#2a83a0" stroke-width="2.6" stroke-linejoin="round" fill="none"/></svg>`,day(data[0].g)+'　→　'+day(data.at(-1).g))+mini(high.g,label(high.g.h)+' · 峰值局'),more('trend','拖动曲线逐局查看'))
 const types=jobs.map(([key,x])=>{const games=G.filter(g=>N.roles[g.h]?.[0]===key);return {x,n:games.length,y:games.length+' 局',p:games.length/n,games}}).sort((a,b)=>b.n-a.n)
 if(types[0].n){
  const r=types[0]
  sheet('style','英雄职业',`队里缺<em>${r.x}</em>？<br>我来。`,`<p>按官方主职业算，每一百局里，约有 <strong>${Math.round(100*r.p)}</strong> 局你把自己交给了${r.x}。换个位置，桥上又是另一番风景。</p>`+vals([[r.n,'出场'],[win(r.games),'胜场'],[pct(win(r.games),r.n),'胜率']]),paper('六种上桥方式',bars(types),'主职业 · 每局只计一次'),more('role','展开职业与英雄明细'))
 }
 const s=D.season
 if(s?.n){
  const firstId=bridge.current().id
  sheet('guests','桥上相遇','站在桥的<em>哪一边？</em>',
   '<p>'+esc(s.from)+' 至 '+esc(s.to)+' · '+s.n+' 局有效海斗</p><div id="bridgeDiary"></div>',
   album(firstId)+'<div id="bridgeStory"></div>',more('season','看对局明细、AP 出装与强化'))
  bridge.mount(document.getElementById('bridgeStats'),icon)
  bridge.mount($('#bridgeDiary'),icon,x=>{
   paint($('#guests .album'),x.id)
   const a=x.sides[1].length,b=x.sides[2].length
   const gap=a&&b?100*(x.w[1]/a-x.w[2]/b):0
   const tip=!x.available?'重新生成后可查看这位英雄的相遇数据。':!a||!b?'两边都有对局后，就能比较我方胜率。':Math.min(a,b)<5?'有一边不足 5 局，暂不比较胜率差。':Math.abs(gap)<.05?'两种情况下，你的胜率几乎相同。':'当'+esc(x.label)+(gap>0?'是队友':'是对手')+'时，你的胜率高 '+Math.abs(gap).toFixed(1)+' 个百分点。'
   $('#bridgeStory').innerHTML='<div class="slip"><div>'+tip+'</div><div><span>同队不含自己 · 双方都有时各计一次，相遇局数去重</span></div></div>'
  })
 }
 const hourRow=hot||T[0],timeList=T.slice(0,5)
 sheet('timing','上桥时间',`<em>${pad(hourRow.id)} 点，</em><br>约一局吗？`,`<p>${hot?'在开局至少五次的时段里，这一小时胜率最高。':'还没有打满五局的时段，先看看最常开局的时间。'}凌晨零点到六点，你还在桥上开了 ${night} 局。</p>`+vals([[hourRow.n,'这个时段'],[hourRow.w,'胜场'],[pct(hourRow.w,hourRow.n),'胜率']]),paper('最常开局的时刻',bars(timeList.map(x=>({x:pad(x.id)+':00',y:x.n+' 局',p:x.n/T[0].n}))),'北京时间 · 按开局时间统计'),more('hours','展开 24 小时热力图'))
 if(M.length)sheet('mates','同队的缘分','这座桥，<br>有人陪你走。',`<p>在至少两次同队的名字里，你和 <strong>${esc(friend.id)}</strong> 一起赢下的局数最多。桥上碰见的熟面孔，也可能是随机匹配的队友。</p>`+vals([[friend.n,'同队 / 局'],[friend.w,'一起赢'],[pct(friend.w,friend.n),'胜率']]),paper('一起赢过的日子',M.slice(0,5).map(r=>row(esc(r.id),r.n+' 局',r.w+' 胜')).join(''),'按共同胜场排序'),more('friends','查看同队榜'))
 const record=peak('dmg')||peak('k')
 sheet('high','个人纪录',record.dmg!=null?`<em>${num(record.dmg)}</em><br>伤害，收工！`:'再来一局！',`<p>${day(record)}，${label(record.h)}交出了这张成绩单。那一局，你带的海克斯也夹在了这里。</p>`+chips(record.aug)+`<h4>队内第一 · ${teamResult.eligible} 局完整面板，含并列</h4>`+'<div class="badgeGrid">'+teamResult.stats.map(s=>`<span class="badge">${s.label}　${teamResult.eligible?s.rows.length:'—'} 局</span>`).join('')+'</div>',album(record.h)+mini(record,label(record.h)),more('records','翻看全部高光与海克斯'))
 sheet('calendar','海斗日历',`一天 <em>${days[0].n}</em> 局，<br>饼干都吃光啦。`,`<p>最热闹的一天是 <strong>${days[0].id}</strong>。这天赢了 ${days[0].w} 局。最后一张车票停在 ${day(end)}，上面是${label(end.h)}的名字。</p>`+vals([[days.length,'活跃天数'],[months.length,'有记录的月份'],[(n/days.length).toFixed(1),'活跃日均局数']])+more('days','查看每月战绩'),album(end.h)+mini(end,'最近一局 · '+label(end.h)),more('matches','按英雄检索逐局战绩'))
 title=persona;lastLine=days.length+' 个日子，'+w+' 场胜利。下一局，记得带饼干！'
 finalStats=[[n,'海斗 / 局'],[pctAll,'总胜率'],[ratio(G),'综合 KDA'],[H.length,'用过的英雄'],[totalFor('penta'),'五杀次数'],[maxStreak,'最长连胜']]
 leftMedal='本命英雄  '+label(h)+' / '+home.n+' 局';rightMedal=fav?'最常拿到  '+hex(fav.id)+' / '+fav.n+' 局':''
 finish(h,`你在 <strong>${days.length}</strong> 个日子里走上这座桥，留下了约 <strong>${duration}</strong> 小时的故事，和 <strong>${w}</strong> 场胜利。`,[[icon(h),'本命英雄',label(h)+' · '+home.n+' 局'],fav?[gem(fav.id),'最常拿到',hex(fav.id)+' · '+fav.n+' 局']:[fluff,'陪你上桥','魄罗']])
}
