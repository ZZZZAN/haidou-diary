// Offline report compositor. Draw only whitelisted fields. No page capture or network requests.
;(()=>{
 const el=id=>document.getElementById(id),q=s=>document.querySelector(s)
 const ink='#243e60',sub='#59708a',teal='#107471',red='#b74b44',ice='#e3f4fa',peach='#ffeddb',white='#fff'
 const heroName=id=>N.heroes[id]||'英雄 '+id,augName=id=>N.augments[id]?.[0]||'强化 '+id
 const picks=g=>(g.aug||[]).map(augName).join('  ·  ')||'无强化记录'
 const nameOf=(v,j)=>j?(el('hideExport').checked?'队友 '+pad(j):String(v).split('#')[0]):(el('hideSelf').checked?'本人':String(v).split('#')[0])
 const W=900,B=1273
 function plan(){
  const sheets=[],images=new Map(),ready=[]
  let c
  const full=el('allGames').checked
  function page(title,tag,draw){sheets.push({title,tag,draw})}
  function box(x,y,w,h,fill=white,r=24){
   c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function text(str,x,y,size=24,color=ink,max=790,align='left',weight=600,font=''){
   c.font=weight+' '+size+'px '+font+'"Microsoft YaHei","PingFang SC",sans-serif'
   c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y,max)
  }
  function big(str,x,y,size=42,max=740,color=ink){text(str,x,y,size,color,max,'left',400,'Fun,')}
  function right(str,x,y,size=23,color=sub,max=315){text(str,x,y,size,color,max,'right')}
  function cut(src,x,y,w,h=w,r=14){
   if(!src)return
   if(!images.has(src)){
    const im=new Image();im.src=src;images.set(src,im)
    ready.push(im.decode().catch(()=>{}))
   }
   const im=images.get(src)
   if(src===fluff){
    if(im.complete&&im.naturalWidth)c.drawImage(im,x,y,w,h)
    return
   }
   if(!im.naturalWidth)return
   const s=Math.max(w/im.naturalWidth,h/im.naturalHeight),a=w/s,b=h/s
   c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip()
   c.drawImage(im,(im.naturalWidth-a)/2,(im.naturalHeight-b)/2,a,b,x,y,w,h);c.restore()
  }
  function stats(y,items,x=46,width=808){
   let d=width/items.length
   items.forEach(([k,v],i)=>{
    let center=x+d*(i+.5)
    text(v,center,y,36,ink,d-22,'center',700,'Round,')
    text(k,center,y+42,21,sub,d-16,'center',400)
   })
  }
  function heading(str,y,note=''){
   box(48,y-14,8,30,'#ff946e',4);text(str,70,y,28,ink,455)
   right(note,847,y,20,sub,320)
  }
  function lines(list,x,y,w,step,isHex=false){
   if(!list.length)text('暂无符合条件的记录',x,y,22,sub,w)
   list.forEach((a,i)=>{
    const t=y+step*i
    cut(isHex?gem(a.id):icon(a.id),x,t-22,44,44,12)
    text((isHex?augName:heroName)(a.id),x+56,t,22,ink,w-196)
    right(a.n+' 局'+(a.w==null?'':' · '+pct(a.w,a.n)),x+w,t,20,teal,132)
   })
  }
  function log(g,y,title,val){
   box(46,y,808,91)
   cut(icon(g.h),64,y+14,63,63,17)
   text(title,144,y+29,22,teal,188);text(heroName(g.h),345,y+29,23,ink,165)
   right(val,832,y+29,23,g.w?teal:red,307)
   text(picks(g),144,y+64,20,sub,686,'left',400)
  }
  function cover(owner,list,caption,chart,values){
   page(group?'开黑日记':'魄罗日记',list.length+' 局海斗',()=>{
    box(46,186,808,288,ink,34)
    cut(fluff,568,207,276,237,0)
    text(caption,84,246,24,'#b6eef1',496)
    big(owner,82,329,64,500,white)
    text(day(list[0])+'   —   '+day(list.at(-1)),85,416,24,'#ffe0bf',490)
    box(46,497,808,247)
    stats(551,values.slice(0,3));box(77,621,746,2,ice)
    stats(664,values.slice(3))
    chart()
   })
  }
  @@CONTENT@@
  async function render(ctx,i,y,scale){
   c=ctx
   function paint(){
    c.save();c.setTransform(scale,0,0,scale,0,y)
    const a=sheets[i],bg=c.createLinearGradient(0,0,820,B)
    bg.addColorStop(0,'#d9eefb');bg.addColorStop(.54,'#f1f8fb');bg.addColorStop(1,'#ffeedd')
    c.fillStyle=bg;c.fillRect(0,0,W,B+1)
    text('海斗手记   /   '+(group?'多人开黑':'个人报告')+(D.demo?'   ·   模拟示例':''),49,55,22,teal,620)
    right(pad(i+1)+'    /    '+pad(sheets.length),849,55,22)
    big(a.title,46,126,54,530);right(a.tag,848,130,21,sub,260)
    a.draw()
    box(48,1211,804,2,'#d3dfe5')
    text('ARAM   /   MAYHEM      +      海斗手记',49,1240,18,sub,455)
    right('初雪     ·     '+pad(i+1),849,1240,18)
    c.restore()
   }
   paint()
   if(ready.length){await Promise.all(ready.splice(0));paint()}
  }
  return {count:sheets.length,render}
 }
 // Image-only A4 pages keep the same fonts and layout across PDF viewers.
 function pdf(files){
  const parts=[],offset=[0],count=files.length
  let size=0
  function write(v){parts.push(v);size+=typeof v==='string'?v.length:v.size}
  function object(i,body,data){
   offset[i]=size
   write(i+' 0 obj\n<< '+body+(data?' /Length '+(data.size||data.length):'')+' >>\n')
   if(data){write('stream\n');write(data);write('\nendstream\n')}
   write('endobj\n')
  }
  write('%PDF-1.4\n')
  object(1,'/Type /Catalog /Pages 2 0 R')
  object(2,'/Type /Pages /Count '+count+' /Kids ['+files.map((_,i)=>(i*3+3)+' 0 R').join(' ')+']')
  files.forEach(({file,w,h},i)=>{
   const id=i*3+3
   object(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R')
   object(id+1,'/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',file)
   object(id+2,'','q 595.28 0 0 841.89 0 0 cm /Im Do Q')
  })
  const xref=size
  write('xref\n0 '+offset.length+'\n0000000000 65535 f \n')
  offset.slice(1).forEach(x=>write(String(x).padStart(10,'0')+' 00000 n \n'))
  write('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
  return new Blob(parts,{type:'application/pdf'})
 }
 // PNG is compressed already. Store it unchanged in a ZIP for long histories.
 async function zip(files,check){
  const tbl=Array.from({length:256},(_,v)=>{for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);return v})
  const u16=v=>[v&255,(v>>>8)&255],u32=v=>[...u16(v),...u16(v>>>16)]
  let offset=0,length=0
  const out=[],dir=[],n=files.length
  for(const [i,{file}] of files.entries()){
   check()
   let crc=0xffffffff
   for(const b of new Uint8Array(await file.arrayBuffer()))crc=tbl[(crc^b)&255]^(crc>>>8)
   const name=new TextEncoder().encode('page-'+String(i+1).padStart(3,'0')+'.png')
   const meta=[20,0,0,0,0,0,0,0,33,0,...u32(crc^0xffffffff),...u32(file.size),...u32(file.size),...u16(name.length),0,0]
   const header=new Uint8Array([80,75,3,4,...meta,...name])
   const entry=new Uint8Array([80,75,1,2,20,0,...meta,...new Array(10).fill(0),...u32(offset),...name])
   out.push(header,file);dir.push(entry);length+=entry.length;offset+=header.length+file.size
  }
  return new Blob([...out,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(length),...u32(offset),0,0])],{type:'application/zip'})
 }
 async function save(isPdf){
  if(el('exportProgress'))return
  const dlg=document.createElement('dialog'),canvas=document.createElement('canvas'),status=el('fileStatus')
  let stopped=false
  const check=()=>{if(stopped)throw Error('cancel')}
  dlg.id='exportProgress';dlg.innerHTML='<div role="status">正在整理这份手记…</div><button>取消生成</button>'
  dlg.oncancel=e=>{e.preventDefault();stopped=true}
  dlg.lastChild.onclick=()=>{stopped=true;dlg.firstChild.textContent='正在取消…'}
  status.textContent='';document.body.append(dlg)
  try{
   dlg.showModal()
   await document.fonts.ready
   const {render,count}=plan(),files=[]
   const mobile=/Android|iPhone|iPad/i.test(navigator.userAgent)||navigator.maxTouchPoints>1
   const scale=isPdf?2:(mobile?1.2:1.5),h=Math.ceil(B*scale),w=W*scale,chunk=isPdf?1:8
   for(let i=0;i<count;i+=chunk){
    check()
    const span=Math.min(chunk,count-i)
    canvas.width=w;canvas.height=span*h
    const ctx=canvas.getContext('2d',{alpha:false})
    for(let j=0;j<span;j++){
     dlg.firstChild.textContent='正在绘制第 '+(i+j+1)+' / '+count+' 页'
     await new Promise(done=>setTimeout(done,8));check()
     await render(ctx,i+j,j*h,scale)
    }
    check()
    const file=await new Promise(done=>canvas.toBlob(done,isPdf?'image/jpeg':'image/png',.95))
    if(!file||file.size<1000)throw Error('canvas')
    files.push({file,w,h:canvas.height})
    canvas.width=canvas.height=1
   }
   dlg.firstChild.textContent='正在整理下载文件…'
   const multi=files.length>1,blob=isPdf?pdf(files):multi?await zip(files,check):files[0].file
   check()
   const a=document.createElement('a'),url=URL.createObjectURL(blob)
   a.href=url;a.download=(group?'海斗手记-开黑':'海斗手记-个人')+(D.demo?'-示例':'')+'-'+day(group?rows[0]:G.at(-1))+(isPdf?'.pdf':multi?'.zip':'.png')
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
   status.textContent='已生成 '+(isPdf?count+' 页 PDF':multi?files.length+' 张 PNG，已打包为 ZIP':'一张 PNG 长图')+'，请查看浏览器下载记录。'
  }catch(e){
   status.textContent=stopped?'已取消生成。':'生成失败，请用最新版 Edge 或 Chrome 打开，或减少逐局记录后重试。'
   if(!stopped)console.error(e)
  }finally{canvas.width=canvas.height=1;dlg.remove()}
 }
 el('exportPdf').onclick=()=>save(true)
 el('exportPng').onclick=()=>save(false)
})()

