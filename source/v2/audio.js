// 雪地散步 • 32 bars, original music. Schedule in short intervals so inactive tabs never queue a backlog.
const audio=$('#audio'),music=@@MUSIC@@,soundStats=document.getElementById('soundStats')
let started=false,allow=true,track=0,volume=.32,ctx,bus,timer,nextAt,step=0
const changes=[[41,53,57,60,64],[40,52,55,59,62],[38,50,53,57,60],[43,50,55,57,59],[36,52,55,59,62],[45,52,55,60,64],[38,50,53,57,64],[43,53,55,59,62]]
const tune=[
 [69,0,72,74,76,0,72,0],[71,0,0,67,64,0,0,0],[65,0,69,72,0,69,0,64],[62,0,0,0,0,0,67,69],
 [71,72,0,0,67,0,64,0],[60,0,64,0,69,0,67,0],[65,0,0,64,62,0,0,0],[59,0,0,0,0,0,0,0],
 [60,0,64,67,69,0,0,0],[67,0,0,62,64,0,0,0],[62,64,65,0,69,0,72,0],[71,0,0,0,0,0,0,0],
 [76,0,72,0,71,0,67,0],[69,0,0,64,0,60,0,0],[62,0,0,0,65,0,64,62],[60,0,0,0,0,0,0,0]]
function pluck(key,t,length,strength,kind=0){
 const envelope=ctx.createGain()
 envelope.gain.setValueAtTime(.00001,t);envelope.gain.exponentialRampToValueAtTime(strength,t+(kind===1?.06:.017))
 envelope.gain.exponentialRampToValueAtTime(.00001,t+length)
 envelope.connect(bus)
 for(const [partial,level] of (kind===1?[[1,.9],[2,.15]]:kind===2?[[1,1],[2,.16],[3.01,.09]]:[[1,.9],[2.003,.2],[3,.08],[4.02,.04]])){
  const o=ctx.createOscillator(),g=ctx.createGain();g.gain.value=level;o.frequency.value=440*2**((key-69)/12)*partial
  o.connect(g);g.connect(envelope);o.start(t);o.stop(t+length+.02)
 }
}
function schedule(){
 if(nextAt<ctx.currentTime)nextAt=ctx.currentTime+.035
 const eighth=30/88
 while(nextAt<ctx.currentTime+.38){
  const bar=Math.floor(step/8)%32,j=step%8,ch=changes[bar%8],t=nextAt+(j%2?.036:0)
  if(!j||j===4)pluck(ch[0]+(j?7:0),t,2.3,j?.075:.13,1)
  const note=[1,0,2,4,0,3,2,0][j]
  if(note)pluck(ch[note],t,1.65,.068,2)
  const k=tune[(bar+(bar>=16?8:0))%16][j]
  if(k&&bar!==31){pluck(k,t,2.45,.115);if(bar>=16&&j===0)pluck(k+12,t+.012,1.7,.025)}
  if(bar===31&&!j)[48,55,64,72].forEach((k,i)=>pluck(k,t+i*.05,3,.085))
  nextAt+=eighth;step++
 }
}
function soundUI(){
 $('#mute').setAttribute('aria-pressed',allow)
 soundStats.textContent=$('#mute span').textContent=allow?'音乐':'静音'
 $('#mute').classList.toggle('on',allow&&started)
 all('[data-track]').forEach((b,i)=>b.setAttribute('aria-pressed',track===i))
 $('#hint').textContent=(allow?(started?'正在播放 · '+['雪地散步','Pixel Poro','嚎哭深渊'][track]:'点击后播放音乐'):'已静音')+' · 手动翻页'
}
function play(){
 clearInterval(timer);audio.pause();soundUI()
 if(ctx&&(!allow||track||!started))ctx.suspend()
 if(!allow||!started)return
 const fail=e=>{if(e.name!=='AbortError'){allow=false;soundUI();toast('浏览器暂停了音乐，点音乐按钮重试')}}
 try{
  if(track){
   if(audio.dataset.track!=track){audio.src=music[track-1];audio.dataset.track=track}
   audio.play().catch(fail)
  }else{
   if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=volume;bus.connect(ctx.destination);nextAt=ctx.currentTime+.06}
   ctx.resume().catch(fail);schedule();timer=setInterval(schedule,120)
  }
 }catch(e){fail(e)}
}
audio.volume=volume;$('#volume').value=volume*100
$('#mute').onclick=soundStats.onclick=()=>{allow=!allow;play()}
all('[data-track]').forEach((b,i)=>b.onclick=()=>{track=i;allow=true;play()})
$('#volume').oninput=e=>{volume=+e.target.value/100;audio.volume=volume;if(bus)bus.gain.setTargetAtTime(volume,ctx.currentTime,.03)}
soundUI()
