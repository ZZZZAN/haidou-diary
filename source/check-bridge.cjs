const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const file of process.argv.length>2?process.argv.slice(2):['../outputs/海斗报告示例.html','local-test.html']){
   const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',hasTouch:true,acceptDownloads:true})
   p.setDefaultTimeout(3500)
   const errors=[]
   p.on('pageerror',e=>{console.log(e.stack.slice(0,280));errors.push(e.message)})
   await p.goto(pathToFileURL(file).href)
   const root=s=>p.locator('#journal').locator(s)
   assert.equal(await p.locator('[data-t]').count(),0)
   const s=await p.evaluate(()=>D.season)
   if(!s?.n){console.log('No current-year rows');continue}
   const old=!s.events.some(g=>g.lineup)
   if(!old){
    const check=await p.evaluate(()=>{
     const heroes=Object.keys(N.heroes)
     for(const id of heroes.map(Number)){
      const root=document.getElementById('statHero')
      root.value=String(id);root.oninput()
      root.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
      const item=bridge.current()
      if(item.id!==id)return 'id mismatch '+id
      const games=D.season.events
      if(item.n!==games.filter(g=>g.lineup.includes(id,1)).length)return 'encounters '+id
      for(let i=0;i<3;i++){
       const selected=games.filter(g=>g.lineup.slice([0,1,5][i],[1,5,10][i]).includes(id))
       if(item.sides[i].length!==selected.length||item.w[i]!==selected.filter(g=>g.w).length)return 'sides '+id
      }
     }
     return heroes.length
    })
    assert.equal(check,173)
    console.log('PASS: all 173 hero totals, all sides, wins and deduplication')
   }
   await root('#mute').click();await root('#index').click();await root('nav button').filter({hasText:'桥上相遇'}).click()
   const input=root('#diaryHero')
   const select=async (text,id,click=false)=>{
    await input.fill(text)
    if(click)await root('#diaryHeroList [role=option]').first().tap()
    else await input.press('Enter')
    assert.equal(await p.evaluate(()=>bridge.current().id),id)
    if(old&&![17,22,48].includes(id)){
     assert.equal(await root('#bridgeDiary .bridgeCard').count(),0)
     assert(await root('#bridgeDiary .bridgeEmpty').isVisible());return
    }
    const actual=await root('#bridgeDiary .bridgeCard').allInnerTexts()
    const counts=[]
    for(let i of [1,2]){
     const matches=s.events.filter(g=>old?g.picks.some(x=>x.h===id&&x.side===i):g.lineup.slice(i===1?1:5,i===1?5:10).includes(id))
     const wins=matches.filter(g=>g.w).length,n=matches.length
     counts.push([n,wins])
     assert(actual[i-1].includes('· '+n+' 局'))
     assert(actual[i-1].includes(n?(100*wins/n).toFixed(1)+'%':'—'))
     if(n)assert(actual[i-1].includes(wins+' 胜 '+(n-wins)+' 负'))
    }
    console.log(id,counts)
   }
   await select('hb',22);await select('提莫',17,true);await select('巨魔',48)
   await select('亚索',157)
   await input.fill('zzzzzz')
   assert(await root('#diaryHeroList .bridgeEmpty').isVisible());await input.press('Escape')
   await select(old?'寒冰':'光辉',old?22:99)
   await p.evaluate(()=>document.fonts.ready)
   const tag=old?'old':s.n===186?'demo':'test'
   for(const width of [1366,390,320]){
    await p.setViewportSize({width,height:width===1366?768:width===390?844:660})
    await p.evaluate(()=>scrollTo(0,0))
    await p.screenshot({path:'bridge-'+tag+'-'+width+'.png',fullPage:true})
    assert(await p.evaluate(()=>{const node=document.getElementById('journal').shadowRoot.querySelector('#bridgeDiary');return node.scrollWidth<=node.clientWidth+1}))
   }
   await root('#guests .more').click()
   assert(await p.locator('#statHero').isVisible())
   await p.locator('#statHero').fill('TM');await p.locator('#statHero').press('ArrowDown');await p.locator('#statHero').press('ArrowUp')
   await p.locator('#statHero').fill('提莫')
   await p.locator('#statHeroList [role=option]').first().tap()
   assert.equal(await p.evaluate(()=>bridge.current().id),17)
   for(const width of [320,390,1366]){
    await p.setViewportSize({width,height:800})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.locator('#bridgeStats').screenshot({path:'stats-'+tag+'-'+width+'.png'})
   }
   await p.locator('#backBook').click()
   assert(await root('#guests').isVisible())
   assert((await root('#guests .bridgeName').innerText()).includes('提莫'))
   await root('.readStats').click()
   await p.locator('#quickChapter').click()
   assert(await p.locator('#season').isVisible())
   const request=p.waitForEvent('download');await p.locator('#anon').click()
   const dl=await request;await dl.saveAs('bridge-share.html')
   await p.goto(pathToFileURL('bridge-share.html').href)
   assert.equal(await p.evaluate(()=>D.season.n),s.n)
   assert(await root('#start').isVisible())
   assert.deepEqual(errors,[])
   console.log('PASS',file,'touch, search, rates, copy')
   await p.close()
  }
 }finally{await browser.close()}
})()
