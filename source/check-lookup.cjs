const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1152,height:945},reducedMotion:'reduce'})
 p.setDefaultTimeout(5500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,320))})
 await p.addInitScript(()=>{
  const old=CanvasRenderingContext2D.prototype.fillText
  window.labels=new Set()
  CanvasRenderingContext2D.prototype.fillText=function(s,...rest){labels.add(s);return old.call(this,s,...rest)}
 })
 await p.goto(pathToFileURL(process.argv[2]||'../outputs/海斗报告示例.html').href+'?view=stats')
 assert.deepStrictEqual(errors,[])
 async function verify(a,h){
  const e=await p.evaluate(({a,h})=>{
   const list=G.filter(g=>(!a||g.aug.map(String).includes(a))&&(!h||String(g.h)===h))
   const wins=list.filter(g=>g.w).length
   const wrong=[...document.querySelectorAll('.tierList button')].filter(b=>{
    const rows=list.filter(g=>a?String(g.h)===b.dataset.h:g.aug.map(String).includes(b.dataset.a))
    const w=rows.filter(g=>g.w).length
    return b.querySelector('small').textContent!==rows.length+' 局 · '+w+' 胜 '+(rows.length-w)+' 负'||!b.querySelector('b').textContent.includes(pct(w,rows.length))
   })
   return [wrong.length,[String(list.length),wins+' / '+(list.length-wins),pct(wins,list.length)],[...document.querySelectorAll('.tierNumbers b')].map(x=>x.textContent)]
  },{a,h})
  assert.equal(e[0],0);assert.deepEqual(e[1],e[2]);console.log(a,h,e[2])
 }
 const first=p.locator('[data-tier-pick]').first(),id=await first.getAttribute('data-tier-pick')
 await first.click()
 await verify(id,null)
 await p.locator('#tierLookup').screenshot({path:'lookup-demo.png'})
 await p.click('[data-order="rate"]')
 const row=p.locator('.tierList button').first(),hero=await row.getAttribute('data-h')
 await row.click()
 await verify(id,hero)
 await p.click('#tier-data summary');await p.waitForSelector('#tier-data .review')
 await p.click('#tier-reset')
 const search=async(k,text)=>{const f=p.locator('#tier-'+k);await f.click();await f.fill(text);await f.press('Enter')}
 await search('a','dfs')
 await verify('2087',null)
 await search('h','寒冰')
 await verify('2087','22')
 await p.click('#tier-reset');await search('h','hb')
 await verify(null,'22')
 await p.setViewportSize({width:340,height:820})
 await p.locator('#tierLookup').screenshot({path:'lookup-mobile.png'})
 await p.click('#tier-a');await p.fill('#tier-a','大法师')
 await p.click('#tier-list-a [role=option] >> nth=0')
 await verify('2087','22')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#tiers').scrollWidth<=document.querySelector('#tiers').clientWidth+1))
 const download=p.waitForEvent('download',{timeout:25000})
 await p.click('#exportPdf')
 await (await download).saveAs('lookup-test.pdf')
 assert(await p.evaluate(()=>[...labels].some(s=>String(s).includes('大法师')&&String(s).includes('×'))))
 assert.deepEqual(errors,[])
 console.log('PASS: distribution, simultaneous filters, Chinese & initials, lookup PDF')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,620));process.exitCode=1})
