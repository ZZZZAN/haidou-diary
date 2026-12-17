'use strict';
const $=s=>document.querySelector(s),read=id=>JSON.parse($(id).textContent);
const D=read('#data'),N=read('#names'),G=D.games.sort((a,b)=>b.t-a.t);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=i=>esc(D.roster[i]),hero=h=>esc(N.heroes[h]||'英雄 '+h),aug=id=>esc(N.augments[id]?.[0]||'强化 '+id);
const sum=(arr,fn)=>arr.reduce((a,b)=>a+Number(fn(b)),0),wins=a=>sum(a,g=>g.w);
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—',num=n=>Math.round(n).toLocaleString('zh-CN');
const when=(g,time=false)=>new Date(+g.t+28800000).toISOString().slice(0,time?16:10).replace('T',' ').replaceAll('-','.');
const record=a=>a.length?`${a.length} 局 · ${wins(a)} 胜 ${a.length-wins(a)} 负 · ${pct(wins(a),a.length)}`:'未记录到';
const seat=(g,i)=>g.team.find(p=>p.i===i);
const matches=ids=>G.filter(g=>ids.every(i=>seat(g,i)));
const metric=(x,label)=>`<div><b>${x}</b><small>${label}</small></div>`;
const keys={dmg:'伤害',taken:'承伤',k:'击杀',d:'死亡'};
const groups=new Map();
if(!D.fixed)for(const g of G){
 const ids=g.team.map(p=>p.i).filter(i=>i>0).sort((a,b)=>a-b);
 for(let mask=1;mask<1<<ids.length;mask++){
  const combo=ids.filter((_,i)=>mask&(1<<i)),key=combo.join(',');
  if(!groups.has(key))groups.set(key,{ids:[0,...combo],n:0,w:0});
  const item=groups.get(key);item.n++;item.w+=Number(g.w);
 }
}
const ranked=[...groups.values()].sort((a,b)=>b.n-a.n||b.w-a.w);
const best=n=>ranked.find(g=>g.ids.length===n);
let selected=D.fixed?D.roster.map((_,i)=>i):[...(best(3)?.n>=2?best(3):best(2)).ids];
let rows=[],expanded=false,showCount=10,boardSize=selected.length,threshold=5,sortBy='n';
function comboBoard(){
 const options=(values,value)=>values.map(([id,label])=>`<option value="${id}" ${id==value?'selected':''}>${label}</option>`).join('');
 return `<details id="ranking"><summary>常用组合榜 · 按场次、胜场或胜率查看</summary>
 <div class="flex"><select id="size" aria-label="组合人数">${options([2,3,4,5].map(n=>[n,n+' 人']),boardSize)}</select>
 <select id="min" aria-label="最低场次">${options([1,5,10,20,30,50].map(n=>[n,n===1?'不限':'至少 '+n+' 局']),threshold)}</select>
 <select id="sortBy" aria-label="排序">${options([['n','同队最多'],['w','胜场最多'],['rate','胜率最高']],sortBy)}</select></div>
 <p>每组都包括本人，以下只列队友。点击组合切换报告。同一场比赛可能计入多个组合。</p>
 <div id="results"></div></details>`;
}
function listCombos(){
 const limit=+$('#min').value;
 const value=g=>sortBy==='rate'?g.w/g.n:g[sortBy];
 const list=ranked.filter(g=>g.ids.length===boardSize&&g.n>=limit).sort((a,b)=>value(b)-value(a)||b.n-a.n||b.w-a.w);
 $('#results').innerHTML=list.map((g,j)=>`<button data-group="${g.ids.join(',')}" aria-pressed="${g.ids.join()===selected.join()}"><span>${j+1}. ${g.ids.slice(1).map(name).join('、')}</span><b>${g.n} 局 · ${g.w} 胜 · ${pct(g.w,g.n)}</b></button>`).join('')||'<p>没有达到门槛的组合。可以调整人数或最低场次。</p>';
}
$('#out').addEventListener('change',e=>{
 if(!e.target.closest('#ranking'))return;
 boardSize=+$('#size').value;threshold=+$('#min').value;sortBy=$('#sortBy').value;listCombos();
});
function crest(n){
 const points=Array.from({length:n},(_,i)=>{
  const angle=Math.PI*(2*i/n-(n===2?0:0.5));
  return [100+76*Math.cos(angle),100+76*Math.sin(angle)].join(' ');
 });
 return `<svg class="constellation" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="94" stroke-dasharray="1 6"/><circle cx="100" cy="100" r="76" opacity=".28"/>${points.map((p,i)=>points.slice(i+1).map(q=>`<path d="M${p}L${q}" opacity=".72"/>`).join('')).join('')}</g>${points.map((p,i)=>`<g transform="translate(${p}) rotate(45)"><rect x="-10" y="-10" width="20" height="20" fill="var(--hero)" stroke="currentColor"/><rect x="-6" y="-6" width="12" height="12" fill="${i?'currentColor':'var(--gold)'}"/></g>`).join('')}</svg>`;
}
function picker(){
 const n=selected.length;
 return `<div class="over">SQUAD REPORT　 /　 多人开黑</div>
 <h2>选出你的开黑队友</h2>
 <p>按人数查看最常同队的组合，或自己挑选队友。</p>
 <div class="quick">${[2,3,4,5].map(size=>{
  const b=best(size);
  return `<button data-size="${size}" aria-pressed="${b?.ids.join()===selected.join()}" ${b?'':'disabled'}>${size} 人<small>${b?b.n+' 局':'暂无'}</small></button>`
 }).join('')}</div>
 ${comboBoard()}
 <div class="lineup flex"><b>${name(0)} <em>本人</em></b>${selected.slice(1).map(i=>`<button data-remove="${i}" aria-label="移除 ${name(i)}">${name(i)} <em>×</em></button>`).join('')}</div>
 <div class="flex"><button id="edit">${expanded?'收起选人':n===5?'更换队友':'添加或更换队友'}</button><button id="reset">重新选人</button><span id="count" aria-live="polite">${n} / 5 人${n>1?' · 同队 '+rows.length+' 局':''}</span></div>
 <div id="editor" ${expanded?'':'hidden'}>${n===5?'<p>已经选满 5 人。点上方队友名字移除，再换人。</p>':`<input id="search" type="search" autocomplete="off" placeholder="搜索曾同队的昵称或 名字#编号" aria-label="搜索队友"><p>数字表示加入后，所有已选成员共同在一队的场数。</p><div id="candidates"></div>`}</div>`;
}
function candidates(){
 const search=$('#search');if(!search)return;
 const q=search.value.trim().replaceAll('＃','#').toLowerCase(),counts=new Map();
 for(const g of rows)for(const p of g.team)counts.set(p.i,(counts.get(p.i)||0)+1);
 const opts=D.roster.map((who,i)=>({who,i,n:counts.get(i)||0})).filter(x=>!selected.includes(x.i)&&x.who.toLowerCase().includes(q)&&(q||x.n)).sort((a,b)=>b.n-a.n);
 $('#candidates').innerHTML=opts.map(x=>`<button data-add="${x.i}" ${x.n?'':'disabled'}><span>${name(x.i)}</span><b>${x.n?'＋ '+x.n+' 局':'无共同局'}</b></button>`).join('')||`<p>${q?'本次范围里没有匹配的队友。':'没有可加入的同队记录，试试移除一名队友。'}</p>`;
}
function cover(){
 let longest=0,run=0;
 for(const g of rows){run=g.w?run+1:0;longest=Math.max(longest,run)}
 const n=rows.length,w=wins(rows),sec=sum(rows,g=>g.sec);
 return `<section class="cover">${crest(selected.length)}<div class="intro"><div class="over">ON THE BRIDGE　 /　 ${selected.length} 人同行</div>
 <h1>一起打了 <em id="joint">${n}</em> 局</h1>
 <div class="crew">${selected.map(i=>`<span>${name(i)}</span>`).join('')}</div>
 <p>${when(rows.at(-1))} — ${when(rows[0])}</p></div>
 <div class="stats">${metric(pct(w,n),'同队胜率')+metric(w+' / '+(n-w),'胜场 / 负场')+metric(longest,'最长连胜')+metric((sec/3600).toFixed(1),'并肩作战 · 小时')+metric((sec/n/60).toFixed(1),'场均分钟')+metric(num(sum(rows,g=>sum(selected,i=>seat(g,i).k))),'所选成员总击杀')}</div>
 <p>仅统计这 ${selected.length} 人全部在同一队的海斗，其他队友不限。战绩不能证明是否组队排队。连胜按筛出的对局计算。${n<10?'样本较少，胜率仅供参考。':''}</p>
 <div class="links"><a href="#compare">队内对比 ↓</a><a href="#cards">成员手记 ↓</a><a href="#history">逐局回看 ↓</a><a href="#shareTip">保存报告 ↓</a></div></section>`;
}
function profile(i){
 const ps=rows.map(g=>seat(g,i)),n=ps.length,total=k=>sum(ps,p=>p[k]);
 const pKnown=ps.filter(p=>p.penta!=null).length;
 return {i,ps,pKnown,kda:(total('k')+total('a'))/Math.max(1,total('d')),avg:['k','d','a'].map(k=>(total(k)/n).toFixed(1)).join(' / '),
  dmg:total('dmg')/n,taken:total('taken')/n,penta:pKnown?total('penta'):null,
  leads:Object.fromEntries(Object.keys(keys).map(k=>[k,ps.filter((p,j)=>p[k]>0&&p[k]===rows[j].max[k]).length]))};
}
function compare(profiles){
 const bars=(key,label,format)=>{
  const list=[...profiles].sort((a,b)=>b[key]-a[key]),max=list[0][key];
  return `<div class="chart"><h3>${label}</h3>${list.map(p=>`<div class="barline"><span>${name(p.i)}</span><b>${format(p[key])}</b></div><div class="track"><i style="width:${max?p[key]*100/max:0}%"></i></div>`).join('')}</div>`;
 };
 return `<section id="compare"><div class="over">01　/　TEAM STATS</div><h2>队内表现对比</h2>
 <div class="charts">${bars('dmg','场均对英雄伤害',num)+bars('taken','场均承受伤害',num)+bars('kda','综合 KDA',x=>x.toFixed(2))+bars('penta','五杀次数',x=>x==null?'—':num(x))}</div>
 <p>KDA 为总击杀与总助攻之和除以总死亡，死亡为零时按 1 计算。${profiles.some(p=>p.pKnown<rows.length)?'五杀只累计有记录的场次，缺失时显示横线。':''}</p>
 <h3>各项队内第一场数</h3><div class="leaders"><b>成员</b>${Object.values(keys).map(x=>`<b>${x}</b>`).join('')}${profiles.map(p=>`<span>${name(p.i)}</span>${Object.keys(keys).map(k=>`<strong>${p.leads[k]}</strong>`).join('')}`).join('')}</div>
 <p>每场都和己方全部 5 人比较。并列第一计入，全队为零时不计。死亡列为死亡最多的场数。</p></section>`;
}
function favorites(ps,which){
 const counts=new Map(),isH=which==='h';
 ps.forEach((p,j)=>{for(const id of isH?[p.h]:new Set(p.aug)){
  if(!counts.has(id))counts.set(id,[]);
  counts.get(id).push(rows[j]);
 }});
 return [...counts].sort((a,b)=>b[1].length-a[1].length||wins(b[1])-wins(a[1])).slice(0,isH?3:4).map(([id,a])=>`<div class="pick"><span>${isH?hero(id):aug(id)}</span><small>${a.length} 局 · ${pct(wins(a),a.length)}</small></div>`).join('')||'<small>未记录强化</small>';
}
function member(p){
 const j=p.ps.reduce((best,x,k)=>x.dmg>p.ps[best].dmg?k:best,0),g=rows[j],x=p.ps[j];
 return `<article><h3>${name(p.i)}${p.i?'':' <em>本人</em>'}</h3><p>场均击杀 / 死亡 / 助攻</p><b class="average">${p.avg}</b>
 <h4>常用英雄</h4>${favorites(p.ps,'h')}<h4>常拿海克斯</h4>${favorites(p.ps,'aug')}
 <h4>输出最高的一局</h4><b>${hero(x.h)} · ${num(x.dmg)} 伤害</b><p>${when(g,true)} · ${g.w?'胜':'负'} · ${x.k}/${x.d}/${x.a}</p><small>${x.aug.map(aug).join('、')||'未记录强化'}</small></article>`;
}
function encounters(){
 return `<section id="versus"><div class="over">PAIR RECORDS</div><h2>和每位队友的相遇</h2><p>以下单独比较本人和每位成员，范围为全部 ${G.length} 局有效海斗，无需其余成员在场。交手胜率从本人视角计算。</p>
 ${selected.slice(1).map(i=>`<div class="pairing"><b>${name(i)}</b><div><em>同队</em>　${record(matches([0,i]))}</div><div><span class="loss">交手</span>　${record(G.filter(g=>g.vs.includes(i)))}</div></div>`).join('')}</section>`;
}
function history(){
 $('#entries').innerHTML=rows.slice(0,showCount).map(g=>`<details class="game"><summary><b class="${g.w?'':'loss'}">${g.w?'胜':'负'}</b>　${when(g,true)} · ${Math.floor(g.sec/60)}′${String(g.sec%60).padStart(2,'0')}″</summary>
 ${selected.map(i=>{const p=seat(g,i);return `<div class="match"><b>${name(i)}</b> · ${hero(p.h)} · ${p.k}/${p.d}/${p.a}${p.penta?` <em>五杀 × ${p.penta}</em>`:''}<br><small>伤害 ${num(p.dmg)}　承伤 ${num(p.taken)}</small><br><small>${p.aug.map(aug).join('、')||'未记录强化'}</small></div>`}).join('')}</details>`).join('');
 $('#more').hidden=showCount>=rows.length;
}
function render(){
 rows=matches(selected);showCount=10;
 const valid=selected.length>=2&&rows.length;
 $('#anon').disabled=$('#save').disabled=$('#exportPdf').disabled=$('#exportPng').disabled=!valid;
 $('#save').hidden=!!D.fixed;
 $('#out').innerHTML=(D.demo?'<div id="demo">模拟示例 · 昵称与战绩均为虚构</div>':'')+(D.fixed?'':`<section id="picker">${picker()}<details class="source"><summary>${esc(D.source)} · 全模式 ${D.scanned} 局 → 有效海斗 ${G.length} 局</summary>${D.notes.map(s=>`<p>${esc(s)}</p>`).join('')}</details></section>`);
 candidates();
 if(!D.fixed)$('#ranking').addEventListener('toggle',e=>{if(e.target.open)listCombos()});
 if(!valid)return;
 const profiles=selected.map(profile);
 $('#out').insertAdjacentHTML('beforeend',cover()+compare(profiles)+`<section id="cards"><div class="over">02　/　PLAYER NOTES</div><h2>成员手记</h2><p>按共同对局中的出场次数排序，同次数优先胜场多者。百分比为对应胜率。</p><div class="cards">${profiles.map(member).join('')}</div></section>`+(D.fixed?'':encounters())+`<section id="history"><div class="over">03　/　MATCH LOG</div><h2>逐局回看</h2><p>北京时间，点开查看每位成员的英雄、战绩和海克斯。</p><div id="entries"></div><button id="more">继续看 20 局</button></section>`);
 history();
}
function download(anon){
 const data={kind:'squad',fixed:true,demo:D.demo,roster:selected.map((i,k)=>anon?(k?'队友 '+k:'本人'):D.roster[i]),
 games:rows.map(g=>({t:g.t,w:g.w,sec:g.sec,max:g.max,team:selected.map((i,k)=>({...seat(g,i),i:k}))}))};
 const doc=document.documentElement.cloneNode(true);
 doc.querySelector('#out').replaceChildren();
 doc.querySelector('#fileStatus').replaceChildren();
 doc.querySelector('#data').textContent=JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['<!doctype html>',doc.outerHTML],{type:'text/html;charset=utf-8'}));
 a.download=`海斗手记-${selected.length}人同队-${rows.length}局${anon?'-匿名':''}.html`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#out').addEventListener('input',e=>{if(e.target.id==='search')candidates()});
$('#out').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.id==='more'){const opened=[...document.querySelectorAll('.game')].map(d=>d.open);showCount+=20;history();document.querySelectorAll('.game').forEach((d,i)=>d.open=!!opened[i]);return}
 if(D.fixed)return;
 if(b.dataset.group){selected=b.dataset.group.split(',').map(Number);expanded=false}
 else if(b.dataset.size){selected=[...best(+b.dataset.size).ids];expanded=false}
 else if(b.dataset.remove){selected=selected.filter(i=>i!==+b.dataset.remove);expanded=true}
 else if(b.dataset.add){selected=[...selected,+b.dataset.add].sort((a,b)=>a-b);expanded=selected.length<5}
 else if(b.id==='reset'){selected=[0];expanded=true}
 else if(b.id==='edit')expanded=!expanded;
 else return;
 if(selected.length>1)boardSize=selected.length;
 render();document.dispatchEvent(new Event('teamchange'));
 if(b.dataset.group)$('#picker').scrollIntoView({block:'start',behavior:'instant'});
});
$('#save').onclick=()=>download(false);$('#anon').onclick=()=>download(true);
function progress(){$('#prog').style.width=(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+'%'}
addEventListener('scroll',progress,{passive:true});render();progress();
