'use strict';
// Listening and answering while driving. No call, no microphone and no credits.
// The whole ride is one sound file made on the device, so it goes on with a locked screen and without a signal.
window.Car=(()=>{
  // Parts in one sound file, a good half hour. The file after it is made ahead of time.
  const chunk=6;
  let ride=null,audio=null;
  const seconds=bytes=>bytes/window.Clips.FRAME*window.Clips.MS/1000;
  const shuffle=list=>{const a=[...list];for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]];}return a;};
  // Slovenian first, then a pause long enough to say it, then the answer.
  async function compose(plan,first){
    const pieces=[],marks=[],{clip,silence,load}=window.Clips,says=await load(0);
    let at=0;
    const add=data=>{pieces.push(data);at+=data.length;return seconds(data.length)*1000;};
    const rest=ms=>add(silence(ms)),play=async(i,k)=>add(await clip(i,k));
    const say=k=>{add(says[k]);rest(700);};
    const mark=(p,i,step)=>marks.push({at:seconds(at),part:p.n,i,step});
    const length=async(i,k)=>seconds((await clip(i,k)).length)*1000;
    async function ask(p,i,step,voice=3){
      mark(p,i,step);
      await play(i,2);rest(await length(i,4)*1.6+2000);await play(i,voice);rest(1000);
    }
    async function teach(p,i){
      mark(p,i,'new');
      await play(i,0);rest(300);const word=await play(i,1);rest(word*1.3+600);
      await play(i,2);rest(await length(i,4)+1200);
      const slow=await play(i,3);rest(slow*1.3+800);await play(i,4);rest(1000);
    }
    rest(400);
    for(const [k,p] of plan.entries()){
      // Few announcements: several parts of pure repetition follow each other without a word.
      const still=!p.fresh.length;
      if(!k&&first)say(0);
      if(still&&(!k||plan[k-1].fresh.length))say(6);
      else if(!still){if(k)say(5);if(p.review.length)say(1);}
      for(const i of p.review)await ask(p,i,'review');
      if(p.fresh.length){
        say(2);
        for(let n=0;n<p.fresh.length;n+=5){
          const block=p.fresh.slice(n,n+5);
          for(const i of block)await teach(p,i);
          if(block.length>1)say(3);
          for(const i of shuffle(block))await ask(p,i,'recall');
        }
        if(p.fresh.length>5){say(4);for(const i of shuffle(p.fresh))await ask(p,i,'last',4);}
      }
    }
    rest(1500);
    return {data:pieces,marks,seconds:seconds(at)};
  }
  const changed=r=>{if(ride===r)r.onChange();};
  function session(r){
    const m=navigator.mediaSession;
    if(!m)return;
    try{m.metadata=new window.MediaMetadata({title:'Nemščina v avtu',artist:'Falke',artwork:[{src:'mark.svg',type:'image/svg+xml'}]});}catch{/* Older browsers show the page title. */}
    for(const [name,act] of [['play',toggle],['pause',toggle],['nexttrack',know],['previoustrack',again]])
      try{m.setActionHandler(name,ride===r?act:null);}catch{/* Not every browser knows every button. */}
  }
  function quiet(){
    const m=navigator.mediaSession;
    for(const name of ['play','pause','nexttrack','previoustrack'])try{m?.setActionHandler(name,null);}catch{/* See above. */}
  }
  // Load what the parts need and join them into one file.
  async function make(parts,first=false){
    const needed=new Set(parts.flatMap(p=>[...p.review,...p.fresh]).map(window.Clips.lesson));
    await Promise.all([window.Clips.load(0),...[...needed].map(n=>window.Clips.load(n))]);
    const {data,marks,seconds}=await compose(parts,first);
    return {url:URL.createObjectURL(new Blob(data,{type:'audio/mpeg'})),marks,seconds};
  }
  function start(r,file){
    if(r.url)URL.revokeObjectURL(r.url);
    Object.assign(r,file,{at:-1});
    audio.src=r.url;
    return audio.play();
  }
  // A locked phone may stop the page as soon as the sound ends, so the following file has to be ready by then.
  async function prepare(r,parts){
    if(!parts.length)return;
    try{
      const file=await make(parts);
      if(ride===r)r.ahead=file;else URL.revokeObjectURL(file.url);
    }catch{/* Without a signal it is tried again when it is needed. */}
  }
  async function begin(onChange){
    stop();
    const known=window.Words.profile(),r=ride={onChange,state:'load',marks:[],at:-1,seconds:0,skip:new Set(),fresh:0,review:0,url:'',ahead:null,first:known.firm+known.learning===0};
    // Start the element inside the tap. The real file follows as soon as it is joined.
    audio||=new Audio();
    const silent=URL.createObjectURL(new Blob([window.Clips.silence(200)],{type:'audio/mpeg'}));
    audio.src=silent;audio.play().catch(()=>{});
    audio.ontimeupdate=()=>follow(r);
    audio.onplay=()=>{if(r.url){r.state='play';changed(r);}};
    audio.onpause=()=>{if(r.url&&!audio.ended){r.state='pause';changed(r);}};
    audio.onended=()=>{if(r.url)over(r);};
    audio.onerror=()=>{if(r.url)fail(r);};
    session(r);changed(r);
    await next(r);
    URL.revokeObjectURL(silent);
  }
  function fail(r){if(ride!==r)return;r.state='error';changed(r);}
  async function next(r){
    if(ride!==r)return;
    try{
      const plan=window.Words.ride(chunk*2);
      if(!plan.length){r.state='done';return changed(r);}
      const file=await make(plan.slice(0,chunk),r.first);
      if(ride!==r)return URL.revokeObjectURL(file.url);
      r.first=false;
      const playing=start(r,file);
      prepare(r,plan.slice(chunk));
      await playing;
    }catch(e){
      if(ride!==r)return;
      // Autoplay refused: the ride is ready and waits for a tap.
      if(r.url&&e?.name==='NotAllowedError'){r.state='pause';changed(r);}else fail(r);
    }
  }
  function over(r){
    if(ride!==r)return;
    follow(r,true);
    const file=r.ahead;
    if(!file)return next(r);
    r.ahead=null;
    start(r,file).catch(()=>{if(ride===r&&audio.paused){r.state='pause';changed(r);}});
    prepare(r,window.Words.ride(chunk*2).slice(chunk));
  }
  const index=(r,time)=>{let k=-1;while(k+1<r.marks.length&&r.marks[k+1].at<=time+.05)k++;return k;};
  // A sentence counts as heard once the next one begins. Words already known are passed over wherever they come again.
  function follow(r,over=false){
    if(ride!==r||!r.url)return;
    const k=over?r.marks.length:index(r,audio.currentTime);
    if(k>r.at){
      // Own jumps set r.at themselves, so everything in between has been played, also with a locked screen.
      for(let n=Math.max(0,r.at);n<k;n++)count(r,r.marks[n]);
      r.at=k;
      changed(r);
    }else if(k<r.at)r.at=k;
    const m=r.marks[k];
    if(m&&r.skip.has(m.i))jump(r,k+1);
  }
  function count(r,m){
    if(m.done||r.skip.has(m.i)||m.step==='recall'||m.step==='last')return;
    m.done=true;r[m.step==='new'?'fresh':'review']++;
    window.Words.heard(m.i,m.part);
  }
  function jump(r,k){
    while(r.marks[k]&&r.skip.has(r.marks[k].i))k++;
    r.at=k;
    audio.currentTime=r.marks[k]?r.marks[k].at:Math.max(0,r.seconds-.2);
    changed(r);
  }
  function toggle(){
    const r=ride;
    if(!r)return;
    if(r.state==='error'){r.state='load';changed(r);next(r);return;}
    if(!r.url)return;
    if(audio.paused)audio.play().catch(()=>{});else audio.pause();
  }
  // Back to the start of this sentence, or to the one before when it has only just begun.
  function again(){
    const r=ride;
    if(!r?.url)return;
    let k=index(r,audio.currentTime);
    if(k>0&&audio.currentTime-r.marks[k].at<2)k--;
    while(k>0&&r.skip.has(r.marks[k].i))k--;
    r.at=Math.max(0,k);audio.currentTime=r.marks[r.at]?.at||0;
    if(audio.paused)audio.play().catch(()=>{});
  }
  function know(){
    const r=ride;
    if(!r?.url)return;
    const k=index(r,audio.currentTime),m=r.marks[k];
    if(!m)return;
    r.skip.add(m.i);window.Words.know(m.i);jump(r,k+1);
    if(audio.paused)audio.play().catch(()=>{});
  }
  function stop(){
    const r=ride;
    if(!r)return null;
    follow(r);ride=null;quiet();
    audio.ontimeupdate=audio.onplay=audio.onpause=audio.onended=audio.onerror=null;
    audio.pause();audio.removeAttribute('src');audio.load();
    for(const url of [r.url,r.ahead?.url])if(url)URL.revokeObjectURL(url);
    return {fresh:r.fresh,review:r.review,known:r.skip.size};
  }
  function view(){
    const r=ride;
    if(!r)return null;
    const m=r.marks[Math.max(0,r.at)];
    return {state:r.state,step:m?.step||'',i:m?.i??-1,fresh:r.fresh,review:r.review,known:r.skip.size,left:r.url?Math.max(0,Math.round((r.seconds-audio.currentTime)/60)):0};
  }
  return {begin,stop,toggle,again,know,view,compose,active:()=>!!ride,available:()=>!!(window.Audio&&window.Words&&window.Clips)};
})();
