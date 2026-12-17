async function poster(){
 await document.fonts.ready
 const c=document.createElement('canvas');c.width=1080;c.height=1620
 const ctx=c.getContext('2d')
 const ice=ctx.createLinearGradient(0,0,0,c.height)
 ice.addColorStop(0,'#bde4ff');ice.addColorStop(.7,'#fdfbee');ice.addColorStop(1,'#cfeaf7')
 ctx.fillStyle=ice;ctx.fillRect(0,0,c.width,c.height)
 const rect=(x,y,w,h,r,color)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()}
 const words=(s,x,y,size,font='Fun',color='#253e60',align='center')=>{
  ctx.font=size+'px '+font;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y,y===1416?415:y===935?877:980)
 }
 for(let i=1;i<=56;i++)rect((i*489)%1080,(i*107)%1620,6+i%10,6+i%10,8,'#ffffffb3')
 rect(52,52,976,1516,51,'#fffdf7')
 words(group?'海斗手记   /   开黑日记':'海斗手记   /   魄罗日记',103,135,39,'Fun','#3e6282','left')
 words(period,976,133,32,'Round','#3e6282','right')
 const img=$('#end .splash')
 await Promise.all([img.decode(),$('#fluff').decode()])
 ctx.save();rect(96,181,888,524,24,'#d6f4fa');ctx.clip()
 ctx.drawImage(img,96,181,888,524);ctx.restore()
 words(title,93,855,Math.min(115,540/title.length),'Fun','#273c60','left')
 ctx.drawImage($('#fluff'),691,632,296,254)
 words(lastLine,100,935,36,'Fun','#4a627b','left')
 finalStats.forEach(([value,label],i)=>{
  const x=96+(i%3)*300,y=996+Math.floor(i/3)*169
  rect(x,y,286,154,19,i%2?'#e9f5fe':'#fff1e4')
  words(value,x+143,y+78,61,'Round,Fun',i===0?'#e45d51':'#2a4466')
  words(label,x+143,y+126,31,'Fun','#47627b')
 })
 words(leftMedal,101,1416,34,'Fun','#244666','left')
 words(rightMedal,975,1416,34,'Fun','#244666','right')
 words('P O R O    D I A R Y     •     A R A M    M A Y H E M',540,1519,25,'Round','#70849c')
 const link=document.createElement('a');link.download='魄罗日记-'+title+'.png'
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG')
 const uri=URL.createObjectURL(blob)
 link.href=uri;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(uri),30000)
}
function bindSave(){ $('#save').onclick=()=>poster().catch(()=>toast('海报未能保存，请换用系统浏览器打开'))
}
