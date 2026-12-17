// Additional report data. Riot ID resolution adapted from WJZ-P/sona, src/lib/lcu.ts, AGPL-3.0.
using System;
using System.Linq;
using System.Net;
using System.Threading;
using System.Collections.Generic;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class ReportReader {
    internal static Obj Lookup(Func<string,Obj> local,string input,Obj owner,Action<string> report=null) {
        string[] parts=(input??"").Trim().Replace('＃','#').Split('#');
        if(parts.Length!=2 || parts.Any(x=>String.IsNullOrWhiteSpace(x)||x.Length>64||x.Any(Char.IsControl)))
            throw new Exception("请输入完整 Riot ID，格式为 名字#编号。");
        string name=parts[0].Trim(),tag=parts[1].Trim();
        var paths=new[]{"/lol-summoner/v1/alias/lookup?gameName="+Uri.EscapeDataString(name)+"&tagLine="+Uri.EscapeDataString(tag),
            "/lol-summoner/v1/summoners?name="+Uri.EscapeDataString(name+"#"+tag)};
        for(int i=0;i<paths.Length;i++){
            Obj target;
            try{
                target=local(paths[i]);
                if(report!=null)report("ID 匹配方式 "+i+"，有标识 "+(Str(target,"puuid")!="")+"，有昵称 "+(Str(target,"gameName")!="")+"，有编号 "+(Str(target,"tagLine")!=""));
                if(Str(target,"puuid")=="")continue;
                if(Str(target,"privacy").Equals("PRIVATE",StringComparison.OrdinalIgnoreCase)&& !Same(owner,target))break;
                if(Str(target,"gameName")=="" || Str(target,"tagLine")=="" || Str(target,"privacy")=="")
                    target=local("/lol-summoner/v2/summoners/puuid/"+Uri.EscapeDataString(Str(target,"puuid")));
            }catch(Exception e){if(report!=null)report("ID 匹配方式 "+i+" "+SafeReason(e));continue;}
            if(Str(target,"puuid")=="" || !String.Equals(Str(target,"gameName","riotIdGameName"),name,StringComparison.OrdinalIgnoreCase)
                || !String.Equals(Str(target,"tagLine","riotIdTagline"),tag,StringComparison.OrdinalIgnoreCase))continue;
            if(Same(owner,target))return owner;
            if(!String.Equals(Str(target,"privacy"),"PUBLIC",StringComparison.OrdinalIgnoreCase))
                throw new Exception("此账号未明确开放公开查询，无法生成报告。");
            return target;
        }
        throw new Exception("未能匹配本区公开账号，请核对完整 ID、编号和隐私设置。");
    }
    static bool Restricted(Obj record){
        return String.Equals(Str(Val(record,"metadata") as Obj,"private"),"true",StringComparison.OrdinalIgnoreCase);
    }
    // Anonymous lineup: self, four allies, then five opponents.
    // Equipment and augment flags are only needed for three special heroes.
    internal static Obj Encounter(Obj row,Obj me,long start){
        var list=new List<Obj>();var ps=ListOf(Val(row,"participants"));
        if(me==null || ps.Length!=10 || Num(me,"teamId")<=0 || ps.Any(x=>Num(x,"championId")<=0 || Num(x,"teamId")<=0))return null;
        long side=Num(me,"teamId");
        if(!ps.Contains(me)||ps.Count(x=>Num(x,"teamId")==side)!=5||ps.Select(x=>Num(x,"teamId")).Distinct().Count()!=2)return null;
        var lineup=ps.OrderBy(x=>x==me?0:Num(x,"teamId")==side?1:2).Select(x=>Num(x,"championId")).ToArray();
        foreach(var p in ps){
            long id=Num(p,"championId");
            if(id!=22 && id!=17 && id!=48)continue;
            var items=new List<long>();
            for(int i=0;i<=6;i++){
                var it=Num(Stats(p),"item"+i);
                if(it>0)items.Add(it);
            }
            list.Add(new Obj{{"h",id},{"side",p==me?0:Num(p,"teamId")==Num(me,"teamId")?1:2},
                {"items",items.ToArray()},{"hit",id==22?Augs(p).Contains("2087"):id==48&&Augs(p).Contains("2129")}});
        }
        string outcome=Str(Stats(me),"win").ToLowerInvariant();
        if(!new[]{"true","false","win","fail","loss","1","0"}.Contains(outcome))return null;
        return new Obj{{"t",start},{"lineup",lineup},{"picks",list},{"w",outcome=="true"||outcome=="win"||outcome=="1"}};
    }
    internal class Season {
        public readonly int year;
        readonly long from,to;
        public bool prior=false;
        public int count=0,incomplete=0,missingDates=0;
        long earliest=long.MaxValue,latest=0;
        readonly List<Obj> events=new List<Obj>();
        static readonly DateTime epoch=new DateTime(1970,1,1,8,0,0);
        public Season(int y){
            year=y;
            from=(long)(new DateTime(y,1,1)-epoch).TotalMilliseconds;
            to=(long)(new DateTime(y+1,1,1)-epoch).TotalMilliseconds;
        }
        public void Add(Obj row,Obj user){
            long t=Num(row,"gameCreation");if(t<=0)t=Num(row,"gameStartTimestamp");
            if(t>0&&t<10000000000L)t*=1000;
            if(t<=0){missingDates++;return;}
            if(t<from){prior=true;return;}
            if(t>=to)return;
            earliest=Math.Min(t,earliest);latest=Math.Max(t,latest);
            if(Num(row,"queueId")!=2400 && !new[]{"KIWI","KIWI_JADE"}.Contains(Str(row,"gameMode").ToUpperInvariant()))return;
            var me=Me(row,user,false);
            long duration=Num(row,"gameDuration");
            if(duration<=0)duration=Num(me,"timePlayed");
            if(duration>100000)duration/=1000;
            if(duration>0 && duration<180)return;
            var rec=Encounter(row,me,t);
            if(rec==null || duration<=0){incomplete++;return;}
            count++;
            events.Add(rec);
        }
        public Obj Output(string stop){
            return new Obj{{"year",year},{"n",count},{"events",events},{"prior",prior},{"reason",prior?"":stop},
                {"from",latest==0?"":epoch.AddMilliseconds(earliest).ToString("yyyy.MM.dd")},
                {"to",latest==0?"":epoch.AddMilliseconds(latest).ToString("yyyy.MM.dd")},{"missing",incomplete},{"undated",missingDates}};
        }
    }
    static Obj MoreSeason(Season season,Obj user,HashSet<string> seen,int offset,int pages,Func<int,int,Obj> page,Action<string> info,CancellationToken cancel,bool other,string stop,Func<int,int,Obj> tagged){
        var ids=new HashSet<string>(seen);
        while(!season.prior && stop=="" && pages<80){
            cancel.ThrowIfCancellationRequested();
            info("主报告已读取，另查 "+season.year+" 年相遇记录 · 第 "+(pages+1)+" 页");
            try{
                var rows=ListOf(Val(page(offset,100),"games"));
                if(rows.Length==0){stop="服务端没有返回更早的战绩";break;}
                int before=ids.Count;
                foreach(var record in rows){
                    if(other && Restricted(record))continue;
                    var row=Val(record,"json") as Obj??record;
                    long id=Num(row,"gameId");
                    var key=id>0?id.ToString():Str(Val(record,"metadata") as Obj,"match_id");
                    if(key=="" || !ids.Add(key))continue;
                    season.Add(row,user);
                }
                if(before==ids.Count){stop="没有更多可用的对局";break;}
                offset+=rows.Length;pages++;
            }catch(OperationCanceledException){throw;}
            catch(Exception e){stop=SafeReason(e);break;}
        }
        if(!season.prior && tagged!=null && stop=="服务端没有返回更早的战绩"){
            int extra=0,baseCount=season.count;
            for(int p=0;!season.prior&&p<40;p++){
                cancel.ThrowIfCancellationRequested();
                info("核对今年海斗队列 · 第 "+(p+1)+" 页");
                try{
                    var rows=ListOf(Val(tagged(extra,100),"games"));
                    if(rows.Length==0)break;
                    if(rows.Any(r=>Num(Val(r,"json") as Obj??r,"queueId")!=2400))break;
                    foreach(var record in rows){
                        if(other && Restricted(record))continue;
                        var row=Val(record,"json") as Obj??record;
                        long id=Num(row,"gameId");
                        if(id>0 && ids.Add(id.ToString()))season.Add(row,user);
                    }
                    extra+=rows.Length;
                }catch(OperationCanceledException){throw;}
                catch(Exception e){stop="队列核对未完成，"+SafeReason(e);break;}
            }
            info("海斗队列补充 "+(season.count-baseCount)+" 局。");
        }
        if(!season.prior&&stop=="")stop="达到历史分页上限";
        info("年度相遇 · 有效海斗 "+season.count+" 局，已查至上一年 "+season.prior+"，面板缺失 "+season.incomplete+"。"+stop);
        return season.Output(stop);
    }
}
