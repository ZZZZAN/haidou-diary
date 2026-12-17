# 海斗手记 · 魄罗日记

在 Windows 上把国服《英雄联盟》海克斯大乱斗战绩整理成一本可以翻页的日记。一个人看本命和五杀，和朋友一起看两人到五人同队时的表现。

> 项目作者：Bilibili @时雨遥香  
> 本仓库由 [ZZZZAN](https://github.com/ZZZZAN) 经作者授权代为上传和维护。  
> Windows 便携版和示例报告可在 [Releases](https://github.com/ZZZZAN/haidou-diary/releases) 下载。

> **上传者提醒（不改变原许可）**  
> 程序代码：GNU AGPL v3，允许商业使用，但需遵守 AGPL 的源码提供与继续开源要求。  
> 游戏素材和第三方数据：各自保留原许可，部分仅限非商业用途。  
> 本提醒由代为上传者 ZZZZAN 补充，不替代原许可证文本及各第三方使用条款。

**Windows 10 / 11 x64** · **中文界面** · **本机保存** · **HTML、PDF、PNG**

## 第一次使用

1. 已有便携版的玩家，解压后打开 **海斗手记.exe**。下载了源码的玩家，请先按下文构建。
2. 想先看看效果，点程序里的示例按钮即可。模拟战绩不需要登录。
3. 保持国服客户端大厅在线，选择个人报告或多人开黑。初次使用可以先查 20 局，再根据需要扩大到最近 1000 局全模式对局。工具从中筛选海斗，实际局数可能较少。
4. 报告保存在程序旁的「我的报告」文件夹。用 Edge 或 Chrome 打开，点「开始翻阅」。在手机上用支持 JavaScript 的浏览器打开 HTML 即可离线阅读。

## 可以查什么

| 想知道的事 | 去哪里看 |
| --- | --- |
| 哪个英雄玩得最多，最好的一局带了什么 | 本命英雄、高光时刻 |
| 某个海克斯用过几次，配哪些英雄赢得多 | 海克斯胜率榜，点击榜单条目或搜索名字、拼音首字母。可反查英雄，或同时选英雄和海克斯 |
| 指定英雄同一局拿齐多个强化的概率 | 梦想成真，支持同时选 1 到 6 项，按同局记录统计 |
| 某个英雄当队友和当对手时我各赢了几局 | 桥上相遇，按当年可核对的阵容统计 |
| 哪个时段最能打，有多少次队内伤害第一 | 完整统计中的时段分布和队内纪录 |
| 和几位朋友同队时谁扛得住、谁打得多 | 多人开黑，自选 2 到 5 名成员，只看所选人员全部同队的对局 |

![使用模拟战绩查询海克斯的英雄分布](lookup.png)

榜单可切换最低场次。单独检索覆盖本报告所有有效局，每个强化每局至多计一次。选取率表示有强化记录的对局中实际拿到的比例，无法推断它出现在备选栏的次数。小样本的高胜率请谨慎解读。战力是本地估算值，官方隐藏分不可见。同队记录也无法证明当时是否组队排队。

## 保存和分享

尾页的「分享 · PDF / PNG」会带你到完整统计底部。PDF 自动分页，采用图片排版。PNG 默认生成一张长图，超过 8 页时自动分图打包。文件保留各章重点与当前筛选，默认附最近 10 局，可勾选全部逐局记录。指定查询按当前排序展示前 10 项分布，精确组合展示最近 6 局。交互和完整列表保留在 HTML 中。

**分享前请检查昵称。** PDF 和 PNG 默认隐藏队友、保留本人昵称，可以另选隐藏本人。原始 HTML 可能包含其他玩家的昵称、日期及战绩，请用报告底部的匿名功能生成副本。匿名处理仍保留对局数据，熟人可能认出这些记录。

## 数据与隐私

程序读取本机已登录客户端，向当前大区的腾讯战绩服务查询，必要时使用本机可用记录。部分环境会提示以管理员权限重新运行。个人查询仅支持本人及同区公开战绩，无法保证所有历史均可用。多人统计使用本人的对局记录。生成后的报告不依赖在线服务。

提交问题时请使用模拟数据，或附已遮挡昵称的截图和错误提示。请勿提交账号密码、客户端连接文件、令牌或原始战绩。

## 从源码构建

需要 64 位 Windows、.NET Framework 4.8 和 [Node.js 24](https://nodejs.org/)。下载源码 ZIP 后先完整解压。可双击根目录的 **build.cmd**，也可从仓库根目录运行以下命令。

```powershell
node source/build-win.mjs
```

脚本使用系统自带的 C# 编译器，生成界面、封装静态资源并运行离线测试。成功后在仓库的 **outputs** 文件夹可找到程序和两个模拟示例。程序未经代码签名。构建与模拟测试无需真实账号。

需要运行浏览器测试时，在 source 目录安装可选依赖并使用本机 Edge。

```powershell
Set-Location source
npm install --no-save playwright sharp pdf-lib
node check.cjs
node check-squad.cjs
node check-dream.cjs
node check-bridge.cjs
node check-book.cjs
node check-lookup.cjs
node check-export.cjs
```

## 来源和许可

程序源码采用 [GNU AGPL v3](LICENSE.txt)。战力算法和历史查询参考 [Sona](https://github.com/WJZ-P/sona)，装备判定参考 [HexPrism](source/HexPrism-LICENSE.txt)。中文数据参考 [AramHex](https://github.com/czgreat/aramhex)，相关数据按 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 标注。游戏原画、图标、音乐和字体各自保留原许可与权利归属。游戏素材仅供非商业用途。版本、改动、素材出处、使用方法及排错请见[使用说明](使用说明.txt)。

这是玩家制作的独立工具，与腾讯和 Riot Games 无官方关联。

海斗手记 is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
