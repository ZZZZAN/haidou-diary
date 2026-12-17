const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  const file=process.argv[2]||'../outputs/多人开黑报告示例.html'
  const load=async f=>{await page.goto(pathToFileURL(f).href+'?view=stats');assert.deepEqual(errors,[])}
  await load(file)
  const data=await page.evaluate(()=>JSON.parse(document.querySelector('#data').textContent))
  const verifyWidth=async width=>{
   await page.setViewportSize({width,height:930})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('section,article')].every(el=>el.scrollWidth<=el.clientWidth+1)))
  }
  if(data.demo)await page.screenshot({path:'multi-mobile.png'})
  for(const n of [2,3,4,5]){
   await page.click(`[data-size="${n}"]`)
   const indices=await page.evaluate(()=>selected)
   assert.equal(indices.length,n)
   const expected=data.games.filter(g=>indices.every(i=>g.team.some(p=>p.i===i))).sort((a,b)=>b.t-a.t)
   assert.equal(+await page.textContent('#joint'),expected.length)
   assert.equal(await page.locator('#cards article').count(),n)
   const wins=expected.filter(g=>g.w).length
   assert.equal(await page.textContent('.stats b'),(100*wins/expected.length).toFixed(1)+'%')
   const leads=indices.flatMap(i=>['dmg','taken','k','d'].map(k=>expected.filter(g=>g.team.find(p=>p.i===i)[k]===g.max[k]&&g.max[k]>0).length))
   assert.deepEqual((await page.locator('.leaders strong').allTextContents()).map(Number),leads)
   await page.locator('.game summary').first().click()
   assert.equal(await page.locator('.game[open] .match').count(),n)
   if(expected.length>10){await page.click('#more');assert.equal(await page.locator('.game').count(),Math.min(expected.length,30))}
   for(const width of [320,390,768,1280])await verifyWidth(width)
   console.log('PASS members / matches / wins',n,expected.length,wins)
  }
  if(data.demo)await page.locator('#compare').screenshot({path:'multi-chart.png'})
  await page.click('#ranking summary')
  await page.selectOption('#size','3')
  await page.selectOption('#min','10')
  await page.selectOption('#sortBy','rate')
  const top=await page.locator('#results button').first().getAttribute('data-group')
  assert(await page.evaluate(()=>[...document.querySelectorAll('#results button')].every(b=>matches(b.dataset.group.split(',').map(Number)).length>=10)))
  await verifyWidth(320)
  await page.locator('#results button').first().click()
  assert.equal(await page.evaluate(()=>selected.join()),top)
  await page.click('[data-size="5"]')
  assert.equal(await page.locator('[data-t]').count(),0)
  assert.equal(await page.getAttribute('html','data-theme'),'snow')
  const ids=await page.evaluate(()=>selected)
  await page.click('#reset')
  assert.equal(await page.locator('#joint').count(),0)
  assert(await page.isDisabled('#anon'))
  for(const i of ids.slice(1)){
   await page.fill('#search',data.roster[i])
   assert(await page.isEnabled(`[data-add="${i}"]`))
   await page.click(`[data-add="${i}"]`)
  }
  assert.deepEqual(await page.evaluate(()=>selected),ids)
  await page.click(`[data-remove="${ids[4]}"]`)
  assert.equal(await page.locator('#cards article').count(),4)
  const chosen=await page.evaluate(()=>selected)
  const originalCount=await page.textContent('#joint')
  for(const action of ['save','anon']){
   const event=page.waitForEvent('download')
   await page.click('#'+action)
   const download=await event
   const out=await download.path()
   const raw=fs.readFileSync(out,'utf8')
   const data2=JSON.parse(raw.split('id="data">')[1].split('</script>')[0])
   assert.equal(data2.games.length,+originalCount)
   assert(data2.fixed&&data2.roster.length===4&&data2.games.every(g=>!g.vs&&g.team.length===4&&g.team.every((p,i)=>p.i===i)))
   assert(data.roster.every((s,i)=>action==='save'&&chosen.includes(i)||!raw.includes(s)))
   if(action==='save')assert.deepEqual(data2.roster,chosen.map(i=>data.roster[i]))
   await download.saveAs('squad-share-test.html')
   await load('squad-share-test.html')
   assert.equal(await page.locator('#picker').count(),0)
   assert.equal(await page.textContent('#joint'),originalCount)
   await verifyWidth(320)
   await load(file)
   await page.click(`[data-size="5"]`)
   await page.click(`[data-remove="${ids[4]}"]`)
  }
  console.log('PASS: snow, selection, filter, breakdown, reloaded named + anonymous subset exports')
 }finally{await browser.close()}
})()
