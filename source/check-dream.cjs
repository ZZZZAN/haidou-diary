const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs')
const N=require('./names.json'),dictionary=require('./initials.json'),aliases=require('./aliases.json')
const pool=Object.values(dictionary).join('')
for(const s of [...Object.values(N.heroes),...Object.values(N.augments).map(x=>x[0]),...Object.values(aliases)]){
 for(const c of s)if(/\p{Script=Han}/u.test(c))assert(pool.includes(c),c)
}
assert.equal(new Set(pool).size,pool.length)
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:390,height:870},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const go=async file=>{
  await page.goto(pathToFileURL(file).href+'?view=stats')
  assert.deepEqual(errors,[])
  await page.addStyleTag({content:'html{scroll-behavior:auto!important}'})
 }
 const file=process.argv[2]||'../outputs/海斗报告示例.html'
 await go(file)
 const games=await page.evaluate(()=>D.games)
 await page.locator('a[href="#dream"]').tap()
 const h=page.locator('#wish-h'),a=page.locator('#wish-a'),count=page.locator('#wishCount')
 const enter=async(field,term,expected)=>{
  await field.fill(term);await field.press('Enter')
  if(field===h)assert.equal(await field.inputValue(),expected)
  else{
   assert.equal(await a.inputValue(),'')
   assert.equal(await page.locator('[data-remove-wish]').last().getAttribute('aria-label'),'移除'+expected)
  }
 }
 const picks=page.locator('[data-remove-wish]')
 async function verify(hero,...hexes){
  const rows=games.filter(g=>(!hero||+g.h===+hero)&&hexes.every(id=>g.aug.map(String).includes(String(id))))
  const countText=await count.innerText()
  const heroRows=games.filter(g=>!hero||g.h==hero)
  assert.equal(countText,hexes.length&&heroRows.length&&!heroRows.some(g=>g.aug.length)?'—':String(rows.length))
  const wins=rows.filter(g=>g.w).length
  assert.equal(await page.locator('#wishResult .stats b').last().innerText(),rows.length?(100*wins/rows.length).toFixed(1)+'%':'—')
  if(rows.length){
   await page.locator('#wishGames summary').tap()
   await page.waitForSelector('#wishGames .row',{state:'attached'})
   assert.equal(await page.locator('#wishGames .row').count(),rows.length)
   assert.equal(await page.locator('#wishGames mark').count(),rows.length*hexes.length)
   assert.equal(await page.locator('#wishResult .stats b').nth(1).innerText(),wins+' / '+(rows.length-wins))
   await page.locator('#wishGames summary').tap()
  }else assert.equal(await page.locator('#wishGames summary').count(),0)
 }
 await h.tap()
 await page.locator('[data-wish="48:2129"]').tap()
 assert.equal(await h.inputValue(),'特朗德尔')
 await page.locator('#wishClearAll').tap()
 await enter(h,'HB','艾希')
 await enter(a,'dfs','大法师')
 await verify(22,2087)
 await enter(h,'寒冰','艾希')
 await enter(h,'ＡＸ','艾希')
 await h.fill('巨魔')
 await page.locator('#wishOpt0').tap()
 assert.equal(await h.inputValue(),'特朗德尔')
 await page.locator('[data-remove-wish="2087"]').tap()
 await enter(a,'DXZJ','地形专家')
 await verify(48,2129)
 await h.fill('TM')
 assert(await page.locator('#wishList').getByText('塔姆',{exact:false}).count()>0)
 await page.locator('#wishList [role=option]').filter({hasText:'提莫'}).first().tap()
 assert.equal(await h.inputValue(),'提莫')
 await enter(a,'珠光护手','珠光护手')
 await enter(a,'zzjxy','战争交响乐')
 await enter(a,'dcsj','多重射击')
 await enter(h,'小法','维迦')
 await enter(h,'EZ','伊泽瑞尔')
 await page.locator('#wishClearAll').tap()
 await enter(a,'zghs','珠光护手')
 await a.fill('notfoundzzz')
 assert.equal(await page.locator('#wishList [role=option]').count(),0)
 assert.equal(await picks.count(),1)
 await a.press('Escape')
 await page.locator('#wishReset').tap()
 assert.equal(await h.inputValue(),'')
 await h.fill('a')
 await h.press('ArrowDown')
 assert.equal(await h.getAttribute('aria-activedescendant'),'wishOpt1')
 await h.press('Enter')
 await page.locator('#wishReset').tap()
 const sample=games.find(g=>g.aug.length>=3&&N.heroes[g.h]&&g.aug.every(x=>N.augments[x]))
 if(sample){
  const ids=sample.aug.slice(0,3)
  await enter(h,N.heroes[sample.h],N.heroes[sample.h])
  for(let i=0;i<3;i++){
   const label=N.augments[ids[i]][0]
   await a.fill(label)
   const expected=games.filter(g=>g.h===sample.h&&ids.slice(0,i+1).every(id=>g.aug.includes(id))).length
   assert.equal(await page.locator('#wishOpt0 b').innerText(),expected+' 局')
   if(i===1)await page.locator('#wishOpt0').tap()
   else await a.press('Enter')
   await verify(sample.h,...ids.slice(0,i+1))
  }
  await a.fill(ids[0].toString());await a.press('Enter')
  assert.equal(await picks.count(),3)
  await a.press('Escape')
  await picks.nth(1).tap()
  await verify(sample.h,ids[0],ids[2])
  await page.locator('#wishClear-h').tap()
  await h.press('Escape')
  await verify(null,ids[0],ids[2])
 }
 for(const key of ['top','top2','top3']){
  const b=page.locator('[data-wish="'+key+'"]')
  if(!await b.count())continue
  await b.tap()
  const champ=await h.inputValue(),hero=Object.keys(N.heroes).find(k=>N.heroes[k]===champ)
  const ids=await picks.evaluateAll(elements=>elements.map(el=>el.dataset.removeWish))
  assert.equal(ids.length,Number(key.slice(3))||1)
  await verify(hero,...ids)
 }
 for(const w of [320,390,1280]){
  await page.setViewportSize({width:w,height:875})
  assert.equal(await page.locator('[data-t]').count(),0)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#dream').scrollWidth<=document.querySelector('#dream').clientWidth))
  if(w===390||w===1280){
   await page.evaluate(()=>document.getElementById('dream').scrollIntoView({block:'start',behavior:'instant'}))
   await page.locator('#out #dream').screenshot({path:'dream-'+w+'.png'})
  }
 }
 await a.fill('fs')
 await page.locator('#out #dream').screenshot({path:'dream-menu.png'})
 await a.press('Escape')
 const down=page.waitForEvent('download')
 await page.click('#anon')
 await (await down).saveAs('dream-share.html')
 await go('dream-share.html')
 await enter(h,'ax','艾希')
 await enter(a,'大法师','大法师')
 await verify(22,2087)
 await enter(a,'DXZJ','地形专家')
 await verify(22,2087,2129)
 await page.locator('#wishReset').tap()
 await enter(h,'lxa','卢锡安')
 await enter(a,'zghs','珠光护手')
 await enter(a,'bjfd','暴击飞弹')
 const picks2=await picks.evaluateAll(elements=>elements.map(el=>el.dataset.removeWish))
 await verify(236,...picks2)
 await page.locator('#wishReset').tap()
 const six=games.find(g=>new Set(g.aug).size===6)
 if(six){
   for(const id of six.aug)await enter(a,String(id),N.augments[id]?.[0]||'强化 '+id)
   await verify(null,...six.aug)
   assert(await a.isDisabled())
   await picks.first().tap()
   assert(await a.isEnabled())
 }
 assert.deepEqual(errors,[])
 await go('../outputs/多人开黑报告示例.html')
 assert.equal(await page.locator('#out #dream').count(),0)
 console.log('PASS: search, counts, details, aliases, keyboard, touch, anonymous export, personal only',games.length)
 }finally{await browser.close()}
})()
