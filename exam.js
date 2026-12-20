'use strict';
// The monthly test, about ten minutes and without a call. Three parts: repeat what you hear, say it in German, understand a message.
// One try each and no feedback on the way, so that two tests a month apart can be compared.
window.Exam=(()=>{
  const first=91,parts=['repeat','speak','listen'];
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  let engine={clip:(n,k)=>window.Clips?.piece(n,k)??false,say:(text,rate)=>window.Solo.say(text,rate),hear:(...a)=>window.Solo.hear(...a),pause},run=null;
  const changed=()=>run?.onChange();
  const tasks=()=>window.FALKE_TASKS[run.set],list=()=>tasks()[parts[run.part]];
  function begin(onChange){
    stop();
    run={set:window.Progress.next().set,part:0,at:0,state:'intro',repeat:[],speak:[],listen:[],errors:Array(window.Grammar.kinds.length).fill(0),weak:0,plays:0,order:[],trouble:'',onChange,turn:0,result:null};
    window.Clips?.load(first+run.set).catch(()=>{});
    changed();
  }
  function stop(){if(!run)return;run.turn++;run=null;window.Clips?.stop();window.Solo?.hush?.();}
  // Share of the model that came back in the right order.
  function share(model,readings){
    const {words,same}=window.Grammar,list=t=>words(t).filter(x=>/[\p{L}\d]/u.test(x.raw)).map(x=>x.w),a=list(model);
    return Math.max(0,...readings.map(text=>{
      const b=list(text),t=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
      for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)t[i][j]=same(a[i-1],b[j-1])?t[i-1][j-1]+1:Math.max(t[i-1][j],t[i][j-1]);
      return Math.round(t[a.length][b.length]/a.length*100);
    }));
  }
  // Two points for a correct sentence, one for a single mistake. Several German sentences can be right.
  function points(models,readings){
    const found=models.map(m=>window.Grammar.check(m,readings)).sort((a,b)=>b.ok-a.ok||a.errors.length-b.errors.length||b.share-a.share)[0];
    return {points:found.ok?2:found.errors.length===1&&found.share>=.6?1:0,errors:found.ok?[]:found.errors};
  }
  async function item(){
    const r=run,turn=++r.turn,stale=()=>run!==r||r.turn!==turn,k=r.at;
    r.trouble='';
    if(r.part===1){r.state='ready';changed();if(r.allowed)answer();return;}
    r.state='play';r.plays++;changed();
    const played=await engine.clip(first+r.set,r.part?15+k:k);if(stale())return;
    if(!played){
      const text=r.part?list()[k][0].map(t=>t[1]).join(' '):list()[k];
      if(!await engine.say(text,.95)){if(stale())return;r.state='stuck';r.plays--;r.trouble='Posnetek se ni naložil. Preveri povezavo.';return changed();}
      if(stale())return;
    }
    if(r.part===2){r.state='choose';changed();return;}
    await engine.pause(700);if(stale())return;
    r.state='ready';changed();if(r.allowed)answer();
  }
  async function answer(){
    const r=run;
    if(!r||r.state!=='ready')return;
    const turn=++r.turn,stale=()=>run!==r||r.turn!==turn;
    r.state='listen';r.trouble='';changed();
    const a=await engine.hear('',()=>{if(!stale()){r.state='check';changed();}},true);
    if(a.own)URL.revokeObjectURL(a.own);
    if(stale())return;
    if(a.error&&a.error!=='silence'){
      r.state='ready';r.allowed=false;r.trouble=a.error==='blocked'?'Mikrofon je blokiran. Dovoli ga v brskalniku.':'Prepoznava govora ni dosegljiva. Poskusi znova.';
      return changed();
    }
    r.allowed=window.Solo.auto();
    note(a.error?[]:a.heard);
  }
  function note(heard){
    const r=run,task=list()[r.at];let good;
    if(r.part===0){const s=heard.length?share(task,heard):0;r.repeat.push(s);good=s>=30;}
    else{
      const s=heard.length?points(task[2],heard):{points:0,errors:[]};
      r.speak.push(s.points);for(const t of new Set(s.errors.map(e=>e.t)))r.errors[window.Grammar.kinds.indexOf(t)]++;
      good=s.points>0;
    }
    r.weak=good?0:r.weak+1;
    // No use in going on when the sentences have become too hard. The rest counts as zero.
    if(r.weak>=(r.part?5:3)){const all=r[parts[r.part]];while(all.length<list().length)all.push(0);r.at=list().length-1;}
    next();
  }
  function choose(k){
    const r=run;
    if(!r||r.part!==2||!/^(?:choose|play)$/.test(r.state))return;
    r.turn++;window.Clips?.stop();r.listen.push(k>=0&&r.order[k]===0?1:0);next();
  }
  function shuffle(){const a=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function next(){
    const r=run;r.plays=0;
    if(++r.at<list().length){r.order=shuffle();return item();}
    r.at=0;r.weak=0;r.turn++;
    if(++r.part<3){r.state='intro';return changed();}
    r.part=2;r.state='done';
    const before=window.Progress.exams().at(-1)||null;
    r.result={...window.Progress.exam(r),before};
    if(r.result.level>=0)window.Mentor?.place(r.result.level);
    changed();
  }
  // The large button: start a part, speak, finish speaking, or play a message once more.
  function act(){
    const r=run;if(!r)return;
    if(r.state==='intro'){r.order=shuffle();r.allowed=window.Solo.auto();item();}
    else if(r.state==='ready')answer();
    else if(r.state==='listen')window.Solo.finish();
    else if(r.state==='stuck'||r.state==='choose'&&r.plays<2)item();
  }
  // "I do not know" is an answer too.
  function pass(){
    const r=run;if(!r||!/^(?:ready|listen|choose)$/.test(r.state))return;
    if(r.part===2)return choose(-1);
    r.turn++;window.Solo.finish();note([]);
  }
  function view(){
    if(!run)return null;
    const {part,at,state,trouble,result,plays}=run,task=state==='done'?null:list()[at];
    return {part,at,of:list().length,left:list().length-at,state,trouble,result,again:part===2&&plays<2,
      line:state==='intro'||state==='done'?'':part===1?task[1]:part===2?task[1]:'',
      options:part===2&&state!=='intro'&&state!=='done'?run.order.map(k=>task[2][k]):null};
  }
  return {begin,stop,act,pass,choose,view,share,points,active:()=>!!run,use:e=>{engine={...engine,...e};},available:()=>!!(window.FALKE_TASKS&&window.Solo?.available())};
})();
