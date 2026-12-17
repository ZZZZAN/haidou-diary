using System;
using System.Linq;
using System.Collections.Generic;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class ReportReader {
    // Keys are only used while collecting games. Exports contain report-local seat numbers.
    sealed class SquadBook {
        readonly List<Obj> rows=new List<Obj>();
        readonly List<string> names=new List<string>();
        readonly Dictionary<string,int> seats=new Dictionary<string,int>();
        readonly List<string[]> opponents=new List<string[]>();
        int missed,missingNames;
        public SquadBook(Obj owner){names.Add(Name(owner)==""?"本人":Name(owner));}
        static string Key(Obj id,string name){
            string uid=Str(id,"puuid");
            if(uid!="" && uid!="-1" && uid.Trim('0','-')!="")return "p"+uid;
            if(Num(id,"summonerId")>0)return "s"+Num(id,"summonerId");
            return name.Contains("#")?"n"+name.ToUpperInvariant():"";
        }
        public void Add(Obj detail,Obj owner,Obj item){
            var me=Me(detail,owner,false);
            var all=ListOf(Val(detail,"participants"));
            var side=Num(me,"teamId");
            var team=all.Where(x=>Num(x,"teamId")==side).ToArray();
            if(me==null||side==0||team.Length!=5||all.Length!=10||team.Any(x=>Num(x,"championId")<=0||new[]{"kills","deaths","assists","totalDamageDealtToChampions","totalDamageTaken"}.Any(k=>Str(Stats(x),k)==""))){missed++;return;}
            var members=new List<Obj>();
            var vs=new List<string>();
            var used=new HashSet<int>();
            foreach(var x in all){
                var id=Identity(detail,x);
                string who=Name(id),key=Key(id,who);
                if(Num(x,"teamId")!=side){if(key!="")vs.Add(key);continue;}
                int seat=0;
                if(x!=me){
                    if(key==""||who==""||new[]{"匿名玩家","未知","Unknown","匿名召唤师"}.Contains(who.Split('#')[0]))seat=-1;
                    else if(!seats.TryGetValue(key,out seat)){
                        seat=names.Count;names.Add(who);seats.Add(key,seat);
                    }
                    if(seat<0||!used.Add(seat)){seat=-1;missingNames++;}
                }
                var st=Stats(x);
                members.Add(new Obj{{"i",seat},{"h",Num(x,"championId")},{"k",Num(st,"kills")},{"d",Num(st,"deaths")},{"a",Num(st,"assists")},
                    {"dmg",Num(st,"totalDamageDealtToChampions")},{"taken",Num(st,"totalDamageTaken")},{"penta",Val(st,"pentaKills")},{"aug",Augs(x)}});
            }
            var maxima=new Obj();
            foreach(var key in new[]{"dmg","taken","k","d"})maxima[key]=members.Max(p=>Num(p,key));
            rows.Add(new Obj{{"t",item["t"]},{"sec",item["sec"]},{"w",item["w"]},{"team",members.Where(p=>Num(p,"i")>=0).ToArray()},{"max",maxima}});
            opponents.Add(vs.ToArray());
        }
        public Obj Finish(int scanned,string source,List<string> notes){
            if(names.Count<2)throw new NoMatches("没有可识别的同队成员。请尝试扩大范围，或稍后重新查询完整对局。");
            if(missed>0)notes.Add(missed+" 场缺少完整的队伍面板，未计入多人报告。");
            if(missingNames>0)notes.Add(missingNames+" 个队友席位无法确认身份，保留队内最高值，选人时跳过。");
            for(int j=0;j<rows.Count;j++)rows[j]["vs"]=opponents[j].Where(k=>seats.ContainsKey(k)).Select(k=>seats[k]).Distinct().ToArray();
            return new Obj{{"kind","squad"},{"scanned",scanned},{"source",source},{"roster",names.ToArray()},{"games",rows},{"notes",notes},{"demo",false}};
        }
    }
    public static void HideSquad(Obj data){
        var names=(string[])data["roster"];
        for(int i=0;i<names.Length;i++)names[i]=i==0?"本人":"队友 "+i.ToString("00");
    }
}
