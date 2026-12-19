'use strict';
// Pronunciation practice on the device itself. No call and no ElevenLabs credits.
// The browser reads the model aloud and turns the reply into text. That text is the only test.
window.Solo=(()=>{
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,synth=window.speechSynthesis;
  const home=window.location?.hostname==='127.0.0.1',agent=window.navigator?.userAgent||'';
  // iOS lets a page listen only directly after a tap.
  const tapOnly=/iP(?:hone|ad|od)/.test(agent)||/Macintosh/.test(agent)&&(window.navigator?.maxTouchPoints||0)>1;
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  function voice(){
    // Prefer an Austrian voice, then a natural one. Jonas is the male Austrian voice in Edge.
    const rank=v=>(/^de[-_]AT/i.test(v.lang)?4:/^de/i.test(v.lang)?2:-9)+(/natural|online|enhanced|premium|siri/i.test(v.name)?1:0)+(/jonas/i.test(v.name)?.5:0);
    return (synth?.getVoices?.()||[]).map(v=>[rank(v),v]).filter(([r])=>r>0).sort((a,b)=>b[0]-a[0])[0]?.[1]||null;
  }
  function say(text,rate){
    if(!synth||!window.SpeechSynthesisUtterance)return Promise.resolve(false);
    return new Promise(done=>{
      const u=new window.SpeechSynthesisUtterance(text),v=voice();
      u.lang=v?.lang||'de-AT';u.rate=rate;if(v)u.voice=v;
      // Some browsers never report the end.
      const limit=setTimeout(()=>done(true),2500+text.length*190);
      u.onend=()=>{clearTimeout(limit);done(true);};
      u.onerror=()=>{clearTimeout(limit);done(false);};
      synth.cancel();synth.speak(u);
    });
  }
  let finishHearing=()=>{};
  function hear(){
    if(!Recognition)return home?record():Promise.resolve({error:'unsupported'});
    return new Promise(done=>{
      const r=new Recognition();let result={error:'silence'};
      r.lang='de-AT';r.interimResults=false;r.maxAlternatives=5;r.continuous=false;
      const limit=setTimeout(()=>r.stop(),9000);
      finishHearing=()=>r.stop();
      r.onresult=e=>{result={heard:[...e.results[e.results.length-1]].map(a=>a.transcript.trim()).filter(Boolean)};};
      r.onerror=e=>{if(!result.heard)result={error:/not-allowed|service-not-allowed/.test(e.error)?'blocked':/no-speech|aborted/.test(e.error)?'silence':'network'};};
      r.onend=()=>{clearTimeout(limit);finishHearing=()=>{};done(result.heard?.length?result:{error:result.error||'silence'});};
      try{r.start();}catch{clearTimeout(limit);done({error:'network'});}
    });
  }
  // The local app can use the transcription on this computer when the browser has none.
  async function record(){
    let stream;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const chunks=[],rec=new MediaRecorder(stream);
      rec.ondataavailable=e=>chunks.push(e.data);
      const stopped=new Promise(r=>rec.onstop=r),limit=setTimeout(()=>rec.state==='recording'&&rec.stop(),5000);
      finishHearing=()=>rec.state==='recording'&&rec.stop();
      rec.start();await stopped;clearTimeout(limit);
      const res=await fetch('/api/hear',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:await new Blob(chunks).arrayBuffer()});
      const {text}=res.ok?await res.json():{};
      return text?{heard:[text]}:{error:'silence'};
    }catch(e){return {error:e?.name==='NotAllowedError'?'blocked':'network'};}
    finally{stream?.getTracks().forEach(t=>t.stop());finishHearing=()=>{};}
  }
  let engine={say,hear,pause,auto:!tapOnly},run=null;
  const clean=s=>(s.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' ');
  function begin(onChange){
    stop();
    const items=window.Drill.round(6);
    run={items,at:0,phase:'',state:'say',tries:0,result:null,first:0,onChange,turn:0};
    open();
  }
  function stop(){
    if(!run)return;
    const r=run;run=null;r.turn++;synth?.cancel?.();finishHearing();
  }
  const item=()=>run.items[run.at];
  const changed=()=>run?.onChange();
  function open(){
    const it=item();
    run.tries=0;run.result=null;run.phase=it.check?'check':'word';
    present();
  }
  // Play the model and then hand over. A later tap or skip makes an older turn void.
  async function present(){
    const r=run,turn=++r.turn,it=item();
    if(r.phase!=='check'){
      r.state='say';changed();
      if(r.phase==='word'){
        await engine.say(it.word,.72);if(run!==r||r.turn!==turn)return;
        await engine.pause(450);if(run!==r||r.turn!==turn)return;
        await engine.say(it.word,.82);
      }else await engine.say(it.sentence,.82);
      if(run!==r||r.turn!==turn)return;
    }
    r.state='ready';changed();
    if(engine.auto&&r.allowed)listen();
  }
  async function listen(){
    const r=run;
    if(!r||r.state!=='ready')return;
    const turn=++r.turn;
    r.state='listen';r.result=null;changed();
    const {heard,error}=await engine.hear();
    if(run!==r||r.turn!==turn)return;
    if(error){
      r.state='ready';r.result={ok:false,error};if(error==='blocked')r.allowed=false;
      changed();return;
    }
    r.allowed=true;r.tries++;
    r.result=judge(item(),r.phase,heard);
    r.state='shown';changed();
    await engine.pause(r.result.ok?1000:1500);
    if(run!==r||r.turn!==turn)return;
    if(r.result.ok||r.tries>=3)advance();
    else if(r.phase==='check'){r.phase='word';r.tries=0;present();}
    else present();
  }
  function judge(it,phase,heard){
    const target=phase==='sentence'?it.sentence:it.word,gaps=window.Drill.gaps;
    const fits=text=>phase!=='sentence'&&it.forms?it.forms.test(clean(text)):gaps(target,text).length<=(phase==='sentence'&&target.split(' ').length>4?1:0);
    const ok=fits(heard[0]);
    // The right word among the lower guesses means: close, but not yet clear.
    return {ok,near:!ok&&heard.slice(1).some(fits),heard:heard[0],pairs:ok?[]:JSON.parse(JSON.stringify(gaps(target,heard[0]))).filter(([,got])=>got).slice(0,2)};
  }
  function advance(){
    const it=item(),ok=run.result?.ok;
    if(run.phase==='check'&&ok){window.Drill.grade(it,true);run.first++;return move();}
    if(run.phase==='check'||run.phase==='word'&&it.sentence&&ok){
      run.phase=run.phase==='check'?'word':'sentence';run.tries=0;run.result=null;return present();
    }
    const clear=!!it.own&&ok&&run.tries===1;
    window.Drill.grade(it,clear);if(clear)run.first++;
    move();
  }
  function move(){
    if(++run.at>=run.items.length){run.at=run.items.length-1;run.state='done';run.turn++;changed();return;}
    open();
  }
  function skip(){if(run&&run.state!=='done'){run.turn++;synth?.cancel?.();finishHearing();run.state='ready';move();}}
  function replay(){if(run&&(run.state==='ready'||run.state==='shown')){if(run.phase==='check')run.phase='word';run.tries=0;run.result=null;present();}}
  function act(){
    if(!run)return;
    if(run.state==='ready')listen();
    else if(run.state==='listen')finishHearing();
  }
  function view(){
    if(!run)return null;
    const it=item();
    return {at:run.at+1,of:run.items.length,phase:run.phase,state:run.state,first:run.first,result:run.result,
      line:run.phase==='check'?'»'+it.meaning+'«':run.phase==='sentence'?it.sentence:it.word,
      meaning:run.phase==='check'?'Povej po nemško.':run.phase==='sentence'?it.line:it.meaning,
      hint:run.phase==='word'?it.hint||'Poslušaj in ponovi v svojem tempu.':''};
  }
  const active=()=>!!run;
  return {begin,stop,act,skip,replay,view,active,judge,voice,use:e=>{engine={...engine,...e};},available:()=>!!(synth&&(Recognition||home))};
})();
