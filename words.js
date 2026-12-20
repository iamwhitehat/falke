'use strict';
// A thousand words, always inside a sentence. Every meeting with a word is a test first and a lesson only after a miss.
// Each word has its own schedule in this browser. Nothing the learner says is stored.
window.Words=(()=>{
  const key='graz.words.v1',list=window.FALKE_WORDS||[],lesson=25;
  // Days until the next test, by the number of successes in a row. A word known at first sight starts at the fourth step.
  const intervals=[1,3,7,16,35,80,180],sure=3;
  // Parts of a drive until a word is heard again, by how often it has been heard.
  const echoes=[0,1,2,4,8,16];
  const today=()=>{const n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/86400000);};
  const all=list.map((_,i)=>i),place=new Map(list.map((w,i)=>[w[0],i]));
  const bare=text=>text.replace(/\*/g,'');
  // step: new words per round. part: parts of a drive so far. fresh: day and number of words first heard in the car.
  const blank=()=>({step:12,part:0,fresh:[0,0],words:{}});
  let memory=blank(),temporary=false,tally={seen:0,sure:0};
  function read(){
    if(temporary)return memory;
    let v;
    try{v=localStorage.getItem(key);}catch{temporary=true;return memory;}
    try{v=JSON.parse(v);}catch{v=null;}
    const d=blank(),day=today(),int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
    if(int(v?.step,24)&&v.step>=6)d.step=v.step;
    if(int(v?.part,1e6))d.part=v.part;
    if(Array.isArray(v?.fresh)&&int(v.fresh[0],day+1)&&int(v.fresh[1],list.length))d.fresh=[v.fresh[0],v.fresh[1]];
    // Due day, successes in a row, part of the drive it was last heard in, times heard there.
    for(const [head,row] of Object.entries(v?.words||{}))
      if(place.has(head)&&Array.isArray(row)&&row.length===4&&int(row[0],day+181)&&int(row[1],intervals.length)&&int(row[2],d.part)&&int(row[3],1000))d.words[head]=row.slice();
    return memory=d;
  }
  function save(d){
    memory=d;
    if(temporary)return;
    try{localStorage.setItem(key,JSON.stringify(d));}catch{temporary=true;}
  }
  function reset(){
    call=null;last=[];tally={seen:0,sure:0};memory=blank();
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
  }
  const row=(d,i)=>d.words[list[i][0]];
  // The order of learning. The side-clause sentences stand at the end of the list and come up one by one from early on.
  const main=1000,path=[];
  for(let i=0,extra=main;i<Math.min(main,all.length);i++){path.push(i);if(i%8===7&&extra<all.length)path.push(extra++);}
  const unseen=d=>path.filter(i=>!row(d,i));
  const waiting=(d,day)=>all.filter(i=>row(d,i)?.[0]&&row(d,i)[0]<=day);
  function set(d,i,steps){
    const old=row(d,i)||[0,0,0,0],n=Math.min(steps,intervals.length);
    // After the longest interval the word is finished.
    d.words[list[i][0]]=[n<intervals.length?today()+intervals[n]:0,n,old[2],old[3]];
  }
  // 2 at once, 1 only with a hint, 0 not known.
  function grade(i,result){
    const d=read(),old=row(d,i);
    if(!old){tally.seen++;if(result===2)tally.sure++;}
    set(d,i,result===2?old?old[1]+1:sure:result===1?old?Math.max(1,old[1]-1):1:0);
    save(d);
  }
  // First the words of the next conversation, then due words with new ones spread between them.
  // Someone who knows most new words gets through them faster.
  function round(needs=[]){
    const d=read(),day=today();
    if(tally.seen>4){
      const part=tally.sure/tally.seen;
      d.step=part>=.75?Math.min(24,d.step+6):part<.4?Math.max(6,d.step-4):d.step;
      tally={seen:0,sure:0};save(d);
    }
    const ahead=needs.map(h=>place.get(h)).filter(i=>i!==undefined&&(!row(d,i)||row(d,i)[0]&&row(d,i)[0]<=day)).slice(0,5),other=i=>!ahead.includes(i);
    const due=waiting(d,day).filter(other).sort((a,b)=>row(d,a)[1]-row(d,b)[1]||row(d,a)[0]-row(d,b)[0]).slice(0,14);
    const fresh=unseen(d).filter(other).slice(0,Math.max(0,(due.length>10?Math.min(d.step,6):d.step)-ahead.length)),order=[];
    while(due.length||fresh.length)order.push(fresh.length&&due.length/fresh.length<=order.length%3?fresh.shift():(due.shift()??fresh.shift()));
    return [...ahead,...order].map(i=>({i,word:list[i][0],meaning:list[i][1],de:list[i][2],sl:list[i][3],fresh:!row(d,i),ahead:ahead.includes(i),again:0}));
  }
  const clean=text=>(text.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]);
  // The whole sentence has to be right: words, articles, endings and order. A missing word gets its first letters,
  // any other mistake is only named, so that the learner can correct it alone.
  function judge(i,heard){
    const g=window.Grammar,r=g.check(list[i][2],heard),e=r.errors[0];
    return {ok:r.ok,heard:r.heard,errors:r.errors.map(x=>({t:x.t,how:x.how})),target:r.target,
      pairs:r.notes.filter(n=>n.got).map(n=>[n.want,n.got]).slice(0,2),
      hint:!e?'':r.target?g.hint(e):'Namig: '+hint(i),why:!e?'':g.why(e)};
  }
  // First letters with the article, so the gender is part of what is recalled.
  function hint(i){
    const [,article='',word]=/^(?:(der|die|das|sich) )?(.+)$/.exec(list[i][0]);
    return (article?article+' ':'')+word.slice(0,word.length>6?3:word.length>3?2:1)+'…';
  }
  // Conversation. A due word counts as a success when the learner uses it before Markus does and the reply is not corrected.
  let call=null,last=[];
  const forms=new Map();
  list.forEach(([head,,de],i)=>{
    const marked=[...de.matchAll(/\*([^*]+)\*/g)],word=clean(head.replace(/^(?:der|die|das) /,''));
    for(const w of [word.length===1&&word[0],marked.length===1&&clean(marked[0][1]).length===1&&clean(marked[0][1])[0]])
      if(w&&!forms.has(w))forms.set(w,i);
  });
  function begin(){call={models:[],used:new Set(),open:[]};}
  function end(){if(call)last=[...call.used].map(i=>list[i][0].replace(/^(?:der|die|das) /,''));call=null;}
  function agent(line,corrected=false){
    if(!call)return;
    if(call.open.length&&!corrected){const d=read();for(const i of call.open)if(row(d,i)){set(d,i,row(d,i)[1]+1);call.used.add(i);}save(d);}
    call.open=[];call.models=[new Set(clean(line)),...call.models].slice(0,4);
  }
  function user(line){
    if(!call)return;
    const d=read(),day=today();
    for(const w of new Set(clean(line))){
      const i=forms.get(w),old=i===undefined?null:row(d,i);
      if(old?.[0]&&old[0]<=day&&!call.used.has(i)&&!call.open.includes(i)&&!call.models.some(m=>m.has(w)))call.open.push(i);
    }
  }
  // Markus had to correct this word. It is asked in its sentence again today.
  function again(word){
    const i=forms.get(clean(word)[0]);
    if(i===undefined)return;
    const d=read(),old=row(d,i)||[0,0,0,0];
    d.words[list[i][0]]=[today(),Math.min(old[1],1),old[2],old[3]];save(d);
  }
  // Words for Markus to bring up, those that fit the scene first. He creates the need, the learner has to find the word.
  function context(needs=[]){
    const d=read(),fits=i=>needs.includes(list[i][0]);
    const now=all.filter(i=>{const r=row(d,i);return r&&r[0]&&r[1]<sure&&(list[i][0].length>5||fits(i));})
      .sort((a,b)=>fits(b)-fits(a)||row(d,a)[0]-row(d,b)[0]).slice(0,6).map(i=>list[i][0]);
    return now.length<2?'':'Words I am learning now: '+now.join(', ')+'. Create situations in the scene where I need two or three of them. Never say them before I do.';
  }
  // One part of a drive: words that are due to be heard again, then new ones. The plan works on a copy,
  // so several parts can be laid out ahead and only count once they have been played.
  function part(d){
    const day=today(),n=d.part+1;
    if(d.fresh[0]!==day)d.fresh=[day,0];
    const late=i=>{const [due,steps,at,times]=row(d,i);
      if(steps>=sure)return -1;
      return times?times<echoes.length?n-at-echoes[times]:-1:due<=day?1:-1;};
    // Ten new words, then fewer with every part of the day, so that repetition takes over.
    const so=d.fresh[1],fresh=unseen(d).slice(0,so<10?10:so<18?8:so<24?6:so<32?4:0);
    const review=all.filter(i=>row(d,i)&&late(i)>=0).sort((a,b)=>late(b)-late(a)||row(d,a)[1]-row(d,b)[1]).slice(0,fresh.length?14:20);
    // Never an empty part: go back to what was heard least.
    if(review.length+fresh.length<8)for(const i of all.filter(i=>row(d,i)&&!review.includes(i)).sort((a,b)=>row(d,a)[1]-row(d,b)[1]||row(d,a)[2]-row(d,b)[2]).slice(0,12-review.length-fresh.length))review.push(i);
    return {n,review,fresh};
  }
  function hear(d,i,n){
    const day=today(),old=row(d,i);
    if(!old){
      if(d.fresh[0]!==day)d.fresh=[day,0];
      d.fresh[1]++;
    }
    // A new word is due at once: hearing it is not yet knowing it.
    d.words[list[i][0]]=old?[old[0],old[1],n,old[3]+1]:[day,0,n,1];
    d.part=Math.max(d.part,n);
  }
  function ride(parts=1){
    const d=JSON.parse(JSON.stringify(read())),plan=[];
    while(plan.length<parts){
      const p=part(d);
      if(!p.review.length&&!p.fresh.length)break;
      for(const i of [...p.review,...p.fresh])hear(d,i,p.n);
      d.part=p.n;plan.push(p);
    }
    return plan;
  }
  function heard(i,n){const d=read();if(row(d,i)?.[2]===n)return;hear(d,i,n);save(d);}
  function know(i){const d=read(),old=row(d,i);set(d,i,Math.max(sure,old?.[1]||0));save(d);}
  function profile(){
    const d=read(),day=today(),rows=Object.values(d.words),firm=rows.filter(r=>r[1]>=sure).length;
    return {total:list.length,firm,learning:rows.length-firm,due:waiting(d,day).length,tomorrow:waiting(d,day+1).length,temporary};
  }
  const lines=()=>list.map(w=>[bare(w[2]),bare(w[3])]);
  return {round,grade,judge,hint,begin,end,agent,user,again,context,ride,heard,know,profile,reset,lines,lesson,used:()=>last};
})();
