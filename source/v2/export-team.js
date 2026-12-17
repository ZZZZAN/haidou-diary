  const ids=selected.slice(),ps=ids.map(profile),size=ids.length,list=rows.slice(),n=list.length,w=wins(list)
  const who=i=>nameOf(D.roster[i],ids.indexOf(i)),chron=list.slice().reverse()
  let run=0,streak=0
  for(const g of chron){run=g.w?run+1:0;streak=Math.max(streak,run)}
  cover(who(0)+' 的小队',chron,size+' 人同行   /   '+new Set(list.map(day)).size+' 天上桥',()=>{
   heading('这次谁上车？',796,'成员  ·  常用英雄  ·  综合 KDA')
   box(46,835,808,299)
   ps.forEach((p,j)=>{
    const y=835+299*(j+.5)/size,h=favoritesOf(p.ps,'h')[0].id,r=size<4?32:21
    cut(icon(h),70,y-r,2*r);text(who(p.i),150,y,23,ink,260);text(heroName(h),430,y,22,sub,202)
    right('KDA   '+p.kda.toFixed(2),820,y,22,teal,161)
   })
   text('仅统计所选成员都在同一队的对局，无法判断是否一起排队。',51,1174,21,sub)
  },[['共同胜场',w],['共同负场',n-w],['同队胜率',pct(w,n)],['时长 · 小时',(add(list,'sec')/3600).toFixed(1)],['最长连胜',streak],['合计五杀',ps.some(p=>p.pKnown)?add(ps,'penta'):'—']])
  page('队内对比',size+' 人  ·  '+n+' 局同队',()=>{
   heading('场均表现',210,'仅看共同对局')
   function table(y,cols,get){
    box(46,y,808,367)
    text('成员',72,y+39,21,sub)
    cols.forEach((k,i)=>right(k,382+i*147,y+39,20,sub,135))
    ps.forEach((p,j)=>{
     const t=y+69+(j+.5)*287/size
     box(70,t-143/size,758,2,ice)
     text(who(p.i),72,t,23,ink,166)
     get(p).forEach((v,i)=>right(v,382+i*147,t,23,teal,136))
    })
   }
   table(252,['场均击杀','场均助攻','场均伤害','场均承伤'],p=>[(add(p.ps,'k')/n).toFixed(1),(add(p.ps,'a')/n).toFixed(1),num(p.dmg),num(p.taken)])
   heading('队内第一的场次',679,'与己方五人比较  ·  含并列')
   table(720,['伤害最高','承伤最高','击杀最多','死亡最多'],p=>['dmg','taken','k','d'].map(k=>p.leads[k]))
   text('共同场次少时，个别对局会明显影响场均数据和胜率。',50,1156,22,sub)
  })
  for(let j=0;j<size;j+=2){
   const part=ps.slice(j,j+2)
   page('成员手记','常用英雄与海克斯',()=>{
    part.forEach((p,k)=>{
     const y=187+506*k,h=favoritesOf(p.ps,'h'),a=favoritesOf(p.ps,'aug'),g=topBy(p.ps,'dmg')
     box(46,y,808,484)
     cut(icon(h[0].id),71,y+22,68)
     text(who(p.i),164,y+54,30,ink,344)
     right('综合 KDA  '+p.kda.toFixed(2)+'   ·   五杀 '+num(p.penta)+' 次',828,y+54,22,teal,304)
     text('场均击杀 / 死亡 / 助攻      '+p.avg,72,y+126,23,sub,726)
     box(71,y+158,755,2,ice)
     lines(h.slice(0,3),71,y+201,352,58);lines(a.slice(0,3),464,y+201,358,58,true)
     box(68,y+358,763,106,ice,18)
     text('最高伤害    '+num(g.dmg)+'   ·   '+heroName(g.h)+'   ·   '+kda(g),88,y+391,23,ink,719)
     text(picks(g),88,y+434,20,sub,719)
    })
    if(part.length===1){
     const h=favoritesOf(part[0].ps,'h').find(a=>skins(a.id).length)
     if(h)cut(skins(h.id)[0][1],46,696,808,480,24)
     else cut(fluff,240,756,420,360)
    }
   })
  }
  const logs=full?list:list.slice(0,10)
  for(let j=0;j<logs.length;j+=4){
   const segment=logs.slice(j,j+4)
   page('共同对局',(j+1)+'–'+(j+segment.length)+' / '+n+' 局',()=>{
    segment.forEach((g,k)=>{
     const y=187+k*254
     box(46,y,808,239)
     text(day(g)+'   '+clock(g),68,y+32,22,ink,356)
     right((g.w?'胜利':'落败')+'   ·   '+Math.floor(g.sec/60)+' 分 '+g.sec%60+' 秒',826,y+32,22,g.w?teal:red)
     ids.forEach((i,m)=>{
      const p=seat(g,i),t=y+58+(m+.5)*169/size
      text(who(i),68,t,20,ink,126);text(heroName(p.h),208,t,19,teal,108)
      text(kda(p),329,t,19,ink,122);text(picks(p),465,t,18,sub,368,'left',400)
     })
    })
   })
  }
