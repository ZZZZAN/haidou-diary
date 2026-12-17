const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
const page=await browser.newPage({viewport:{width:390,height:844}})
const errors=[]
page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
page.setDefaultTimeout(3000)
const file=process.argv[2]||'../outputs/海斗报告示例.html'
await page.goto(pathToFileURL(file).href+'?view=stats')
console.log((await page.locator('body').innerText()).slice(0,600))
if(errors.length)throw Error('render failed')
assert(await page.evaluate(()=>{
  const original=calculateHexMayhemGameScore, inputs=[]
  calculateHexMayhemGameScore=(game,id)=>{inputs.unshift(game);return original(game,id)}
  const points=scoreGames(G)
  calculateHexMayhemGameScore=original
  return (calculateHexMayhemScore(inputs,'0')?.score??null)===(points.at(-1)?.score??null)
}))
assert(await page.evaluate(()=>{
  const left=[100,9,3,1,4000,5000], ally=[100,9,5,0,1000,6000],enemy=[200,22,10,0,9000,9000]
  const board=[left,enemy,ally,ally,ally,ally,enemy,enemy,enemy,enemy]
  const none=board.map(p=>[p[0],0,0,0,0,0])
  const result=teamSummary([{board,penta:2},{board:none,penta:0},{board:null,penta:1}])
  return result.eligible===2 && result.stats.map(r=>r.rows.length).join()==='1,1,0,0' &&
    result.stats[1].ties===1 && result.stats[0].ties===0 && result.penta.total===3 && result.penta.rows.length===2
}))
for(const m of [30,50]){
 await page.locator('[data-min="'+m+'"]').click()
 assert(await page.evaluate(min=>[...document.querySelectorAll('#boards .row small')].every(el=>parseInt(el.textContent.split('·')[1])>=min),m))
}
await page.evaluate(()=>{document.querySelector('[data-min="'+initialMin+'"]').click();window.scrollTo({top:0,behavior:'instant'})})
await page.screenshot({path:'mobile.png'})
for(const width of [320,390,1280]){
 await page.setViewportSize({width,height:850})
 assert.equal(await page.locator('[data-t]').count(),0)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
 assert.equal(await page.locator('html').getAttribute('data-theme'),'snow')
}
await page.screenshot({path:'desktop.png'})
await page.click('#rateBtn')
await page.locator('#scrub').press('Home')
assert((await page.locator('#point').innerText()).includes('近 1 局'))
if(await page.isEnabled('#scoreBtn'))await page.click('#scoreBtn')
await page.locator('#filter').selectOption({index:1})
const download=page.waitForEvent('download')
await page.click('#anon')
await (await download).saveAs('anon.html')
const name=await page.evaluate(()=>D.player)
assert(!fs.readFileSync('anon.html','utf8').includes(name))
await page.goto(pathToFileURL('anon.html').href+'?view=stats')
assert.equal(await page.locator('.name').innerText(),'匿名召唤师')
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await browser.close()}
})()
