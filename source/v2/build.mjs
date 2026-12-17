import fs from 'node:fs'
const read=file=>fs.readFileSync('v2/'+file,'utf8')
const uri=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync('v2/'+file).toString('base64')
const ofl=['font-license.txt','round-license.txt'].map(f=>read(f).replaceAll('<','&lt;')).join('\n')
const css=read('style.css').replace('@@responsive@@',()=>read('small.css')).replace('@@fun@@',uri('fun.ttf','font/ttf')).replace('@@round@@',uri('round.ttf','font/ttf')).replace('@@sky@@',uri('sky.svg','image/svg+xml'))
const theme=css.slice(0,css.indexOf('*{box-sizing'))+read('details.css')
const style=css.slice(css.indexOf('*{box-sizing')).replace(':root','.stage').replace('html,body','.stage').replace('body{','.stage{')+read('book.css')
const html='<style>'+style+'</style><div class="stage" data-page="0">'+read('book.html').replace('@@ofl@@',()=>ofl).replace('@@fluff@@',uri('fluff.svg','image/svg+xml'))+'</div>'
const music=['pixel','howl'].map(f=>uri(f+'.mp3','audio/mpeg'))
export function dress(page,squad){
 const content=squad?html:html.replace('</style>',()=>fs.readFileSync('bridge.css','utf8')+'</style>')
 const js=read('reader.js').replace('@@BOOK@@',()=>JSON.stringify(content).replaceAll('<','\\u003c'))
 .replace('@@CHAPTERS@@',()=>squad?read('party.js'):read('solo.js')+'\n'+read('lookup.js'))
 .replace('@@EXPORT@@',()=>read('export.js').replace('@@CONTENT@@',()=>read(squad?'export-team.js':'export-solo.js')))
 .replace('@@AUDIO@@',()=>read('audio.js')).replace('@@MUSIC@@',()=>JSON.stringify(music)).replace('@@POSTER@@',()=>read('poster.js'))
 return page
 .replace('img-src data:;','img-src data: blob:; media-src data:; font-src data:;')
 .replace('</style>',()=>theme+'</style>')


 .replace('</body>',()=>'<div id="journal"></div><script type="application/json" id="atlas">@@ART@@</script><script>\n;(()=>{\n'+js+'\n})();</script></body>')
}
