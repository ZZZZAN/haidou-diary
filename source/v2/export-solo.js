  const useScore=el('scoreBtn')?.getAttribute('aria-pressed')==='true'&&scores.length
  const series=useScore?scores:history,point=Math.min(+el('scrub').value,series.length-1)
  const min=Number(q('#mins [aria-pressed=true]')?.dataset.min)||initialMin,multi=el('multi').getAttribute('aria-pressed')==='true'
  const query=q('#wishResult .wishTitle')?.textContent,combo=query?null:wish()
  const result=query?[...document.querySelectorAll('#wishResult .stats b')].map(x=>x.textContent):null
  const s=D.season,chosen=bridge?.current()
  const {game,top,metric}=bestSignature()
  cover(nameOf(D.player,0),G,persona+'   /   全模式采样 '+D.scanned+' 局',()=>{
   heading(useScore?'战力走势':'近期胜率',799,useScore?'Sona 估算 · 非官方隐藏分':'滚动统计 · 最近 10 局')
   box(46,845,808,333)
   const v=series.map(r=>r.score),lo=useScore?Math.min(...v,2400)-40:0,hi=useScore?Math.max(...v,2600)+40:100
   const x=i=>124+680*i/Math.max(1,v.length-1),y=k=>1060-165*(k-lo)/(hi-lo)
   for(const k of [lo,useScore?2500:50,hi]){
    right(k,112,y(k),17,sub,54);box(123,y(k),682,2,ice)
   }
   c.beginPath();v.forEach((k,i)=>c.lineTo(x(i),y(k)));c.strokeStyle=teal;c.lineWidth=3;c.lineJoin='round';c.stroke()
   box(x(point)-8,y(v[point])-8,16,16,'#ff8463',8)
   const r=series[point]
   text(day(r.g)+'  '+clock(r.g)+'   ·   '+heroName(r.g.h),78,1124,22,ink,414)
   right(useScore?'累计 '+r.score+'  ·  单局 '+r.single:'近 '+r.count+' 局胜率  '+r.score+'%',820,1124,23,teal)
  },[['胜场 / 负场',w+' / '+(n-w)],['海斗胜率',pct(w,n)],['时长 · 小时',(sum('sec')/3600).toFixed(1)],['最长连胜',maxStreak],['综合 KDA',ratio(G)],['五杀次数',totalFor('penta')]])
  page('本命英雄','共使用 '+H.length+' 位英雄',()=>{
   box(46,188,808,268,ink)
   cut($('#signature .splash')?.src||icon(home.id),434,188,420,268,24)
   big(heroName(home.id),77,263,50,332,white)
   text(home.n+' 局   ·   '+home.w+' 胜',80,340,27,white)
   text('胜率   '+pct(home.w,home.n),80,393,27,'#b8efea')
   heading('最佳一局   ·   '+metric,510,day(game)+'  '+clock(game))
   log(game,552,game.w?'胜利':'落败',kda(game)+'   ·   '+num(game.dmg)+' 伤害')
   heading('本命最常拿的海克斯',693)
   box(46,733,808,141)
   lines(top.slice(0,2),66,776,365,56,true);lines(top.slice(2),464,776,365,56,true)
   heading('英雄出场榜',924,'场次  ·  胜率')
   box(46,963,808,221)
   lines(H.slice(0,4),66,998,365,50);lines(H.slice(4,8),464,998,365,50)
  })
  const pool=A.filter(r=>r.n>=min),board=sign=>pool.slice().sort((a,b)=>sign*(a.rate-b.rate)||b.n-a.n||Number(a.id)-Number(b.id)).slice(0,4)
  page('海克斯图鉴','收集 '+A.length+' 种强化',()=>{
   heading('最常拿到',211,'场次  ·  胜率')
   box(46,249,808,266)
   lines(A.slice(0,4),66,292,365,59,true);lines(A.slice(4,8),464,292,365,59,true)
   heading('海克斯胜率榜',569,'至少 '+min+' 局  ·  '+pool.length+' 种入榜')
   ;[-1,1].forEach((sign,i)=>{
    const x=46+410*i
    box(x,609,398,320);text(i?'胜率最低':'胜率最高',x+22,651,24,i?red:teal)
    lines(board(sign),x+17,711,363,58,true)
   })
   heading('梦想成真',985,query?'本次检索':'日记中的组合')
   box(46,1026,808,154)
   text(query||(combo?[heroName(combo.h),...combo.set.map(augName)].join(' ＋ '):'暂无同局组合记录'),73,1073,24,ink,748)
   const a=combo?.games
   if(result||a)text(result?result[0]+' 局    ·    胜 / 负   '+result[1]+'    ·    胜率   '+result[2]:a.length+' 局拿齐    ·    胜率   '+pct(win(a),a.length),73,1131,25,teal,748)
  })
  const lookup=tierLookup()
  if(lookup){
   const {a,h,n,wins,rate,note,found,other,breakdown,unavailable}=lookup
   const part=breakdown.slice(0,10)
   page('胜率查询',breakdown.length?'按当前排序 · 前 '+part.length+' 项':'指定组合',()=>{
    box(46,187,808,306)
    if(h)cut(icon(h.id),72,218,58)
    if(a)cut(gem(a.id),h?144:72,218,58)
    text(lookup.title,h&&a?222:150,248,32,ink,h&&a?595:670)
    stats(336,[[a?'选取场次':'出场次数',unavailable?'—':n],['胜场 / 负场',unavailable?'—':wins+' / '+(n-wins)],['胜率',rate]])
    text(note||'按实际出场统计，每局只计一次。',74,449,20,sub,751)
    if(part.length){
     heading(a?'英雄分布':'海克斯分布',554,'场次   /   胜负   /   胜率')
     box(46,597,808,585)
     part.forEach((r,i)=>{
      const y=637+i*56
      cut(other==='h'?icon(r.id):gem(r.id),72,y-20,40)
      text(other==='h'?heroName(r.id):augName(r.id),128,y,23,ink,282)
      right(r.n+' 局',505,y,22,sub,91);right(r.w+' 胜 '+(r.n-r.w)+' 负',690,y,22,ink,166);right(pct(r.w,r.n),823,y,23,teal,119)
     })
    }else{
     heading('近期对局',554,'最多展示 6 局')
     found.slice(0,6).forEach((g,i)=>log(g,597+i*99,day(g),(g.w?'胜':'负')+'   '+kda(g)))
     if(!found.length)text(unavailable?'缺少记录':'暂无匹配对局',60,640,25,sub)
    }
   })
  }
  if(s?.n)page('桥上相遇','当年可核对 '+s.n+' 局',()=>{
   const sideCard=(id,label,y,arr,note)=>{
    box(46,y,808,216)
    cut(icon(id),69,y+21,54,54,16)
    text(label,141,y+49,27,ink,330);right('自己玩   /   队友选   /   对面选',827,y+49,19)
    if(!arr){text('这份报告缺少该英雄的阵容记录',74,y+135,23,sub);return}
    stats(y+111,arr.map((gs,i)=>[sideText[i]+'  ·  '+gs.length+' 局',pct(win(gs),gs.length)]))
    if(note)text(note,450,y+193,18,teal,748,'center')
   }
   if(chosen)sideCard(chosen.id,chosen.label+'  ·  全部出装',189,chosen.available?chosen.sides:null,'当前检索  ·  相遇 '+chosen.n+' 局')
   ;[[22,'AP 寒冰','大法师'],[17,'提莫'],[48,'AP 巨魔','地形专家']].forEach(([id,label,skill],i)=>{
    const arr=[0,1,2].map(j=>encounterRows(s,id,j,id!==17))
    const mine=encounterRows(s,id,0,false),hit=a=>a.filter(g=>g.pick.hit).length
    sideCard(id,label,423+233*i,arr,skill?'本人所有出装 '+mine.length+' 局里拿到「'+skill+'」'+hit(mine)+' 局，其中 AP '+hit(arr[0])+' 局':'不限出装')
   })
   text('均为我方胜率。AP 依据结算装备推测，同一方每局至多计一次。',50,1156,21,sub,798,'left',400)
  })
  page('上桥的习惯',days.length+' 天有对局',()=>{
   heading('英雄职业分布',209,multi?'全部标签 · 可重复计入':'按官方主职业归类')
   box(46,251,808,375)
   jobs.forEach(([key,label],i)=>{
    const xs=G.filter(g=>multi?N.roles[g.h]?.includes(key):N.roles[g.h]?.[0]===key),y=295+i*57
    text(label,76,y,23);box(156,y-9,401,18,ice)
    if(xs.length)box(156,y-9,401*xs.length/n,18,'#53adae',10)
    right(xs.length+' 局   ·   '+pct(win(xs),xs.length),822,y,23,ink)
   })
   heading('几点最能打',685,'北京时间  ·  场次与胜率')
   for(let i=0;i<24;i++){
    const x=46+(i%6)*136,y=728+Math.floor(i/6)*94,r=T.find(a=>a.id===i)
    box(x,y,127,85,!r?white:r.rate>=.5?'#cff0ea':peach,16)
    text(pad(i)+' 时 · '+(r?.n||0)+' 局',x+63,y+25,17,sub,111,'center')
    text(r?pct(r.w,r.n):'—',x+63,y+57,24,ink,119,'center')
   }
   text('打得最多的一天    '+days[0].id+'    ·    '+days[0].n+' 局    ·    '+days[0].w+' 胜',52,1151,23,teal)
  })
  page('并肩与高光','五杀 '+totalFor('penta')+' 次',()=>{
   heading('队内第一',211,'完整面板 '+teamResult.eligible+' 局  ·  含并列')
   box(46,252,808,134)
   stats(297,teamResult.stats.map(a=>[a.label,teamResult.eligible?a.rows.length:'—']))
   heading('一起赢得最多',436,'同队至少两次  ·  按胜场排序')
   box(46,475,808,136)
   if(!M.length)text('暂无重复同队记录',73,541,23,sub)
   M.slice(0,4).forEach((r,i)=>{
    const x=70+(i%2)*395,y=516+Math.floor(i/2)*55
    text(nameOf(r.id,i+1),x,y,23,ink,166);right(r.w+' 胜 / '+r.n+' 局 · '+pct(r.w,r.n),x+364,y,20,teal,191)
   })
   heading('高光时刻',660,'单局纪录  ·  当局海克斯')
   ;[['击杀','k'],['助攻','a'],['对英雄伤害','dmg'],['承伤','taken'],['金币','gold']].forEach(([label,key],i)=>{
    const g=peak(key)
    if(g)log(g,697+i*100,label+'  '+num(g[key]),day(g)+'   '+kda(g))
   })
  })
  const filter=el('filter').value,allRows=G.filter(g=>!filter||String(g.h)===filter).reverse(),list=full?allRows:allRows.slice(0,10)
  for(let j=0;j<list.length;j+=10){
   const part=list.slice(j,j+10)
   page('逐局回看',(filter?heroName(filter):'全部英雄')+'   '+(j+1)+'–'+(j+part.length)+' / '+allRows.length,()=>{
    part.forEach((g,i)=>log(g,188+i*101,day(g).slice(5)+'  '+clock(g),(g.w?'胜':'负')+'    '+kda(g)+'   ·   '+num(g.dmg)+' 伤害'))
   })
  }
