using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Threading;
using Obj=System.Collections.Generic.Dictionary<string,object>;

class Tests{
    static Obj Fake(int id,bool full){
        var participants=new List<Obj>();var ids=new List<Obj>();
        for(int i=full?0:3;i<(full?10:4);i++){
            var stats=new Obj{{"win",id%3==0},{"kills",i+1},{"deaths",i+2},{"assists",i+4},{"totalDamageDealtToChampions",11000+i*5},{"totalDamageTaken",13000+i},{"playerAugment1",1001},{"playerAugment2",1004}};
            participants.Add(new Obj{{"participantId",i},{"teamId",i<5?100:200},{"championId",i+1},{"stats",stats}});
            ids.Add(new Obj{{"participantId",i},{"player",new Obj{{"puuid","test-puuid-"+i},{"gameName","队友"+i},{"tagLine","111"}}}});
        }
        var g=new Obj{{"gameId",id},{"gameCreation",1795010101000L-3600000L*id},{"gameDuration",id==2?90:1100},{"queueId",id%2==0?2400:450},{"participants",participants},{"participantIdentities",ids}};
        return ReportReader.Json().Deserialize<Obj>(ReportReader.Json().Serialize(g));
    }
    static int pages=0;
    static Obj Get(string path){
        if(path.Contains("summoner/v1"))return new Obj{{"puuid","test-puuid-3"},{"gameName","测试</script>账号"},{"tagLine","343"}};
        if(path.Contains("matches?")){
            int index=int.Parse(path.Split('=')[1].Split('&')[0]);
            pages++;
            var rows=Enumerable.Range(index+1,20).Select(i=>Fake(i,false)).ToArray();
            return new Obj{{"games",new Obj{{"games",rows}}}};
        }
        int id=int.Parse(path.Split('/').Last());
        if(id==4)throw new Exception();
        return Fake(id,true);
    }
    static void Check(bool b){if(!b)throw new Exception("failed");}
    static int Main(){
        try{Run();return 0;}catch(Exception e){
            for(;e!=null;e=e.InnerException)Console.WriteLine(e.GetType().FullName+" "+e.Message);
            return 1;
        }
    }
    static void Run(){
        var self=new Obj{{"puuid","self"}};
        var subject=new Obj{{"puuid","other"},{"gameName","同区测试"},{"tagLine","123"},{"privacy","PUBLIC"}};
        Check(ReportReader.Lookup(path=>path.Contains("alias/lookup")?new Obj{{"puuid","other"}}:subject,"同区测试＃123",self)==subject);
        bool mismatch=false,blocked=false;
        try{ReportReader.Lookup(path=>subject,"同区测试#321",self);}catch{mismatch=true;}
        subject["privacy"]="PRIVATE";
        try{ReportReader.Lookup(path=>subject,"同区测试#123",self);}catch{blocked=true;}
        Check(mismatch&&blocked);
        var players=Enumerable.Range(0,10).Select(i=>new Obj{{"championId",i==0?22:i==1?17:i==7?48:99},{"teamId",i<5?100:200},{"puuid",i==0?"self":"other"+i},{"win",i<5},{"playerAugment1",i==0?2087:i==7?2129:1001},{"item0",3118},{"item1",4005}}).ToArray();
        var current=new Obj{{"gameDuration",1200},{"gameCreation",1780200000000L},{"participants",players},{"queueId",2400},{"gameId",1}};
        var annual=new ReportReader.Season(2026);
        annual.Add(current,self);
        var yearly=annual.Output("test");
        var ev=((List<Obj>)yearly["events"]).Single();
        var hits=(List<Obj>)ev["picks"];
        Check(((long[])ev["lineup"]).SequenceEqual(new long[]{22,17,99,99,99,99,99,48,99,99}));
        var otherSeason=new ReportReader.Season(2026);
        var shuffled=Enumerable.Range(0,10).Select(i=>new Obj{{"championId",100+i},{"teamId",i<5?100:200},{"puuid",i==8?"self":"unrelated"+i},{"win",i<5}}).ToArray();
        var otherGame=new Obj{{"gameDuration",1210},{"gameCreation",1780200000000L},{"participants",shuffled},{"queueId",2400}};
        otherSeason.Add(otherGame,self);
        var anonymous=((List<Obj>)otherSeason.Output("")["events"]).Single();
        Check(((long[])anonymous["lineup"]).SequenceEqual(new long[]{108,105,106,107,109,100,101,102,103,104}));
        Check(!(bool)anonymous["w"] && ((List<Obj>)anonymous["picks"]).Count==0 && !ReportReader.Json().Serialize(anonymous).Contains("unrelated"));
        shuffled[0]["teamId"]=200;
        otherSeason.Add(otherGame,self);
        Check(otherSeason.count==1 && otherSeason.incomplete==1);
        Check((bool)ev["w"]&&(int)hits[0]["side"]==0&&(int)hits[1]["side"]==1&&(int)hits[2]["side"]==2&&(bool)hits[0]["hit"]&&(bool)hits[2]["hit"]);
        current["gameCreation"]=1767100000000L;annual.Add(current,self);
        Check(annual.count==1 && annual.prior && !ReportReader.Json().Serialize(yearly).Contains("puuid"));
        Console.WriteLine("PASS: lookup validation, privacy rejection, team sides, annual boundaries, targeted augments.");
        Console.WriteLine(ReportReader.Json().Serialize(Fake(3,false)).Substring(0,90));
        var d=ReportReader.Read(Get,1000,x=>{},CancellationToken.None,false,false);
        var g=(List<Obj>)d["games"];
        Console.WriteLine("read "+g.Count+" in "+pages);
        Check((int)d["scanned"]==1000 && pages==50 && g.Count==499);
        Check(g[0]["board"]==null && (long)g[1]["h"]==4 && ((string[])g[1]["mates"]).Length==4);
        Check(((object[])g[1]["board"]).Length==10 && ((string[])g[1]["aug"])[0]=="1001");
        var html=ReportReader.Render(d);
        Check(html.Contains("梦想成真")&&html.Contains("wishCount")&&html.Contains("wishPicks")&&!html.Contains("@@INITIALS@@")&&!html.Contains("@@ALIASES@@"));
        Check(!html.Contains("test-puuid-")&&!html.Contains("测试</script>")&&!html.Contains("@@DATA@@"));
        File.WriteAllText("local-test.html",html);
        var one=ReportReader.Read(p=>p.Contains("matches?")?Get("/matches?begIndex=0&endIndex=19"):Get(p),1000,x=>{},CancellationToken.None,false);
        Check((int)one["scanned"]==20);
        Check((string)one["source"]=="LCU");
        Check(ReportReader.PickHost("HN1","")=="hn1-k8s-sgp.lol.qq.com");
        Check(ReportReader.PickHost("","https://nj100-bcs-internal.lol.qq.com:28088")=="nj100-sgp.lol.qq.com");
        bool rejected=false;
        try{ReportReader.PickHost("","https://hn1-k8s.lol.qq.com.example.com/");}catch{rejected=true;}
        Check(rejected);
        var account=Get("/lol-summoner/v1/current-summoner");
        int calls=0;
        Func<int,int,Obj> fetch=(offset,count)=>{
            calls++;
            var rows=Enumerable.Range(offset+1,Math.Min(73,count)).Select(n=>{
                var game=Fake(n==74?73:n,true);
                return new Obj{{"metadata",new Obj()},{"json",game}};
            }).ToArray();
            return new Obj{{"games",rows}};
        };
        var sgp=ReportReader.ReadSgp(account,1000,fetch,x=>{},CancellationToken.None);
        Check((string)sgp["source"]=="SGP" && (int)sgp["scanned"]==1000 && calls==14);
        Check(((List<Obj>)sgp["games"]).Count==498);
        Check(!ReportReader.Render(sgp).Contains("test-puuid"));
        var squad=ReportReader.ReadSgp(account,1000,fetch,x=>{},CancellationToken.None,false,false,null,true);
        var shared=(List<Obj>)squad["games"];
        Check(shared.Count==498 && ((string[])squad["roster"]).Length==5 && ((Obj[])shared[0]["team"]).Length==5);
        Check((long)((Obj)shared[0]["max"])["k"]==5);
        var groupHtml=ReportReader.Render(squad);
        Check(!groupHtml.Contains("梦想成真")&&!groupHtml.Contains("wishCount")&&!groupHtml.Contains("test-puuid")&&!groupHtml.Contains("测试</script>")&&!groupHtml.Contains("队友7#111")&&groupHtml.Contains("多人开黑"));
        File.WriteAllText("squad-test.html",groupHtml);
        var localSquad=ReportReader.Read(Get,20,x=>{},CancellationToken.None,false,false,"ignored",false,true);
        Check(((List<Obj>)localSquad["games"]).Count==8);
        ReportReader.HideSquad(localSquad);
        Check(!ReportReader.Render(localSquad).Contains("#111")&&!ReportReader.Render(localSquad).Contains("#343"));
        Check(ReportReader.Render(ReportReader.Json().Deserialize<Obj>(ReportReader.Resource("squadDemo"))).Contains("多人开黑"));
        Console.WriteLine("PASS: squad SGP / LCU, personal scope, anonymous export and exclusions.");
        var partial=ReportReader.ReadSgp(account,1000,(offset,count)=>fetch(0,count),x=>{},CancellationToken.None);
        Check((int)partial["scanned"]==73);
        Console.WriteLine("PASS: SGP routing, short pages, overlapping records, exact 1000, repeated pages and LCU fallback.");
        Check(((List<string>)one["notes"]).Any(s=>s.Contains("20 局后")));
        g.RemoveRange(1,g.Count-1);
        File.WriteAllText("sparse.html",ReportReader.Render(d));
        Check(ReportReader.Render(ReportReader.Json().Deserialize<Obj>(ReportReader.Resource("demo"))).Contains("晚风过桥"));
        Check(ReportReader.FindLock()==null||File.Exists(ReportReader.FindLock()));
        File.WriteAllText("../outputs/多人开黑报告示例.html",ReportReader.Render(ReportReader.Json().Deserialize<Obj>(ReportReader.Resource("squadDemo"))));
        File.WriteAllText("../outputs/海斗报告示例.html",ReportReader.Render(ReportReader.Json().Deserialize<Obj>(ReportReader.Resource("demo"))));
        Console.WriteLine("PASS: 1000 records / 50 pages, filtering, fallback, duplicate page, safe rendering, demo.");
    }
}
