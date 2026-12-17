// Build on Windows with Node and the .NET Framework compiler. No shell policy changes.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

if (process.platform !== 'win32' || Number(process.versions.node.split('.')[0]) < 24) {
  console.error('Use Windows x64 with Node.js 24 or newer.')
  process.exit(1)
}
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const run = (file, args=[]) => execFileSync(file,args,{stdio:'inherit'})
mkdirSync('../outputs',{recursive:true})
run(process.execPath,['build.mjs'])
const csc = path.join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe')
const common = [
  '/utf8output','/nologo','/codepage:65001','/optimize+','/platform:x64',
  '/r:System.Management.dll','/r:System.Web.Extensions.dll',
  '/resource:report.html,report','/resource:names.json,names','/resource:demo.json,demo',
  '/resource:squadDemo.json,squadDemo','/resource:squad.html,squad','/resource:atlas.bin,atlas'
]
const sources = ['Assets.cs','Reader.cs','Sgp.cs','Extras.cs','Squad.cs']
run(csc,[...common,'/resource:v2/solo.png,soloArt','/resource:v2/multi.png,partyArt',
  '/win32icon:v2/diary.ico','/target:winexe','/out:../outputs/海斗手记.exe',
  '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','Window.cs',...sources])
run(csc,[...common,'/out:Tests.exe','Tests.cs',...sources])
run(path.resolve('Tests.exe'))
