// Run from source root with Edge + Playwright to regenerate the embedded backgrounds.
const {chromium}=require('playwright'),fs=require('fs')
const uri=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync('v2/'+file).toString('base64')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await b.newPage({viewport:{width:360,height:566},deviceScaleFactor:2})
  for(let group of [false,true]){
   await page.setContent(`<!doctype html><meta charset="utf-8"><style>
   @font-face{font-family:Fun;src:url(${uri('fun.ttf','font/ttf')})}
   *{box-sizing:border-box}body{margin:0;overflow:hidden;font-family:Fun;color:#283f62;text-align:center;background:linear-gradient(#e0f4ff66,#ffffff0f),url(${uri('sky.svg','image/svg+xml')}) 67% center/auto 100%;height:566px}
   .brand{display:flex;align-items:center;justify-content:center;gap:10px;font-size:15px;letter-spacing:2px;padding-top:44px}.brand:before,.brand:after{content:"";width:25px;height:2px;background:#5e87a4}
   h1{font-size:73px;line-height:1;letter-spacing:-3px;transform:rotate(-5deg);margin:23px 0 0;font-weight:400;-webkit-text-stroke:7px white;paint-order:stroke fill;filter:drop-shadow(0 6px 0 #41699530)}
   h1 span{color:#f36956}.line{width:220px;height:20px;transform:rotate(-4deg);margin:-3px auto 0}
   .poro{position:absolute;width:${group?215:248}px;bottom:98px;right:${group?27:55}px;filter:drop-shadow(0px 8px 0 #32476622)}.small{position:absolute;width:145px;bottom:94px;left:17px;transform:scaleX(-1) rotate(10deg);filter:drop-shadow(0px 5px 0 #32476622)}
   .shadow{position:absolute;inset:auto 32px 94px;height:46px;background:#c4dff4;border-radius:50%;box-shadow:0 0 0 11px #ffffffba}
   .bubble{display:inline-block;position:relative;top:23px;font-size:17px;padding:9px 17px;background:#fffef6;border:2px solid #293e5c;border-radius:32px;transform:rotate(4deg)}
   .bubble:after{content:'';position:absolute;bottom:-8px;left:43%;height:12px;width:12px;background:#fffef6;transform:rotate(45deg);border:solid #293e5c;border-width:0 2px 2px 0}
   footer{position:absolute;bottom:26px;font:bold 11px 'Segoe UI';letter-spacing:3px;left:0;right:0;color:#486181}
   i{display:block;width:31px;height:37px;background:#ffb643;clip-path:polygon(50% 0,64% 37%,100% 50%,64% 63%,50% 100%,36% 63%,0 50%,36% 37%);position:absolute;left:32px;top:271px}
   i+i{left:56px;top:253px;width:17px;height:22px}i+i+i{left:307px;top:349px;width:26px;height:30px}
   </style>
   <div class="brand">海斗手记 2.0</div>
   <h1>${group?'开黑':'魄罗'}<span>日记</span></h1>
   <div class="line"><svg viewBox="0 0 375 26"><path d="M3 20Q125 -4 369 13Q190 8 246 23Q167 10 3 20" fill="#ffb34c"/></svg></div>
   <div class="bubble">${group?'人齐啦，开一把！':'喂，饼干带了吗？'} <span style="color:#ef6252">♥</span></div>
   <div class="shadow"></div><img class="poro" src="${uri('fluff.svg','image/svg+xml')}">${group?'<img class="small" src="'+uri('fluff.svg','image/svg+xml')+'">':''}
   <i></i><i></i><i></i><footer>ARAM　·　MAYHEM</footer>`)
   await page.evaluate(()=>document.fonts.ready)
   await page.screenshot({path:'v2/'+(group?'multi':'solo')+'.png'})
  }
  await page.setViewportSize({width:128,height:128})
  await page.setContent('<style>body{margin:0;display:grid;place-items:center;height:100vh}img{width:126px}</style><img src="'+uri('fluff.svg','image/svg+xml')+'">')
  const png=await page.screenshot({omitBackground:true})
  const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4)
  header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18)
  fs.writeFileSync('v2/diary.ico',Buffer.concat([header,png]))
 }finally{await b.close()}
})()
