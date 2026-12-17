// AGPL-3.0. Adapted 2026-12-14 from WJZ-P/sona f820bd0bc17c279da14bedbd57c620f321a1715f
// src/lib/lcu.ts, src/lib/annual-report.ts and src/types/sgp.ts.
// Query the current account only, from newest to oldest. No year or queue filters.
using System;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Linq;
using System.Collections.Generic;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class ReportReader {
    static readonly Dictionary<string,string> RegionHosts=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase){
        {"HN1","hn1-k8s-sgp.lol.qq.com"},{"HN10","hn10-k8s-sgp.lol.qq.com"},
        {"TJ100","tj100-sgp.lol.qq.com"},{"TJ101","tj101-sgp.lol.qq.com"},
        {"GZ100","gz100-sgp.lol.qq.com"},{"NJ100","nj100-sgp.lol.qq.com"},
        {"CQ100","cq100-sgp.lol.qq.com"},{"BGP2","bgp2-k8s-sgp.lol.qq.com"}
    };
    class HistoryError:Exception{public HistoryError(string msg):base(msg){}}
    class NoMatches:Exception{public NoMatches(string msg):base(msg){}}
    static string SafeReason(Exception ex){
        if(ex is HistoryError)return ex.Message;
        var web=ex as WebException;
        if(web!=null){
            var res=web.Response as HttpWebResponse;
            if(res==null)return "连接失败（"+web.Status+"）";
            var status=(int)res.StatusCode;res.Dispose();return "请求失败（HTTP "+status+"）";
        }
        return "查询未完成（"+ex.GetType().Name+"）";
    }
    internal static string PickHost(string region,string issuer){
        string name;
        if(RegionHosts.TryGetValue(region??"",out name))return name;
        Uri origin;
        if(Uri.TryCreate(issuer,UriKind.Absolute,out origin) && origin.Host.EndsWith(".lol.qq.com",StringComparison.OrdinalIgnoreCase)
            && RegionHosts.TryGetValue(origin.Host.Split('-','.')[0],out name))return name;
        throw new HistoryError("无法识别当前国服大区");
    }
    static Func<int,int,Obj> SgpPageReader(Func<string,Obj> local,string ownerId,string uid,CancellationToken cancel,bool tagged=false){
        string platform="";
        try{platform=Str(local("/lol-chat/v1/me"),"platformId");}catch{}
        var session=local("/entitlements/v1/token");
        var host=PickHost(platform,Str(session,"issuer"));
        var auth=Str(session,"accessToken");
        if(auth=="" || (Str(session,"subject")!="" && Str(session,"subject")!=ownerId))
            throw new HistoryError("当前登录状态无效");
        var url="https://"+host+":21019/match-history-query/v1/products/lol/player/"+Uri.EscapeDataString(uid)+"/SUMMARY";
        return delegate(int start,int count){
            for(int attempt=0;;attempt++){
                cancel.ThrowIfCancellationRequested();
                var req=(HttpWebRequest)WebRequest.Create(url+"?startIndex="+start+"&count="+count+(tagged?"&tag=q_2400":""));
                req.Method="GET";req.Proxy=null;req.AllowAutoRedirect=false;req.Timeout=30000;req.ReadWriteTimeout=30000;
                req.Accept="application/json";req.UserAgent="HaidouJournal/1.4";
                req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
                req.Headers[HttpRequestHeader.Authorization]="Bearer "+auth;
                // Use the system TLS trust store for the remote service. Never forward local LCU credentials.
                try{
                    using(cancel.Register(req.Abort))
                    using(var res=(HttpWebResponse)req.GetResponse())
                    using(var sr=new StreamReader(res.GetResponseStream(),Encoding.UTF8)){
                        if(res.StatusCode!=HttpStatusCode.OK)throw new HistoryError("意外响应（HTTP "+(int)res.StatusCode+"）");
                        var serializer=Json();serializer.MaxJsonLength=48000000;
                        return serializer.Deserialize<Obj>(sr.ReadToEnd());
                    }
                }catch(WebException ex){
                    cancel.ThrowIfCancellationRequested();
                    var res=ex.Response as HttpWebResponse;
                    var status=res==null?0:(int)res.StatusCode;
                    if(attempt==0 && (status==502 || status==503 || status==504 || ex.Status==WebExceptionStatus.Timeout || ex.Status==WebExceptionStatus.ConnectionClosed)){
                        if(res!=null)res.Close();
                        if(cancel.WaitHandle.WaitOne(1200))cancel.ThrowIfCancellationRequested();
                        continue;
                    }
                    throw new HistoryError(SafeReason(ex));
                }
            }
        };
    }
    internal static Obj ReadSgp(Obj user,int limit,Func<int,int,Obj> page,Action<string> info,CancellationToken cancel,bool yearScan=false,bool other=false,Func<int,int,Obj> tagged=null,bool squadMode=false){
        if(squadMode&&other)throw new InvalidOperationException();
        var book=squadMode?new SquadBook(user):null;
        var season=new Season(DateTime.UtcNow.AddHours(8).Year);
        int hidden=0;
        if(limit<1 || limit>1000)throw new ArgumentOutOfRangeException("limit");
        var seen=new HashSet<string>();var notes=new List<string>();var games=new List<Obj>();
        int offset=0,pages=0,dupes=0,shorts=0,invalid=0,others=0;
        long newest=0,oldest=0,last=long.MaxValue;
        bool ordered=true;
        string why="";
        while(seen.Count<limit && pages<80){
            cancel.ThrowIfCancellationRequested();
            int count=Math.Min(100,limit-seen.Count);
            info("SGP 全模式 · 第 "+(pages+1)+" 页，已查 "+seen.Count+" / "+limit+" 局，海斗 "+games.Count+" 局");
            Obj result;
            try{result=page(offset,count);}
            catch(OperationCanceledException){throw;}
            catch(Exception e){
                if(seen.Count==0)throw;
                why="下一页"+SafeReason(e);break;
            }
            cancel.ThrowIfCancellationRequested();
            if(Val(result,"games")==null){
                if(seen.Count==0)throw new HistoryError("没有返回战绩列表");
                why="后续响应缺少战绩列表";break;
            }
            var rows=ListOf(Val(result,"games"));
            if(rows.Length==0){why="服务端未返回更多对局";break;}
            int before=seen.Count;pages++;
            foreach(var record in rows){
                if(seen.Count>=limit)break;
                var row=Val(record,"json") as Obj??record;
                var meta=Val(record,"metadata") as Obj;
                long id=Num(row,"gameId");
                string key=id>0?id.ToString():Str(meta,"match_id");
                if(key=="")throw new HistoryError("战绩缺少对局编号");
                if(!seen.Add(key)){dupes++;continue;}
                if(other && Restricted(record)){hidden++;continue;}
                if(book==null)season.Add(row,user);
                long start=Num(row,"gameCreation");if(start<=0)start=Num(row,"gameStartTimestamp");
                if(start>0 && start<10000000000L)start*=1000;
                if(start>last || start<=0)ordered=false;
                if(start>0){
                    newest=Math.Max(newest,start);
                    oldest=oldest==0?start:Math.Min(oldest,start);
                    last=start;
                }
                if(Num(row,"queueId")!=2400 && !new[]{"KIWI","KIWI_JADE"}.Contains(Str(row,"gameMode").ToUpperInvariant())){
                    others++;continue;
                }
                var me=Me(row,user,false);
                if(me==null){
                    var ids=(Val(meta,"participants") as System.Collections.IEnumerable??new object[0]).OfType<string>().ToList();
                    var players=ListOf(Val(row,"participants"));
                    int pos=ids.IndexOf(Str(user,"puuid"));
                    if(pos>=0 && players.Length==ids.Count && Str(players[pos],"puuid")==""){
                        me=players[pos];me["puuid"]=Str(user,"puuid");
                    }
                }
                if(me==null){invalid++;continue;}
                long duration=Num(row,"gameDuration");
                if(duration<=0)duration=Num(me,"timePlayed");
                if(duration>100000)duration/=1000;
                if(duration>0 && duration<180){shorts++;continue;}
                row["gameCreation"]=start;row["gameDuration"]=duration;
                var item=Normalize(row,row,user);
                if(item==null)invalid++;else {games.Add(item);if(book!=null)book.Add(row,user,item);}
            }
            offset+=rows.Length;
            if(seen.Count==before){why="服务端重复返回已读对局";break;}
        }
        if(seen.Count==0)throw new HistoryError("未返回当前账号战绩");
        if(games.Count==0){
            if(invalid>0 || seen.Count<limit)throw new HistoryError("未取得可用的海斗详情");
            throw new NoMatches("最近 "+seen.Count+" 局中没有符合时长条件的海斗。");
        }
        if(seen.Count<limit && why=="")why="达到分页保护上限";
        string span="";
        if(newest>0 && oldest>0){
            var epoch=new DateTime(1970,1,1,8,0,0);
            span=epoch.AddMilliseconds(oldest).ToString("yyyy.MM.dd")+" 至 "+epoch.AddMilliseconds(newest).ToString("yyyy.MM.dd");
        }
        notes.Add("国服 SGP · "+pages+" 页 · "+span+"。全模式去重后 "+seen.Count+" 局，其中其他模式 "+others+" 局，海斗 "+(seen.Count-others-hidden)+" 局。");
        if(hidden>0)notes.Add("已排除 "+hidden+" 局非公开战绩。");
        if(why!="")notes.Add(why+"，未取满请求的 "+limit+" 局。");
        if(dupes>0)notes.Add("已去除 "+dupes+" 条重复记录。");
        if(!ordered)notes.Add("部分记录时间缺失或顺序不一致，以服务返回的次序选取。");
        if(shorts+invalid>0)notes.Add("海斗中 "+shorts+" 局不足 3 分钟，"+invalid+" 局缺少必要数据，均未计入。");
        info("SGP 页数 "+pages+"，去重后 "+seen.Count+"，重复 "+dupes+"，时间有序 "+ordered+"，其他模式 "+others+"，过短 "+shorts+"，缺失 "+invalid+"。"+why);
        if(book!=null)return book.Finish(seen.Count,"SGP",notes);
        var annual=yearScan?MoreSeason(season,user,seen,offset,pages,page,info,cancel,other,why,tagged):season.Output("仅统计本次查询范围");
        return new Obj{{"player",Name(user)==""?"召唤师":Name(user)},{"scanned",seen.Count},{"games",games},{"notes",notes},{"demo",false},{"source","SGP"},{"period",span},{"season",annual}};
    }
}
