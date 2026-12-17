using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Net;
using System.Text;
using System.Web.Script.Serialization;
using System.Diagnostics;
using System.Threading;
using System.Reflection;
using System.Management;
using System.Text.RegularExpressions;
using System.Security.Principal;
using Microsoft.Win32;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class ReportReader {
    public static JavaScriptSerializer Json() { return new JavaScriptSerializer { MaxJsonLength=16000000 }; }
    static object Val(Obj d, string k) { object v; return d!=null && d.TryGetValue(k,out v)?v:null; }
    static string Str(Obj d,params string[] keys) {
        foreach (var k in keys) {var s=Convert.ToString(Val(d,k)); if(!String.IsNullOrWhiteSpace(s)) return s.Trim();}
        return "";
    }
    static long Num(Obj d,params string[] keys) { long n; return long.TryParse(Str(d,keys),out n)?n:0; }
    static Obj[] ListOf(object v) {return (v as System.Collections.IEnumerable ?? new object[0]).OfType<Obj>().ToArray();}
    static Obj Stats(Obj p) {return Val(p,"stats") as Obj ?? p;}
    static string Name(Obj d) {
        var name=Str(d,"gameName","riotIdGameName","displayName","summonerName");
        var tag=Str(d,"tagLine","riotIdTagline","gameTag");
        return tag=="" || name=="" || name.Contains("#")? name:name+"#"+tag;
    }
    public static string Resource(string name) {
        using (var r=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream(name),Encoding.UTF8)) return r.ReadToEnd();
    }
    public static string Render(object data) {
        return Resource(Str(data as Obj,"kind")=="squad"?"squad":"report").Replace("@@NAMES@@",Resource("names")).Replace("@@ART@@",Artwork((Obj)data)).Replace("@@DATA@@",Json().Serialize(data).Replace("<","\\u003c").Replace(">","\\u003e").Replace("&","\\u0026"));
    }
    public static string FindLock() {
        foreach (var app in new[]{"LeagueClient","LeagueClientUx"}) foreach(var p in Process.GetProcessesByName(app)) {
            try {
                var f=Path.Combine(Path.GetDirectoryName(p.MainModule.FileName),"lockfile");
                if(Usable(f))return f;
            } catch(Exception) {} finally {p.Dispose();}
        }
        foreach(var view in new[]{RegistryView.Registry32,RegistryView.Registry64})try{
            using(var root=RegistryKey.OpenBaseKey(RegistryHive.LocalMachine,view))
            using(var key=root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\英雄联盟")){
                if(key==null)continue;
                var uninstaller=Convert.ToString(key.GetValue("UninstallString")).Trim('"');
                if(!Path.IsPathRooted(uninstaller) || uninstaller.StartsWith(@"\\"))continue;
                var f=Path.Combine(Path.GetDirectoryName(uninstaller),"LeagueClient","lockfile");
                if(Usable(f))return f;
            }
        }catch(Exception){}
        return null;
    }
    static bool Usable(string f){try{return new FileInfo(f).Length>0;}catch{return false;}}
    public static bool Admin(){return new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator);}
    public class PermissionNeeded:Exception{
        public PermissionNeeded():base("已检测到客户端，但当前权限无法连接。请在 Windows 授权后重试。"){}
    }
    static int Session(){using(var p=Process.GetCurrentProcess())return p.SessionId;}
    static bool InSession(int pid,string name) {
        try{using(var p=Process.GetProcessById(pid))return p.SessionId==Session() && p.ProcessName.Equals(name,StringComparison.OrdinalIgnoreCase);}
        catch{return false;}
    }
    static string Option(string line,string key){
        var match=Regex.Match(line??"","(?:^|\\s)\"?--"+key+"=\"?([^\"\\s]+)");
        return match.Success?match.Groups[1].Value:"";
    }
    public static Func<string,Obj> AutoConnect(Action<string> info){
        info("正在检测当前 Windows 会话中的英雄联盟客户端…");
        var file=FindLock();
        if(file!=null)try{
            var fetch=Connect(file);
            if(Str(fetch("/lol-summoner/v1/current-summoner"),"puuid")!="")return fetch;
        }catch{}
        var clients=new List<int>();
        foreach(var p in Process.GetProcessesByName("LeagueClientUx"))using(p){
            if(InSession(p.Id,"LeagueClientUx"))clients.Add(p.Id);
        }
        if(clients.Count==0)throw new Exception("未发现游戏大厅。请打开英雄联盟客户端，登录后停在大厅重试。");
        if(clients.Count>1)throw new Exception("发现多个游戏大厅。请仅保留要查询的客户端，再重试。");
        info("已找到游戏大厅，正在通过 Windows 管理接口连接…");
        int pid=clients[0];string line="";
        try{
            using(var query=new ManagementObjectSearcher("SELECT CommandLine FROM Win32_Process WHERE Name='LeagueClientUx.exe' AND ProcessId="+pid+" AND SessionId="+Session()))
            using(var rows=query.Get()){
                foreach(ManagementObject row in rows)using(row){line=Convert.ToString(row["CommandLine"]);}
            }
        }catch(ManagementException){
            if(Admin())throw new Exception("Windows 管理接口未返回游戏信息。请确认 WMI 服务可用。");
        }catch(UnauthorizedAccessException){}
        if(String.IsNullOrWhiteSpace(line)){
            if(!Admin())throw new PermissionNeeded();
            throw new Exception("已获管理员权限，客户端仍未提供本地连接信息。请确认客户端版本支持本地访问。");
        }
        int port;var secret=Option(line,"remoting-auth-token");
        if(!Int32.TryParse(Option(line,"app-port"),out port)||port<1||port>65535||String.IsNullOrEmpty(secret))
            throw new Exception("客户端未提供可用的本机接口。请等待大厅加载完毕后重试。");
        if(!InSession(pid,"LeagueClientUx"))throw new Exception("客户端已切换，请重试。");
        return Local(port,secret);
    }
    public static Func<string,Obj> Connect(string file) {
        string[] fields;
        using(var f=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete))
        using(var r=new StreamReader(f)){
            if(f.Length>2048)throw new Exception("客户端连接文件不正确。");
            fields=r.ReadToEnd().Trim().Split(':');
        }
        int port,pid;
        if(fields.Length!=5 || fields[0]!="LeagueClient" || fields[4]!="https" ||
           !Int32.TryParse(fields[1],out pid) || !Int32.TryParse(fields[2],out port) || port<1 || port>65535 || fields[3]=="")
            throw new Exception("无法识别连接文件。请使用 LeagueClient.exe 旁的 lockfile。");
        if(!InSession(pid,"LeagueClient"))throw new Exception("连接文件已失效。");
        return Local(port,fields[3]);
    }
    static Func<string,Obj> Local(int port,string secret){
        var auth="Basic "+Convert.ToBase64String(Encoding.UTF8.GetBytes("riot:"+secret));
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        return delegate(string path) {
            var req=(HttpWebRequest)WebRequest.Create("https://127.0.0.1:"+port+path);
            req.Proxy=null; req.AllowAutoRedirect=false; req.Method="GET";req.Timeout=8000;req.ReadWriteTimeout=8000;
            req.ServerCertificateValidationCallback=(s,c,ch,e)=>req.RequestUri.IsLoopback;
            req.Headers[HttpRequestHeader.Authorization]=auth;
            req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
            using(var response=(HttpWebResponse)req.GetResponse())
            using(var sr=new StreamReader(response.GetResponseStream(),Encoding.UTF8)){
                if(response.StatusCode!=HttpStatusCode.OK)throw new Exception("请求未成功。");
                var body=sr.ReadToEnd();
                if(path.StartsWith("/lol-summoner/v1/alias/lookup?") && body.TrimStart().StartsWith("[")){
                    var profiles=Json().Deserialize<Obj[]>(body);
                    return profiles.Length==1?profiles[0]:new Obj();
                }
                return Json().Deserialize<Obj>(body);
            }
        };
    }
    static bool Same(Obj a,Obj b) {
        var id=Str(a,"puuid");
        if(id!="" && Str(b,"puuid")!="")return id==Str(b,"puuid");
        return Num(a,"summonerId")>0 && Num(a,"summonerId")==Num(b,"summonerId");
    }
    static Obj Identity(Obj g,Obj p) {
        var id=ListOf(Val(g,"participantIdentities")).FirstOrDefault(x=>Str(x,"participantId")==Str(p,"participantId"));
        return Val(id,"player") as Obj ?? p;
    }
    static Obj Me(Obj g,Obj user,bool summary) {
        var ps=ListOf(Val(g,"participants"));
        if(summary && ps.Length==1)return ps[0];
        return ps.FirstOrDefault(p=>Same(Identity(g,p),user)||Same(p,user));
    }
    static string[] Augs(Obj p){
        var result=new List<string>();
        for(int i=1;i<=6;i++){
            var key="playerAugment"+i;
            long n=Num(Stats(p),key);if(n<=0)n=Num(p,key);
            if(n>0)result.Add(n.ToString());
        }
        return result.Distinct().ToArray();
    }
    static object[] Board(Obj detail, Obj me) {
        var ps=ListOf(Val(detail,"participants"));
        if(me==null || ps.Length!=10 || Num(me,"teamId")==0 || ps.Count(x=>Num(x,"teamId")==Num(me,"teamId"))!=5)return null;
        var table=new List<object>();
        foreach(var x in ps.OrderByDescending(x=>x==me)){
            var s=Stats(x);
            if(Str(s,"kills")=="" || Str(s,"deaths")=="" || Str(s,"totalDamageDealtToChampions")=="" || Str(s,"totalDamageTaken")=="")return null;
            table.Add(new long[]{Num(x,"teamId"),Num(s,"kills"),Num(s,"deaths"),Num(s,"assists"),Num(s,"totalDamageDealtToChampions"),Num(s,"totalDamageTaken"),Num(s,"damageSelfMitigated"),Num(s,"totalHealsOnTeammates"),Num(s,"totalDamageShieldedOnTeammates"),Num(s,"timeCCingOthers","timeCCingOthersInSeconds"),Num(s,"damageDealtToTurrets"),Num(s,"timePlayed"),
                (Str(s,"gameEndedInEarlySurrender").ToLowerInvariant()=="true" || Str(s,"teamEarlySurrendered").ToLowerInvariant()=="true")?1:0,
                Num(Val(s,"challenges") as Obj,"hadAfkTeammate")});
        }
        return table.ToArray();
    }
    public static Obj Normalize(Obj summary,Obj detail,Obj user) {
        Obj sp=Me(summary,user,true),p=Me(detail,user,false);
        if(p==null && sp!=null && Num(sp,"championId")>0) {
            var candidates=ListOf(Val(detail,"participants")).Where(x=>Num(x,"championId")==Num(sp,"championId") && Num(x,"teamId")==Num(sp,"teamId") && Num(Stats(x),"kills")==Num(Stats(sp),"kills") && Num(Stats(x),"deaths")==Num(Stats(sp),"deaths") && Num(Stats(x),"assists")==Num(Stats(sp),"assists")).ToArray();
            if(candidates.Length==1)p=candidates[0];
        }
        var mates=new List<string>();
        if(p!=null && Num(p,"teamId")>0){
            foreach(var x in ListOf(Val(detail,"participants")))if(x!=p && Num(x,"teamId")==Num(p,"teamId")){
                string name=Name(Identity(detail,x));
                if(name!="" && name!="匿名玩家" && name!="未知" && name!="Unknown") mates.Add(name);
            }
        }
        var a=Augs(p);if(a.Length==0)a=Augs(sp);
        var st=new Obj();
        foreach(var z in new[]{Stats(sp),Stats(p)}) if(z!=null)foreach(var kv in z)if(kv.Value!=null)st[kv.Key]=kv.Value;
        var win=Str(st,"win").ToLowerInvariant();
        if(!new[]{"true","false","win","fail","loss","1","0"}.Contains(win))return null;
        long date=Num(summary,"gameCreation","gameStartTimestamp"),duration=Num(summary,"gameDuration");
        if(date>0 && date<10000000000L)date*=1000;
        if(duration>100000)duration/=1000;
        long champ=Num(p,"championId");if(champ<=0)champ=Num(sp,"championId");
        if(champ<=0 || date<=0 || duration<180 || Str(st,"kills")=="" || Str(st,"deaths")=="" || Str(st,"assists")=="")return null;
        return new Obj{{"t",date},{"sec",duration},{"h",champ},{"w",win=="true"||win=="win"||win=="1"},
            {"k",Num(st,"kills")},{"d",Num(st,"deaths")},{"a",Num(st,"assists")},{"dmg",Val(st,"totalDamageDealtToChampions")},
            {"taken",Val(st,"totalDamageTaken")},{"penta",Val(st,"pentaKills")},{"quadra",Val(st,"quadraKills")},
            {"gold",Val(st,"goldEarned")},{"aug",a},{"mates",mates.Distinct().ToArray()},{"board",Board(detail,p)}};
    }
    public static Obj Read(Func<string,Obj> get,int limit,Action<string> info,CancellationToken cancel,bool slow=true,bool useSgp=true,string riotId="",bool yearScan=true,bool squadMode=false){
        if(squadMode){riotId="";yearScan=false;}
        Obj user;
        try {user=get("/lol-summoner/v1/current-summoner");}
        catch(WebException ex){
            var response=ex.Response as HttpWebResponse;
            string statusText=response==null?ex.Status.ToString():"HTTP "+(int)response.StatusCode;
            if(response!=null)response.Close();
            throw new Exception("已找到客户端，但账号接口未就绪（"+statusText+"）。请等待大厅加载完毕后重试。");
        }
        catch{throw new Exception("无法读取当前账号。请确认已登录并停在游戏大厅，再试一次。");}
        var owner=user;
        if(!String.IsNullOrWhiteSpace(riotId)){
            info("正在当前大区精确匹配 Riot ID…");
            user=Lookup(get,riotId,owner);
        }
        bool other=!Same(owner,user);
        string uid=Str(user,"puuid");
        if(uid=="")throw new Exception("尚未取得当前账号，请等游戏大厅加载完成。");
        info(other?"已匹配公开账号，开始读取战绩。":"已识别当前账号，开始读取战绩。");
        string reason=null;
        if(useSgp){
            try{
                var source=SgpPageReader(get,Str(owner,"puuid"),uid,cancel);
                var byQueue=new Lazy<Func<int,int,Obj>>(()=>SgpPageReader(get,Str(owner,"puuid"),uid,cancel,true));
                var sgp=ReadSgp(user,limit,source,info,cancel,yearScan,other,(start,count)=>byQueue.Value(start,count),squadMode);
                if(!Same(owner,get("/lol-summoner/v1/current-summoner")))throw new InvalidOperationException("账号已切换");
                return sgp;
            }catch(OperationCanceledException){throw;}
            catch(NoMatches){throw;}
            catch(Exception ex){
                if(other)throw new Exception("该 ID 的公开战绩暂不可用。"+SafeReason(ex)+"。没有切换到本人账号。");
                reason="SGP "+SafeReason(ex)+"，本次使用客户端原生战绩。";
                info(reason);
                if(!Same(user,get("/lol-summoner/v1/current-summoner")))throw new Exception("账号已切换，请重新生成。");
            }
        }
        if(other)throw new Exception("当前模式不支持他人账号查询。");
        var book=squadMode?new SquadBook(user):null;
        var season=new Season(DateTime.UtcNow.AddHours(8).Year);
        var games=new List<Obj>();var seen=new HashSet<long>();var notes=new List<string>();
        notes.Add(reason??"来源为本机客户端原生战绩。");
        int index=0, failures=0, skipped=0, timeouts=0, fallback=0;bool useAlias=false;
        while(index<limit){
            cancel.ThrowIfCancellationRequested();
            info("正在检查第 "+(index+1)+" 局起的战绩，已收录 "+games.Count+" 局海斗");
            Obj result;string suffix="/matches?begIndex="+index+"&endIndex="+Math.Min(limit-1,index+19);
            const string root="/lol-match-history/v1/products/lol/";
            try {
                try {result=get(root+(useAlias?"current-summoner":Uri.EscapeDataString(uid))+suffix);}
                catch {if(index!=0)throw;useAlias=true;result=get(root+"current-summoner"+suffix);}
            } catch {
                if(index==0)throw new Exception("客户端未能返回战绩。请先在游戏内打开生涯战绩页，确认能看到历史记录再重试。");
                notes.Add("后续战绩请求失败，仅展示已读取的记录。");break;
            }
            var data=Val(result,"games");
            var rows=ListOf(data is Obj?Val((Obj)data,"games"):data);
            int before=seen.Count;
            foreach(var row in rows) {
                if(index>=limit)break;
                cancel.ThrowIfCancellationRequested();
                long id=Num(row,"gameId");
                if(id<=0 || !seen.Add(id))continue;
                index++;
                if(Num(row,"queueId")!=2400 && !new[]{"KIWI","KIWI_JADE"}.Contains(Str(row,"gameMode").ToUpperInvariant()))continue;
                Obj detail=null;
                if(ListOf(Val(row,"participants")).Length>=10 && Augs(Me(row,user,false)).Length>0)detail=row;
                else if(timeouts>=3)fallback++;
                else {
                    info("已检查 "+index+" 局，正在读取第 "+(games.Count+1)+" 场海斗");
                    if(slow && cancel.WaitHandle.WaitOne(120))cancel.ThrowIfCancellationRequested();
                    try{detail=get("/lol-match-history/v1/games/"+id);timeouts=0;}
                    catch(WebException e){
                        failures++;
                        timeouts=e.Status==WebExceptionStatus.Timeout?timeouts+1:0;
                        if(e.Response!=null)e.Response.Close();
                    }
                    catch{failures++;timeouts=0;}
                }
                Obj item=Normalize(row,detail,user);
                if(item!=null){
                    games.Add(item);
                    if(book!=null)book.Add(detail,user,item);else if(detail!=null)season.Add(detail,user);else season.incomplete++;
                }else skipped++;
            }
            if(seen.Count==before){
                if(index>0 && index<limit)notes.Add("已请求最近 "+limit+" 局全模式战绩。客户端在第 "+index+" 局后没有返回更多新记录。");
                break;
            }
        }
        if(games.Count==0)throw new Exception("检查了 "+index+" 局，未找到可统计的海斗。普通大乱斗、少于 3 分钟或缺少基本数据的场次不计入。可尝试扩大范围。");
        if(failures>0)notes.Add(failures+" 场详情请求失败，已尝试使用战绩摘要。");
        if(fallback>0)notes.Add("详情请求连续超时，后续 "+fallback+" 场仅使用摘要。");
        if(skipped>0)notes.Add(skipped+" 场因时长不足 3 分钟或数据缺失未计入。");
        if(book!=null)return book.Finish(index,"LCU",notes);
        return new Obj{{"player",Name(user)==""?"召唤师":Name(user)},{"scanned",index},{"games",games},{"notes",notes},{"demo",false},{"source","LCU"},{"season",season.Output("仅含本机可读范围")}};
    }
}
