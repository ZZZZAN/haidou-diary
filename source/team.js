// In each board the report owner is the first player. Only the other four allies count.
function teamSummary(games){
 const stats=[
  ['dmg',4,'对英雄伤害最高'],['k',1,'击杀最多'],['taken',5,'承伤最高'],['d',2,'死亡最多']
 ].map(([key,col,label])=>({key,col,label,rows:[],ties:0}))
 let eligible=0
 const penta={key:'penta',label:'五杀',known:0,total:0,rows:[]}
 for(const g of games){
  if(Number.isInteger(g.penta)&&g.penta>=0){
   penta.known++
   penta.total+=g.penta
   if(g.penta)penta.rows.push({g,value:g.penta})
  }
  if(!Array.isArray(g.board)||g.board.length!==10||!g.board[0]?.[0])continue
  const team=g.board.filter(p=>p?.[0]===g.board[0][0])
  if(team.length!==5||!team.every(p=>stats.every(({col})=>Number.isFinite(p[col])&&p[col]>=0)))continue
  eligible++
  for(const metric of stats){
   const value=team[0][metric.col]
   if(value===0||team.some(p=>p[metric.col]>value))continue
   const tied=team.slice(1).some(p=>p[metric.col]===value)
   if(tied)metric.ties++
   metric.rows.push({g,value,tied})
  }
 }
 return {stats,eligible,penta}
}
function teamPanel(result){
 const {stats,eligible,penta}=result
 const pCount=penta.rows.length, repeats=penta.rows.filter(r=>r.value>1).length
 const quint=`<div class="five-head"><div><span class="over">PENTA KILLS</span><div class="pair"><b>五杀总次数</b><em>${penta.known?penta.total:'—'}<small> 次</small></em></div></div><div class="five-note">${penta.known?`${pCount} 场拿到五杀<br>${repeats} 场拿到多次五杀`:'暂无五杀记录'}</div></div>`
 const pentas=pCount?`<details class="five" data-team="penta"><summary>${quint}</summary><div class="scroll"></div></details>`:`<div class="five">${quint}</div>`
 const cards=stats.map(({key,label,rows,ties})=>{
  const pctText=pct(rows.length,eligible)
  const inner=`<div class="pair"><b>${label}</b><span class="team-rate">${pctText}</span></div>
   <div class="team-count"><b>${eligible?rows.length:'—'}</b> 场</div>
   <div class="team-meter"><i style="width:${eligible?100*(rows.length-ties)/eligible:0}%"></i><i style="width:${eligible?100*ties/eligible:0}%"></i></div>
   <div class="team-legend">${eligible?`<span>独占 ${rows.length-ties}</span><span>并列 ${ties}</span>`:'缺少完整数据'}</div>`
  return rows.length?`<details class="team-stat" data-team="${key}"><summary>${inner}</summary><div class="scroll"></div></details>`:`<div class="team-stat" data-team="${key}">${inner}</div>`
 }).join('')
 return `<p>${eligible} / ${n} 局具备完整的队内数据。只和己方五人比较，并列第一也算一场。百分比表示该项第一的场次占比。</p>
 <div class="team-grid">${cards}</div>${pentas}
 <p>${penta.known<n?`有 ${n-penta.known} 局缺少五杀记录。`:''}同一局拿到两次五杀，计为两次、一个场次。点开有记录的项目，可查看当局英雄、战绩和海克斯。</p>`
}
function bindTeam(result){
 for(const metric of [...result.stats,result.penta]){
  const el=document.querySelector('details[data-team="'+metric.key+'"]')
  if(!el)continue
  el.addEventListener('toggle',()=>{
   if(!el.open)return
   const dest=el.querySelector('.scroll')
   if(dest.childElementCount)return
   dest.innerHTML=metric.rows.slice().reverse().map(({g,value,tied})=>`<div class="review">
    <div class="pair"><b>${hero(g.h)} · ${g.w?'胜':'负'}</b><em>${metric.key==='penta'?value+' 次五杀':(tied?'并列':'独占')+' · '+fmt(value)}</em></div>
    <small>${date(g)} ${time(g)}　${kda(g)}</small>${pills(g)}</div>`).join('')
  })
 }
}

