function shouldSkipSonaStrengthGame(game,id) {
 const ps=game.json.participants, me=ps.find(p=>p.puuid===id)
 return !me || me.early || ps.some(p=>p.teamId===me.teamId && p.afk)
}
function scoreGames(games) {
 const history=[]
 let weighted=0, total=0, decay=2**(-1/12)
 for (const g of games) {
   if(!g.board || g.board.length!==10) continue
   const participants=g.board.map(([teamId,kills,deaths,assists,totalDamageDealtToChampions,totalDamageTaken,damageSelfMitigated,totalHealsOnTeammates,totalDamageShieldedOnTeammates,timeCCingOthers,damageDealtToTurrets,timePlayed,early,afk],i)=>({
     puuid:String(i),championId:i?0:g.h,teamId,kills,deaths,assists,totalDamageDealtToChampions,totalDamageTaken,damageSelfMitigated,totalHealsOnTeammates,totalDamageShieldedOnTeammates,timeCCingOthers,damageDealtToTurrets,timePlayed,early,afk,win:teamId===g.board[0][0]?g.w:!g.w
   }))
   const match=calculateHexMayhemGameScore({json:{gameMode:'KIWI',gameDuration:g.sec,gameId:g.t,participants}},'0')
   if(!match)continue
   weighted=weighted*decay+match.performance
   total=total*decay+1
   const n=history.length+1
   history.push({g,score:Math.round(performanceToScore(weighted/total*n/(n+5))),single:match.score})
 }
 return history
}
const $=id=>document.getElementById(id)
const D=JSON.parse($('data').textContent), N=JSON.parse($('names').textContent)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const hero=id=>N.heroes[id]||'英雄 '+id
const aug=id=>N.augments[id]?.[0]||'强化 '+id
const rarity=id=>({prismatic:'棱彩',gold:'黄金',silver:'白银'}[N.augments[id]?.[1]]||'')
const fmt=x=>Number(x).toLocaleString('zh-CN')
const pct=(w,n)=>n?(100*w/n).toFixed(1)+'%':'—'
const pad=x=>String(x).padStart(2,'0')
const stamp=g=>new Date(g.t+28800000).toISOString()
const date=g=>stamp(g).slice(0,10).replaceAll('-','.')
const time=g=>stamp(g).slice(11,16)
const hour=g=>Number(time(g).slice(0,2))
const win=arr=>arr.reduce((v,g)=>v+Number(g.w),0)
function rank(arr,keys) {
 const map=new Map()
 for(const g of arr)for(const id of new Set(keys(g))){
   if(!map.has(id))map.set(id,{id,n:0,w:0,k:0,d:0,a:0})
   const r=map.get(id)
   r.n++;r.w+=Number(g.w);r.k+=g.k;r.d+=g.d;r.a+=g.a;r.rate=r.w/r.n
 }
 return [...map.values()].sort((a,b)=>b.n-a.n||b.w-a.w)
}
const best=arr=>arr.filter(x=>x.n>=5).sort((a,b)=>b.rate-a.rate||b.n-a.n)[0]
const stats=rows=>'<div class="stats">'+rows.map(([name,v])=>`<div><b>${v}</b><small>${name}</small></div>`).join('')+'</div>'
const bar=v=>`<div class="bar"><i style="width:${100*v}%"></i></div>`
const section=(id,no,label,title,content)=>`<section id="${id}"><div class="over">${no} &nbsp; / &nbsp; ${label}</div><h2>${title}</h2>${content}</section>`
const kda=g=>`${g.k} / ${g.d} / ${g.a}`
function list(rows,label,mates=false){
 const max=Math.max(1,...rows.map(r=>mates?r.w:r.n))
 const li=rows.map((r,i)=>`<div class="row"><span class="num">${pad(i+1)}</span><div class="key"><b>${label(r.id)}</b><small>${r.n} 局 · ${r.w} 胜 ${r.n-r.w} 负</small></div>${bar((mates?r.w:r.n)/max)}<strong>${pct(r.w,r.n)}</strong></div>`)
 return li.slice(0,5).join('')+(li.length>5?`<details><summary>展开其余 ${li.length-5} 项</summary><div class="scroll">${li.slice(5).join('')}</div></details>`:'')
}
const crystal=`<svg class="art" aria-hidden="true" viewBox="0 0 360 360"><defs>
<linearGradient id="gem" x2="1" y2="1"><stop stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient>
<radialGradient id="shine"><stop stop-color="var(--a)" stop-opacity=".25"/><stop offset="1" stop-color="var(--a)" stop-opacity="0"/></radialGradient></defs>
<circle cx="180" cy="180" r="179" fill="url(#shine)"/><g fill="none" stroke="currentColor" opacity=".5"><circle cx="180" cy="180" r="133" stroke-dasharray="1 6"/><circle cx="180" cy="180" r="110"/><path d="M180 18 320 99 320 261 180 342 40 261 40 99Z" opacity=".45"/><ellipse cx="180" cy="180" rx="168" ry="63" transform="rotate(-31 180 180)"/></g>
<g fill="url(#gem)"><path d="M180 39 268 147 180 308 92 147Z"/><path d="M68 58 73 73 88 78 73 83 68 98 63 83 48 78 63 73ZM281 231 286 248 303 253 286 258 281 275 276 258 259 253 276 248ZM288 74l8 8-8 8-8-8Z"/></g>
<path fill="var(--bg)" opacity=".52" d="M180 39 180 170 92 147ZM180 308 180 170 268 147Z"/><path fill="var(--paper)" opacity=".44" d="M180 39 138 154 180 308 222 154Z"/><path fill="var(--fg)" opacity=".6" d="M180 39 138 154 180 170ZM180 308 222 154 180 170Z"/><path d="M180 107 212 163 180 216 148 163Z" fill="var(--bg)"/><path d="M180 123 202 163 180 201 158 163Z" fill="url(#gem)"/></svg>`
const G=D.games.slice().sort((a,b)=>a.t-b.t),n=G.length,w=win(G),end=G[n-1],scores=scoreGames(G)
const H=rank(G,g=>[g.h]),A=rank(G,g=>g.aug),T=rank(G,g=>[hour(g)]),M=rank(G,g=>g.mates).filter(m=>m.n>=2).sort((a,b)=>b.w-a.w||b.n-a.n)
const home=H[0],fav=A[0],hot=best(T),friend=M[0],goldHero=best(H)
const teamResult=teamSummary(G)
const thresholdOptions=[1,5,10,20,30,50]
const initialMin=[30,20,10,5].find(m=>A.filter(r=>r.n>=m).length>=8)??(A.some(r=>r.n>=5)?5:1)
const sum=k=>G.reduce((s,g)=>s+(g[k]||0),0), peak=k=>G.filter(g=>g[k]!=null).sort((a,b)=>b[k]-a[k])[0]
const latest=G.slice(-10),totalFor=k=>G.some(g=>g[k]!=null)?sum(k):'—'
let streak=0,maxStreak=0
for(const g of G){streak=g.w?streak+1:0;maxStreak=Math.max(maxStreak,streak)}
const night=G.filter(g=>hour(g)<6).length
const persona=n<5?'初探嚎哭深渊':sum('penta')>=3?'五杀收藏家':night>=n*.35?'凌晨守桥人':home.n>=n*.2?'本命绝活哥':sum('a')>sum('k')*2?'团战指挥官':maxStreak>=7?'连胜发动机':'百变选手'
const history=G.map((g,i)=>{const arr=G.slice(Math.max(0,i-9),i+1);return {g,score:Math.round(100*win(arr)/arr.length),count:arr.length}})
const highlights=[['单局击杀','k'],['单局助攻','a'],['对英雄伤害','dmg'],['单局承伤','taken'],['单局金币','gold']].map(([label,k])=>{
 const g=peak(k)
 return g?highlightCard(label,k,g):''
}).join('')
const days=rank(G,g=>[date(g)]),months=rank(G,g=>[date(g).slice(0,7)]).sort((a,b)=>a.id.localeCompare(b.id))
const hourButtons=Array.from({length:24},(_,i)=>{
 const r=T.find(x=>x.id===i)
 return `<button data-hour="${i}" ${r?'style="background:color-mix(in srgb,var(--a) '+(5+Math.round(r.rate*28))+'%,var(--paper))"':'disabled'}>${pad(i)} 时<b>${r?Math.round(r.rate*100)+'%':'—'}</b></button>`
}).join('')
$('out').innerHTML=(D.demo?'<div id="demo">示例报告 · 全部为模拟数据</div>':'')+`
<section class="cover" id="cover">${crystal}<div class="intro">
<div class="over">ARAM &nbsp; / &nbsp; MAYHEM</div><div class="name">${esc(D.player)}</div>
<h1>我的海斗<br><em>专属报告</em></h1>
<div class="badge">✧ &nbsp; ${persona}</div>
<p>${date(G[0])} — ${date(end)}</p>
<p>最近 <strong>${D.scanned}</strong> 局全模式对局中，<br>有 <strong>${n}</strong> 局海斗计入本次报告。</p></div>
${stats([['海斗胜率',pct(w,n)],['胜场 / 负场',w+' / '+(n-w)],['总时长 · 小时',(sum('sec')/3600).toFixed(1)],['最长连胜',maxStreak],['总 KDA',((sum('k')+sum('a'))/Math.max(1,sum('d'))).toFixed(2)],['用过的英雄',H.length]])}
<div class="links">${[['trend','战力'],['champ','本命'],['season','今年相遇'],['aug','海克斯'],['dream','梦想成真'],['tiers','胜率榜'],['role','职业'],['hours','时段'],['friends','搭子'],['leaders','队内第一'],['records','高光'],['days','足迹'],['matches','逐局']].map(([id,t])=>`<a href="#${id}">${t} ↘</a>`).join('')}</div>
${D.notes.map(x=>'<p>'+esc(x)+'</p>').join('')}</section>`
+section('trend','01','FORM','海斗战力走势',`
<div class="pair"><div><span class="big" id="cur"></span><small id="chartTag"></small></div><div class="flex"><button id="scoreBtn" ${scores.length?'':'disabled'}>Sona 战力</button><button id="rateBtn">近 10 局胜率</button></div></div>
<div id="plot"></div><input type="range" min="0" id="scrub" aria-label="选择走势中的对局"><div id="point" class="preview"></div>
<p>${scores.length} / ${n} 局可算战力。最近 ${latest.length} 局赢了 ${win(latest)} 局。${scores.length?'':'缺少符合要求的十人数据，当前仅显示胜率。'}</p>
<details><summary>战力跟隐藏分有什么区别？</summary><p>这里使用 Sona 海斗战力估算个人表现。它无法还原 AramHex 同区共局估分或拳头匹配分。每场按输出、承伤和辅助贡献（42%）、参团（22%）、生存（20%）、KDA（10%）、推塔（6%）与当场玩家比较，加入胜负修正。以 2500 为中点，分值范围 1000～4000。</p><p>按时间从早到晚累计，旧记录每隔 12 局权重减半，样本少时分数向 2500 靠拢。仅采用有十人主要统计、时长至少 5 分钟的场次，并在有标记时剔除早投或己方挂机。未提供的护盾、控制等辅助字段按 0 计。胜率按连续最多 10 局计算。</p></details>`)
+section('champ','02','SIGNATURE','你的本命是<em>'+hero(home.id)+'</em>',`
<p>你选了 ${home.n} 次，拿下 ${home.w} 胜。${goldHero?'在出场至少 5 次的英雄里，'+hero(goldHero.id)+' 胜率最高，达到 '+pct(goldHero.w,goldHero.n)+'。':''}</p>
${stats([['场均击杀',(home.k/home.n).toFixed(1)],['场均死亡',(home.d/home.n).toFixed(1)],['场均助攻',(home.a/home.n).toFixed(1)]])}${signature()}${list(H,hero)}`)
+section('season','03','ENCOUNTERS',(D.season?.year||'今年')+' · 在桥上遇见谁？',encounters())
+section('aug','04','AUGMENTS',fav?'最常拿的<em>'+aug(fav.id)+'</em>':'海克斯图鉴',`
<p>${G.filter(g=>g.aug.length).length} 局有强化记录，共拿过 ${A.length} 种。<span id="augBest"></span></p>
${fav?stats([['棱彩','prismatic'],['黄金','gold'],['白银','silver']].map(([name,r])=>[name+' · 次',A.filter(x=>N.augments[x.id]?.[1]===r).reduce((s,x)=>s+x.n,0)]))+list(A,id=>`<span class="chip">${rarity(id)}</span>${aug(id)}`):'<p>客户端没有返回可用的海克斯记录。</p>'}`)
+section('dream','05','DREAM COME TRUE','梦想成真','')
+section('tiers','06','WIN RATES','海克斯胜率榜',`<p>按你实际选到的场次筛选，每个海克斯每场只计一次。点榜单里的海克斯可查看英雄分布。</p><div class="flex switches" id="mins">${thresholdOptions.map(m=>`<button data-min="${m}">${m===1?'不限':'至少 '+m+' 局'}</button>`).join('')}</div><div id="boards"></div><div id="tierLookup" class="bridgeBox"></div>`)
+section('role','07','PLAYSTYLE','英雄职业分布',`<p>腾讯英雄联盟 16.24 · 官方职业标签</p><div class="flex switches"><button id="primary">按主职业</button><button id="multi">全部标签</button></div><div id="classes"></div>`)
+section('hours','08','TIMING',hot?`<em>${pad(hot.id)} 点</em>开局，胜率最高`:'几点最能打？',`
<p>${hot?`这个时段打了 ${hot.n} 局，赢了 ${hot.w} 局，胜率 ${pct(hot.w,hot.n)}。`:'还没有单个时段达到 5 局，暂不排名。'}按北京时间开局小时统计，至少 5 局参与排名。</p>
<div class="hours">${hourButtons}</div><div class="preview" id="atHour"></div><p>点击时段查看胜负。颜色越亮，胜率越高。</p>`)
+section('friends','09','SQUAD','谁和你赢得最多？',`
<p>${friend&&friend.w?`和 <strong>${esc(friend.id)}</strong> 同队的 ${friend.n} 场里，你们赢了 <em>${friend.w} 场</em>。`:'暂时没有可统计的重复同队胜场。'}</p>
${list(M,esc,true)}<p>${G.filter(g=>g.mates.length).length} 局有队友昵称。仅统计同名同队至少 2 次的玩家，按共同胜场排序。可能包含随机匹配的队友，无法确认实际组队关系。</p>`)
+section('leaders','10','TEAM LEADERS','队内第一与五杀',teamPanel(teamResult))
+section('records','11','HIGHLIGHTS','把这一局记下来',stats([['累计击杀',fmt(sum('k'))],['四杀次数',totalFor('quadra')],['五杀次数',totalFor('penta')]])+highlights)
+section('days','12','CALENDAR','桥上的日子',`<p>你在 ${days.length} 天里打过海斗。最忙的一天是 ${days[0].id}，打了 ${days[0].n} 局。凌晨 0～6 点一共开了 ${night} 局。</p>`+list(months,esc))
+section('matches','13','MATCH LOG','逐局回看',`<p>按开局时间从近到远排列。击杀 / 死亡 / 助攻</p><div class="flex"><select id="filter" aria-label="按英雄筛选"><option value="">全部英雄</option>${H.map(r=>`<option value="${r.id}">${hero(r.id)}</option>`).join('')}</select><span id="count" class="small"></span></div><div id="log" class="scroll"></div><p>一般统计收录至少 3 分钟的海斗，未返回的记录不计入。未知英雄或强化以编号显示。</p><a href="#cover">回到封面 ↑</a>`)
for(const btn of document.querySelectorAll('[data-min]'))btn.onclick=()=>{
 for(const x of document.querySelectorAll('[data-min]'))x.setAttribute('aria-pressed',x===btn)
 $('boards').innerHTML=augBoards(+btn.dataset.min)
}
document.querySelector('[data-min="'+initialMin+'"]').click()
bindTeam(teamResult)
const tierIndex=mountDream(G,N)
function showRole(multi){
 $('primary').setAttribute('aria-pressed',!multi)
 $('multi').setAttribute('aria-pressed',multi)
 $('classes').innerHTML=categories(multi)
}
$('primary').onclick=()=>showRole(false)
$('multi').onclick=()=>showRole(true)
showRole(false)
function chart(useScore){
 const series=useScore?scores:history,values=series.map(x=>x.score),unit=useScore?'':'%'
 const lo=useScore?Math.min(2400,...values)-50:0,hi=useScore?Math.max(2600,...values)+50:100
 $('scoreBtn').setAttribute('aria-pressed',useScore);$('rateBtn').setAttribute('aria-pressed',!useScore)
 $('cur').textContent=values.at(-1)+unit
 $('chartTag').textContent=useScore?'最新战力 · 非官方隐藏分':'近期胜率 · 至多 10 局'
 const x=i=>series.length===1?300:6+588*i/(series.length-1),y=v=>177-(v-lo)/(hi-lo)*165
 const points=values.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ')
 const base=y(useScore?2500:50)
 $('plot').innerHTML=`<svg class="chart" viewBox="0 0 600 190" role="img" aria-label="从早到晚的走势"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="var(--a)" stop-opacity=".28"/><stop offset="1" stop-color="var(--a)" stop-opacity="0"/></linearGradient></defs>
 <path d="M5 ${base}H595" stroke="var(--sub)" stroke-dasharray="4 6"/><polygon points="${x(0)},185 ${points} ${x(series.length-1)},185" fill="url(#fill)"/><polyline points="${points}" stroke="var(--a)" stroke-width="3" fill="none" stroke-linejoin="round"/><circle id="dot" r="6" fill="var(--gold)"/></svg>
 <div class="axis"><span>${date(series[0].g)}</span><span>峰值 ${Math.max(...values)}${unit}</span><span>${date(series.at(-1).g)}</span></div>`
 const slider=$('scrub');slider.max=series.length-1;slider.value=slider.max
 slider.oninput=()=>{
  const i=+slider.value,r=series[i],g=r.g
  $('dot').setAttribute('cx',x(i));$('dot').setAttribute('cy',y(r.score))
  $('point').innerHTML=`<strong>${date(g)} ${time(g)} · ${hero(g.h)} · ${g.w?'胜':'负'}</strong><br>${useScore?'累计战力 '+r.score+' · 单局 '+r.single:'近 '+r.count+' 局胜率 '+r.score+'%'}`
 };slider.oninput()
}
$('scoreBtn').onclick=()=>chart(true);$('rateBtn').onclick=()=>chart(false);chart(!!scores.length)
for(const btn of document.querySelectorAll('[data-hour]'))btn.onclick=()=>{
 const r=T.find(x=>x.id===+btn.dataset.hour)
 document.querySelector('.hours .sel')?.classList.remove('sel');btn.classList.add('sel')
 $('atHour').textContent=`${pad(r.id)}:00 – ${pad(r.id)}:59　${r.w} 胜 ${r.n-r.w} 负 · ${pct(r.w,r.n)}`
}
document.querySelector('[data-hour="'+(hot||T[0]).id+'"]').click()
$('filter').onchange=()=>{
 const rows=G.filter(g=>!$('filter').value||g.h==$('filter').value).reverse()
 $('count').textContent=rows.length+' 场 · 胜率 '+pct(win(rows),rows.length)
 $('log').innerHTML=rows.map(g=>`<div class="row"><div class="key"><b><em class="${g.w?'':'loss'}">${g.w?'胜':'负'}</em>　${hero(g.h)}　${kda(g)}</b><small>${date(g)} ${time(g)} · ${Math.floor(g.sec/60)} 分 ${g.sec%60} 秒</small><br><small>${g.aug.map(aug).join(' · ')||'无强化记录'}</small></div></div>`).join('')
};$('filter').onchange()

$('anon').onclick=()=>{
 const copy=JSON.parse(JSON.stringify(D)), people=new Map()
 copy.player='匿名召唤师'
 for(const g of copy.games)g.mates=g.mates.map(m=>{if(!people.has(m))people.set(m,'搭子 '+pad(people.size+1));return people.get(m)})
 const doc=document.documentElement.cloneNode(true)
 doc.querySelector('#out').replaceChildren()
 doc.querySelector('#fileStatus').replaceChildren()
 doc.querySelector('#prog').removeAttribute('style')
 doc.querySelector('#data').textContent=JSON.stringify(copy).replaceAll('<','\\u003c')
 const href=URL.createObjectURL(new Blob(['<!doctype html>\n',doc.outerHTML],{type:'text/html;charset=utf-8'}))
 const a=document.createElement('a');a.href=href;a.download='海斗手记-隐去昵称.html';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
}
window.onscroll=()=>{$('prog').style.width=(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+'%'}

