'use strict';
// Is it working? Counts whole sentences that were right at the first try, the kinds of mistakes, and the results of the monthly test.
// Numbers only, no sentences. It describes this learner over time and is no official level.
window.Progress=(()=>{
  const key='graz.progress.v1',keep=400,pause=30,kinds=6,levels=['A1','A2','B1','B2'];
  const today=()=>{const n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/86400000);};
  // Day, practice sentences, right at once, mistakes by kind, replies in calls, their words, corrected replies, mistakes by kind.
  const width=3+kinds+3+kinds,blank=()=>({days:[],exams:[]});
  let memory=blank(),temporary=false;
  const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  function read(){
    if(temporary)return memory;
    let v;
    try{v=localStorage.getItem(key);}catch{temporary=true;return memory;}
    try{v=JSON.parse(v);}catch{v=null;}
    const d=blank(),now=today();
    if(Array.isArray(v?.days))for(const row of v.days.slice(-keep))
      if(Array.isArray(row)&&row.length===width&&whole(row[0],now+1)&&row.slice(1).every(n=>whole(n,1e5))&&row[2]<=row[1]&&(!d.days.length||row[0]>d.days.at(-1)[0]))d.days.push(row.slice());
    // Day, set, then the parts: per cent for every repeated sentence, points for every spoken one, right or wrong for every message, mistakes.
    if(Array.isArray(v?.exams))for(const e of v.exams.slice(-60))
      if(Array.isArray(e)&&e.length===6&&whole(e[0],now+1)&&whole(e[1],3)&&[[2,15,100],[3,18,2],[4,8,1],[5,kinds,200]].every(([k,n,max])=>Array.isArray(e[k])&&e[k].length===n&&e[k].every(x=>whole(x,max))))d.exams.push(e);
    return memory=d;
  }
  function save(d){
    memory=d;
    if(temporary)return;
    try{localStorage.setItem(key,JSON.stringify(d));}catch{temporary=true;}
  }
  function reset(){memory=blank();try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}}
  function count(change){
    const d=read(),day=today();let row=d.days.at(-1);
    if(!row||row[0]!==day){row=[day,...Array(width-1).fill(0)];d.days.push(row);if(d.days.length>keep)d.days.shift();}
    change(row);save(d);
  }
  const add=(row,from,errors)=>{for(const t of new Set(errors.map(e=>e.t))){const k=window.Grammar.kinds.indexOf(t);if(k>=0)row[from+k]++;}};
  // The first try at a practice sentence.
  function practice(ok,errors=[]){count(row=>{row[1]++;if(ok)row[2]++;add(row,3,errors);});}
  // A reply in a call, and Markus's correction of it.
  function reply(line){const n=window.Grammar.words(line).filter(t=>/[\p{L}\d]/u.test(t.raw)).length;if(n)count(row=>{row[3+kinds]++;row[4+kinds]+=n;});}
  function corrected(model,line){
    const {ok,errors,share}=window.Grammar.check(model,[line]);
    // A model that has little to do with the reply is a new sentence and not a correction.
    if(ok||share<.4)return;
    count(row=>{row[5+kinds]++;add(row,6+kinds,errors);});
  }
  // One number per part, the part by level of its structures, and a careful level: the highest one that holds together with all below it.
  function summary(e){
    if(!e)return null;
    const [day,set,repeat,speak,listen,errors]=e,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
    const parts=[mean(repeat),mean(speak)*50,mean(listen)*100].map(Math.round),sizes=[5,6,4,3];let from=0;
    const by=sizes.map(n=>Math.round(mean(speak.slice(from,from+=n))*50));
    let level=-1;while(level+1<by.length&&by[level+1]>=60)level++;
    return {day,set,parts,total:Math.round(mean(parts)),by,level,errors};
  }
  function exam(result){const d=read();d.exams.push([today(),result.set,result.repeat,result.speak,result.listen,result.errors]);save(d);return summary(d.exams.at(-1));}
  const exams=()=>read().exams.map(summary);
  // The sets take turns. A new test makes sense after a month.
  function next(){const all=read().exams,last=all.at(-1);return {set:last?(last[1]+1)%4:0,days:last?Math.max(0,last[0]+pause-today()):0,first:!last};}
  // Mistakes per hundred sentences in the last `span` days and in the same time before.
  function mistakes(span=30){
    const now=today(),rows=read().days,of=(from,to)=>{
      const part=rows.filter(r=>r[0]>now-from&&r[0]<=now-to),sum=k=>part.reduce((n,r)=>n+r[k],0),all=sum(1)+sum(3+kinds);
      return {all,right:sum(2),practice:sum(1),replies:sum(3+kinds),words:sum(4+kinds),by:Array.from({length:kinds},(_,k)=>sum(3+k)+sum(6+kinds+k))};
    },a=of(span,0),b=of(span*2,span);
    return {...a,list:window.Grammar.kinds.map((k,i)=>({name:window.Grammar.names[k],n:a.by[i],rate:a.all?Math.round(a.by[i]/a.all*100):0,before:b.all>=20?Math.round(b.by[i]/b.all*100):null}))
      .filter(x=>x.n||x.before).sort((x,y)=>y.n-x.n),length:a.replies?Math.round(a.words/a.replies*10)/10:0,
      share:a.practice?Math.round(a.right/a.practice*100):null,shareBefore:b.practice>=20?Math.round(b.right/b.practice*100):null};
  }
  return {practice,reply,corrected,exam,exams,next,mistakes,summary,reset,levels,get temporary(){return temporary;}};
})();
