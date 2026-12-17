using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Reflection;
using System.Text;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class ReportReader {
    // Only include relevant artwork in a portable report. The atlas itself contains no user data.
    static string Artwork(Obj d) {
        var games=ListOf(Val(d,"games"));
        var group=Str(d,"kind")=="squad";
        var players=group?games.SelectMany(g=>ListOf(Val(g,"team"))).ToArray():games;
        var big=new HashSet<string>();
        var small=new HashSet<string>(players.Where(p=>group||Num(p,"penta")>0).Select(p=>Str(p,"h")));
        Action<Obj> mark=p=>{if(p!=null)big.Add(Str(p,"h"));};
        foreach(var p in players.OrderByDescending(p=>Num(p,"penta")).ThenByDescending(p=>Num(p,"k")).Where(p=>Num(p,"penta")>0).Take(10))mark(p);
        foreach(var key in new[]{"k","dmg","a","taken","gold","d"})mark(players.OrderByDescending(p=>Num(p,key)).FirstOrDefault());
        if(!group){
            foreach(var e in ListOf(Val(Val(d,"season") as Obj,"events"))){
                var ids=Val(e,"lineup") as System.Collections.IEnumerable;
                if(ids!=null)foreach(var id in ids)small.Add(Convert.ToString(id));
            }
            foreach(var id in new[]{"16","17","22","48"})big.Add(id);
            mark(games.OrderBy(g=>Num(g,"t")).FirstOrDefault());
            mark(games.OrderByDescending(g=>Num(g,"t")).FirstOrDefault());
            foreach(var x in players.GroupBy(p=>Str(p,"h")).Where(a=>a.Count()>=5).OrderByDescending(a=>a.Count(p=>Str(p,"w")=="1"||Str(p,"w")=="True")*1.0/a.Count()).Take(2))big.Add(x.Key);
        } else {
            foreach(var x in players.GroupBy(p=>Str(p,"i")).OrderByDescending(a=>a.Count()).Take(6)){
                big.Add(x.GroupBy(p=>Str(p,"h")).OrderByDescending(a=>a.Count()).First().Key);
                mark(x.OrderByDescending(p=>Num(p,"dmg")).First());
            }
        }
        foreach(var x in players.GroupBy(p=>Str(p,"h")).OrderByDescending(a=>a.Count()).Take(10))big.Add(x.Key);
        var output=new Obj();
        using(var br=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("atlas"))){
            var index=Json().Deserialize<Obj>(Encoding.UTF8.GetString(br.ReadBytes(br.ReadInt32())));
            long start=br.BaseStream.Position;
            foreach(var item in index){
                var k=item.Key;
                if(k[0]=='s'||k[0]=='m'){
                    string id=k.Substring(1).Split('-')[0];
                    if(k[0]=='s'?!big.Contains(id):(!small.Contains(id)||big.Contains(id)))continue;
                    k="s"+k.Substring(1);
                }
                var m=(Obj)item.Value;
                br.BaseStream.Position=start+Num(m,"offset");
                output[k]=new[]{Str(m,"title"),"data:image/webp;base64,"+Convert.ToBase64String(br.ReadBytes((int)Num(m,"length")))};
            }
        }
        var serializer=Json();serializer.MaxJsonLength=100000000;
        return serializer.Serialize(output).Replace("<","\\u003c");
    }
}
