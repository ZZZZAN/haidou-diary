const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
for(let [group,file] of (process.argv.length>2?process.argv.slice(2):['../outputs/海斗报告示例.html','../outputs/多人开黑报告示例.html']).entries()){
 const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',acceptDownloads:true})
 const errors=[]
 await p.addInitScript(()=>{window.AudioContext=class extends AudioContext{constructor(){super();window.musicTest=this}}})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push('unexpected request')})
 await p.goto(pathToFileURL(file).href)
 const q=s=>p.locator('#journal').locator(s)
 assert.equal(await p.evaluate(()=>!!window.musicTest),false)
 await p.evaluate(()=>document.fonts.ready)
 await q('#start').click()
 await p.waitForFunction(()=>window.musicTest?.state==='running')
 await q('#mute').click()
 await p.waitForFunction(()=>window.musicTest?.state==='suspended')
 await q('#index').click()
 for(let i of [1,2,0]){
  await q('[data-track="'+i+'"]').click()
  if(i)await p.waitForFunction(()=>document.querySelector('#journal').shadowRoot.querySelector('audio').currentTime>0)
  else await p.waitForFunction(()=>window.musicTest?.state==='running')
 }
 await q('#close').click()
 if(group){
  await q('.logo').click()
  for(const size of [2,3,4,5]){
   const btn=q('[data-pick="'+size+'"]');if(await btn.isDisabled())continue
   await btn.click()
   const [expected,w]=await p.evaluate(()=>[rows.length,wins(rows)])
   assert((await q('.hello h2').innerText()).includes(expected+' 局'))
   assert.equal(await q('.portrait').count(),0)
   console.log('same-side',size,expected,w)
  }
  await q('.quick .more').click();assert(await p.locator('#editor').isVisible())
  await p.click('#reset');assert(await p.isDisabled('#backBook'))
  await p.click('[data-size="3"]');await p.click('#backBook')
  assert(await q('#cover').isVisible())
  await q('#start').click()
  const alias=await p.evaluate(()=>D.roster[selected[1]])
  assert((await q('#roster').textContent()).includes(alias))
 }else{
  await q('#index').click();await q('nav [data-go="3"]').click()
  const before=await q('#dream .splash').getAttribute('src')
  await q('#dream .shuffle').click();assert.notEqual(before,await q('#dream .splash').getAttribute('src'))
  const total=await q('#dream .vals b').first().textContent()
  await q('#dream .more').click()
  console.log('combo',total,await p.locator('#wishResult').innerText())
  assert(await p.locator('#out #dream').isVisible())
  await p.click('#backBook');assert(await q('#dream').isVisible())
  await p.keyboard.press('ArrowRight')
  for(const pick of await q('#penta [data-fight]').all())await pick.click()
  assert.equal(await q('.portrait').count(),0)
 }
 await q('#index').click();await q('nav button').last().click()
 const download=p.waitForEvent('download');await q('#save').click()
 const dl=await download;await dl.saveAs('poster'+group+'.png')
 assert(fs.statSync('poster'+group+'.png').size>60000)
 await q('.readStats').click()
 await p.screenshot({path:'stats'+group+'.png'})
 await p.setViewportSize({width:360,height:800})
 await p.screenshot({path:'phoneStats'+group+'.png'})
 const save=p.waitForEvent('download');await p.locator('footer #anon').click()
 const shared=await save
 await shared.saveAs('book-share.html');await p.goto(pathToFileURL('book-share.html').href)
 assert(await q('#start').isVisible())
 if(group){assert(!await q('[data-pick]').count());assert(await p.evaluate(()=>D.fixed&&D.roster.length===3))}
 await q('#start').click();assert.deepEqual(errors,[])
 console.log('PASS sound, switching, navigation, poster, offline anonymous copy',group)
 await p.close()
}
}finally{await b.close()}
})()
