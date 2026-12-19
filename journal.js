'use strict';
// Daily totals only. No sentences, names, sound or language level.
window.Journal=(()=>{
  const key='graz.journal.v1',keep=60,kinds=10;
  // Calendar day in the learner's own time zone, so a late call still belongs to the evening it was made.
  const today=()=>{const n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/86400000);};
  const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const blank=()=>({days:[],areas:[]});
  let memory=blank(),temporary=false,call=null,latest=null;
  function read(){
    if(temporary)return memory;
    let v;
    try{v=localStorage.getItem(key);}catch{temporary=true;return memory;}
    try{v=JSON.parse(v);}catch{v=null;}
    const d=blank(),now=today();
    // Day, counted replies, replies that supplied the requested detail, calls.
    if(Array.isArray(v?.days))for(const row of v.days.slice(-keep)){
      if(!Array.isArray(row)||row.length!==4||!whole(row[0],now+1)||!row.slice(1).every(n=>whole(n,1e5))||row[2]>row[1])continue;
      if(!d.days.length||row[0]>d.days.at(-1)[0])d.days.push(row.slice());
    }
    // Per kind of question: supplied without a model, on how many days, last day.
    if(Array.isArray(v?.areas))for(let i=0;i<kinds;i++){
      const a=v.areas[i];
      if(Array.isArray(a)&&a.length===3&&whole(a[0],1e6)&&whole(a[1],a[0])&&whole(a[2],now+1))d.areas[i]=a.slice();
    }
    return memory=d;
  }
  function save(d){
    memory=d;
    if(temporary)return;
    try{localStorage.setItem(key,JSON.stringify({days:d.days,areas:Array.from({length:kinds},(_,i)=>d.areas[i]||[0,0,0])}));}catch{temporary=true;}
  }
  function begin(){call={replies:0,areas:new Set(),counted:false};}
  function add(result){
    if(!call||!result?.counted)return;
    const d=read(),day=today(),area=whole(result.area,kinds-1)?result.area:-1;
    let row=d.days.at(-1);
    if(!row||row[0]!==day){row=[day,0,0,0];d.days.push(row);if(d.days.length>keep)d.days.shift();}
    row[1]++;call.replies++;
    if(!call.counted){row[3]++;call.counted=true;}
    if(area>=0){
      row[2]++;call.areas.add(area);
      const a=d.areas[area]||=[0,0,0];
      a[0]++;
      if(a[2]!==day){a[1]++;a[2]=day;}
    }
    save(d);
  }
  function end(){
    if(call)latest={replies:call.replies,areas:[...call.areas]};
    call=null;
    return latest;
  }
  function reset(){
    call=latest=null;memory=blank();
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
  }
  const last=()=>latest;
  // Every day of the period, including the ones without a call.
  function trend(length=14){
    const d=read(),now=today(),rows=new Map(d.days.map(r=>[r[0],r]));
    const days=Array.from({length},(_,k)=>{
      const day=now-length+1+k,[,replies=0,solo=0,calls=0]=rows.get(day)||[];
      return {day,replies,solo,calls};
    });
    const sum=(from,to)=>d.days.reduce((n,r)=>r[0]>now-from&&r[0]<=now-to?n+r[1]:n,0);
    return {days,week:sum(7,0),before:sum(14,7),any:d.days.length>0,temporary};
  }
  // Firm means at least three times and on two different days. It describes practice, not a level.
  function known(){
    const {areas}=read();
    return areas.map((a,area)=>a&&a[0]?{area,times:a[0],days:a[1],firm:a[0]>=3&&a[1]>=2}:null).filter(Boolean)
      .sort((a,b)=>b.firm-a.firm||b.times-a.times);
  }
  return {begin,add,end,reset,last,trend,known};
})();
