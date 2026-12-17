$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Force -Path ../outputs | Out-Null
node build.mjs
if ($LASTEXITCODE -ne 0) { throw 'HTML build failed' }
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$common = @('/utf8output','/nologo','/codepage:65001','/optimize+','/platform:x64','/r:System.Management.dll','/r:System.Web.Extensions.dll','/resource:report.html,report','/resource:names.json,names','/resource:demo.json,demo','/resource:squadDemo.json,squadDemo','/resource:squad.html,squad','/resource:atlas.bin,atlas')
& $csc @common /resource:v2/solo.png,soloArt /resource:v2/multi.png,partyArt /win32icon:v2/diary.ico /target:winexe /out:../outputs/海斗手记.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll Window.cs Assets.cs Reader.cs Sgp.cs Extras.cs Squad.cs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
& $csc @common /out:Tests.exe Tests.cs Assets.cs Reader.cs Sgp.cs Extras.cs Squad.cs
if ($LASTEXITCODE -ne 0) { throw 'Test build failed' }
.\Tests.exe
if ($LASTEXITCODE -ne 0) { throw 'Test failed' }
