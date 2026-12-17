const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('assert'),sharp=require('sharp'),{PDFDocument}=require('pdf-lib')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 for(const [i,file] of (process.argv.length>2?process.argv.slice(2):['../outputs/海斗报告示例.html','../outputs/多人开黑报告示例.html','sparse.html']).entries()){
  const p=await browser.newPage({viewport:{width:1280,height:780},acceptDownloads:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(6500)
  p.on('pageerror',e=>console.log('page error',e.stack.slice(0,310)))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,270))})
  await p.addInitScript(()=>{
   const fn=CanvasRenderingContext2D.prototype.fillText
   window.drawn=new Set()
   CanvasRenderingContext2D.prototype.fillText=function(v,...a){window.drawn.add(String(v));return fn.call(this,v,...a)}
  })
  await p.goto(pathToFileURL(file).href+'?view=stats')
  const squad=await p.evaluate(()=>D.kind==='squad')
  console.log('test',i,squad,await p.evaluate(()=>G.length))
  assert(!await p.locator('#print').count())
  const prefix='test-out'+i
  async function get(id,base){
   const download=p.waitForEvent('download',{timeout:150000})
   await p.locator('#export'+id).click()
   const d=await Promise.race([download,p.waitForSelector('#fileStatus:not(:empty)',{timeout:150000}).then(async()=>{if((await p.locator('#fileStatus').innerText()).includes('失败'))throw Error('failed');return download})])
   let path=base+'.'+d.suggestedFilename().split('.').pop()
   await d.saveAs(path)
   const size=fs.statSync(path).size
   if(path.endsWith('.pdf')){
    const doc=await PDFDocument.load(fs.readFileSync(path))
    console.log(path,size,doc.getPageCount(),'pages')
    assert(doc.getPageCount()>=3)
   }else if(path.endsWith('.png')){
    const {width,height}=await sharp(path).metadata()
    console.log(path,size,width,height)
    assert(width>=1000&&height>=4000)
    await sharp(path).resize(420).toFile(base+'-small.png')
   }else{assert(path.endsWith('.zip'));console.log(path,size)}
   await p.waitForSelector('#exportProgress',{state:'detached'})
  }
  await get('Pdf',prefix)
  await get('Png',prefix)
  const ok=await p.evaluate(()=>{
    const names=(D.kind==='squad'?D.roster.slice(1):G.flatMap(g=>g.mates)).map(x=>x.split('#')[0])
    return {noTeammates:!names.some(x=>x.length>2&&drawn.has(x)&&!/^队友 /.test(x)),bad:[...drawn].filter(x=>/undefined|NaN|\\bnull\\b/.test(x)).slice(0,2),owner:drawn.has((D.kind==='squad'?D.roster[0]+' 的小队':D.player).split('#')[0]),titles:[...drawn].filter(x=>x.includes('局海斗'))}
  })
  console.log(ok);assert(ok.noTeammates);assert(!ok.bad.length)
  await p.setViewportSize({width:340,height:750})
  await p.locator('#files').screenshot({path:prefix+'-ui.png'})
  assert(await p.evaluate(()=>document.getElementById('files').scrollWidth<=document.getElementById('files').clientWidth+2))
  if(process.env.STRESS){
   await p.check('#allGames');await p.check('#hideSelf')
   await p.evaluate(()=>drawn.clear())
   await p.click('#exportPdf');await p.click('#exportProgress button');await p.waitForSelector('#exportProgress',{state:'detached'})
   assert((await p.locator('#fileStatus').innerText()).includes('取消'))
   await get('Pdf',prefix+'-all')
   await get('Png',prefix+'-all')
   assert(await p.evaluate(()=>drawn.has(D.kind==='squad'?'本人 的小队':'本人')))
  }
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
