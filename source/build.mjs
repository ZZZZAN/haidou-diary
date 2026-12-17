import {dress} from './v2/build.mjs';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const read=file=>fs.readFileSync(file,'utf8');
const score=stripTypeScriptTypes(read('hex-mayhem-score.ts').replace(/^import .+$/gm,'').replace(/^export /gm,''));
const head='// Adapted 2026-12-14 from WJZ-P/sona, hex-mayhem-score.ts (AGPL-3.0), f820bd0bc17c279da14bedbd57c620f321a1715f\n// Local adapter uses anonymized LCU stats. Early surrender and AFK checks use available flags only.\n';
const dream=read('dream.js').replace('@@ALIASES@@',()=>read('aliases.json')).replace('@@INITIALS@@',()=>read('initials.json'));
const js=dream+'\n'+head+score+'\n'+read('team.js')+'\n'+read('extras.js')+'\n'+read('bridge.js')+'\n'+read('app.js');
const page=read('template.html').replace('</style>',()=>read('extras.css')+'</style>').replace('@@MIT@@',()=>read('HexPrism-LICENSE.txt').replaceAll('<','&lt;')).replace('@@APP@@',()=>js).replace('@@LICENSE@@',()=>read('LICENSE.txt').replaceAll('&','&amp;').replaceAll('<','&lt;'));
const personal=dress(page.replace('</style>',()=>read('dream.css')+read('bridge.css')+'</style>'),false);
fs.writeFileSync('report.html',personal);
const squadPage=dress(page.replace(js,()=>read('squad.js')).replace('</style>',()=>read('squad.css')+'</style>')
 .replace('海斗手记 · 专属报告','海斗手记 · 多人开黑报告')
 .replace('保存隐去昵称的报告</button>','保存匿名队伍版</button><button id="save">保存这支队伍</button>')
 .replace(/<p>分享版会替换.*?<\/p>/,'<p id="shareTip">请用上方按钮分享。导出的文件仅保留所选成员和共同对局，匿名版还会替换昵称。日期、英雄与数据仍可能让熟人认出你。</p>')
 .replace('战力算法及国服历史查询改编自','国服历史查询参考'),true);
fs.writeFileSync('squad.html',squadPage);
let seed=6341;
function random(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
const names=JSON.parse(read('names.json'));
const ids=Object.keys(names.augments).slice(0,85);
const heroes=[99,99,99,99,222,222,222,17,17,81,81,81,21,21,22,22,22,51,48,32,36,55,37,115,25,103,157,143,412,62,13,75,89,111,105,202,267];
const games=[];
for(let i=0;i<186;i++){
 let h=heroes[random(heroes.length)],hour=[0,1,2,10,11,13,14,16,18,19,20,20,21,21,21,22,22,23][random(18)],w=random(100)<(hour===21?78:50),sec=630+random(670);
 let t=Date.UTC(2026,11,13-Math.floor(i/2),hour-8,random(24)+(i%2)*30);
 let board=Array.from({length:10},(_,j)=>[j<5?100:200,2+random(25),3+random(16),5+random(37),11000+random(56000),12000+random(45000),random(35000),random(6900),random(4700),random(45),random(5000),sec,0,0]);
 let [,k,d,a,dmg,taken]=board[0];
 let aug=[...new Set([i%4===0?'1001':ids[random(ids.length)],...Array.from({length:3},()=>ids[random(ids.length)])])];
 let mates=['蓝调汽水','桥上有雪','不吃香菜','一碗小面','周五见','鸽子信箱'].filter((_,j)=>random(100)<[34,25,16,13,11,8][j]).slice(0,4);
 games.push({t,sec,h,w,k,d,a,dmg,taken,aug,mates,board,gold:9700+random(8600),penta:k>17&&random(20)===0?1:0,quadra:k>=13&&random(8)===0?1:0});
}
const events=games.map((g,i)=>{
 const picks=[]
 if([22,17,48].includes(g.h))picks.push({h:g.h,side:0,items:g.h===22?[4005,3118]:[3115,6653],hit:g.h===22&&g.aug.includes('2087')})
 const h=[22,48,17][i%3]
 if(i%4===0&&h!==g.h)picks.push({h,side:i%8?1:2,items:[3118,2503],hit:false})
 // Complete the synthetic roster without changing the existing seeded sample.
 const lineup=[g.h],pool=Object.keys(names.heroes).map(Number).filter(id=>![22,48,17,g.h,157,99].includes(id))
 for(let j=1;j<10;j++){
  const special=(j===1||j===5)?picks.find(x=>x.side===(j===1?1:2)):null
  const forced=j===3&&i%3===0?157:j===6&&i%4===0?157:j===2&&i%3===1?99:j===8&&i%4===2?99:0
  lineup.push(special?.h||(forced&&forced!==g.h?forced:pool[(i*31+j*17)%pool.length]))
 }
 return {t:g.t,picks,w:g.w,lineup}
})
const season={n:games.length,year:2026,events,from:'2026.09.12',to:'2026.12.13',prior:false,reason:'模拟示例仅含部分月份'}
const data=JSON.stringify({season,player:'晚风过桥#520',demo:true,scanned:1000,games,notes:[]});
fs.writeFileSync('demo.json',data);
const roster=['晚风过桥#520','蓝调汽水#020','桥上有雪#901','不吃香菜#319','一碗小面#88','周五见#555','鸽子信箱#11','没带闪现#79','午夜电台#08','雨后晴#310','河道散步#53','橘子糖#52','晚安峡谷#22','爱吃草莓#24','月亮不睡#50','换个皮肤#15','玫瑰盐#102'];
const squadGames=games.map((g,j)=>{
 const idsIn=[0],used=new Set();
 for(let i=1;i<=4;i++)if(j%8===0||random(100)<[0,48,33,30,26][i])idsIn.push(i);
 while(idsIn.length<5){const i=5+random(roster.length-5);if(!idsIn.includes(i))idsIn.push(i)}
 const team=idsIn.map((i,slot)=>{
  const [,k,d,a,dmg,taken]=g.board[slot];
  let h=g.h;
  if(slot>0)do{h=heroes[random(heroes.length)]}while(used.has(h));
  used.add(h);
  return {i,k,d,a,h,dmg,taken,penta:k>=17&&random(18)===0?1:0,aug:slot?[...new Set(Array.from({length:4},()=>ids[random(ids.length)]))]:g.aug};
 });
 const max=Object.fromEntries(['dmg','k','d','taken'].map(key=>[key,Math.max(...team.map(p=>p[key]))]));
 const vs=[1,2,3,4].filter(i=>!idsIn.includes(i)&&random(100)<6);
 return {t:g.t,w:g.w,sec:g.sec,team,max,vs};
});
const squadDemo=JSON.stringify({kind:'squad',demo:true,source:'模拟',scanned:1000,roster,games:squadGames,notes:[]});
fs.writeFileSync('squadDemo.json',squadDemo);
