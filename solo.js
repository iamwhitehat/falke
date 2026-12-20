'use strict';
// Practice on the device itself. No call and no ElevenLabs credits.
// Two kinds of items share one engine: a word in a Slovenian sentence that has to be said in German, and the sound of one word.
// The transcript is the only test of a sentence. It says nothing about accent.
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
  // On the computer at home the recording stays there and its sound is compared with native samples.
  // Elsewhere the browser's own recognition turns the reply into text. `patient` leaves time to think first.
  function hear(word,onStage,patient){
    if(home)return record(word,onStage,patient);
    if(!Recognition)return Promise.resolve({error:'unsupported'});
    return new Promise(done=>{
      const r=new Recognition();let result={error:'silence'};
      r.lang='de-AT';r.interimResults=false;r.maxAlternatives=5;r.continuous=false;
      const limit=setTimeout(()=>r.stop(),patient?13000:9000);
      finishHearing=()=>r.stop();
      r.onresult=e=>{result={heard:[...e.results[e.results.length-1]].map(a=>a.transcript.trim()).filter(Boolean)};};
      r.onerror=e=>{if(!result.heard)result={error:/not-allowed|service-not-allowed/.test(e.error)?'blocked':/no-speech|aborted/.test(e.error)?'silence':'network'};};
      r.onend=()=>{clearTimeout(limit);finishHearing=()=>{};done(result.heard?.length?result:{error:result.error||'silence'});};
      try{r.start();}catch{clearTimeout(limit);done({error:'network'});}
    });
  }
  async function record(word='',onStage=()=>{},patient=false){
    let stream,sound,watch;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const chunks=[],rec=new MediaRecorder(stream),stopped=new Promise(r=>rec.onstop=r);
      rec.ondataavailable=e=>chunks.push(e.data);
      const finish=()=>{if(rec.state==='recording')rec.stop();};
      finishHearing=finish;
      // Stop on its own about a second after the last sound.
      sound=new AudioContext();
      const meter=sound.createAnalyser(),began=Date.now();meter.fftSize=1024;
      sound.createMediaStreamSource(stream).connect(meter);
      const bins=new Uint8Array(meter.frequencyBinCount);
      let floor=1,spoken=0,quiet=0;
      watch=setInterval(()=>{
        meter.getByteFrequencyData(bins);
        const level=bins.reduce((a,b)=>a+b,0)/bins.length/255;
        floor=Math.min(floor+.001,level);
        if(level>floor+.04){spoken++;quiet=0;}else if(spoken>2)quiet++;
        if(quiet>=(patient?12:9)||Date.now()-began>(spoken?patient?14000:9000:patient?8000:6000))finish();
      },100);
      rec.start();await stopped;onStage();
      const own=new Blob(chunks,{type:rec.mimeType});
      // Only a file header: the microphone delivered nothing at all.
      if(own.size<800)return {error:'silence'};
      const res=await fetch('/api/hear'+(word?'?word='+encodeURIComponent(word):'?many=1'),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:await own.arrayBuffer()});
      const r=res.ok?await res.json():{};
      if(r.empty||!r.text&&r.ok===undefined)return {error:res.ok?'silence':'network'};
      return {heard:[r.text||'',...(r.more||[])],own:URL.createObjectURL(own),...(r.ok===undefined?{}:{sound:{ok:r.ok,slip:r.slip||'',other:!!r.other}})};
    }catch(e){return {error:e?.name==='NotAllowedError'?'blocked':'network'};}
    finally{clearInterval(watch);sound?.close().catch(()=>{});stream?.getTracks().forEach(t=>t.stop());finishHearing=()=>{};}
  }
  // The learner's own take, straight before the model. Hearing both is half of the correction.
  function play(url){
    return new Promise(done=>{
      const a=new Audio(url),limit=setTimeout(done,6000);
      a.onended=a.onerror=()=>{clearTimeout(limit);done();};
      a.play().catch(()=>{clearTimeout(limit);done();});
    });
  }
  let engine={say,hear,play,pause,clip:(i,k)=>window.Clips?.play(i,k)??false,auto:!tapOnly},run=null;
  const clean=s=>(s.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' ');
  const bare=s=>s.replace(/\*/g,'');
  // What Markus corrected comes first. Then sentences, with the sound of a single word after every fourth of them.
  function mix(){
    const words=window.Words?.round(window.Course?.scene().needs)||[],sounds=words.length?window.Drill.round(4,1):window.Drill.round(6);
    const own=sounds.filter(s=>s.own),rest=sounds.filter(s=>!s.own),items=[];
    for(const w of words){items.push(w);if(items.length%5===4&&rest.length)items.push(rest.shift());}
    return [...own,...items,...rest];
  }
  function begin(onChange){
    stop();
    const items=mix();
    run={items,at:0,phase:'',state:items.length?'say':'done',tries:0,result:null,tested:0,first:0,learned:0,onChange,turn:0};
    // Fetch the recordings while the first sentence is being read, so that the voice does not lag behind.
    if(window.Clips)for(const n of new Set(items.filter(it=>it.sl).map(it=>window.Clips.lesson(it.i))))window.Clips.load(n).catch(()=>{});
    if(items.length)open();
  }
  function stop(){
    if(!run)return;
    const r=run;run=null;r.turn++;forget(r);hush();finishHearing();
  }
  function hush(){synth?.cancel?.();window.Clips?.stop();}
  const item=()=>run.items[run.at];
  const changed=()=>run?.onChange();
  function open(){
    const it=item();
    forget(run);run.tries=0;run.result=null;run.hint=run.why='';run.phase=it.sl?'recall':it.check?'check':'word';
    present();
  }
  // Nothing has been heard yet in these two phases. Later ones start with the model.
  const asking=r=>r.phase==='recall'||r.phase==='check';
  // Play the model and then hand over. A later tap or skip makes an older turn void.
  async function present(){
    const r=run,turn=++r.turn,it=item(),stale=()=>run!==r||r.turn!==turn;
    if(!asking(r)){
      r.state='say';changed();
      if(r.own){
        r.playing='own';changed();
        await engine.play(r.own);if(stale())return;
        await engine.pause(350);if(stale())return;
        forget(r);changed();
      }
      if(r.phase==='model')await speak(it,3,.82);
      else if(r.phase==='word'){
        await engine.say(it.word,.72);if(stale())return;
        await engine.pause(450);if(stale())return;
        await engine.say(it.word,.82);
      }else await engine.say(it.sentence,.82);
      if(stale())return;
    }
    r.state='ready';changed();
    if(engine.auto&&r.allowed)listen();
  }
  // The recorded Austrian voice, or the device's own when the recording cannot be loaded.
  async function speak(it,k,rate){
    const r=run;
    if(!await engine.clip(it.i,k)&&run===r)await engine.say(bare(it.de),rate);
  }
  async function listen(){
    const r=run;
    if(!r||r.state!=='ready')return;
    const turn=++r.turn,stale=()=>run!==r||r.turn!==turn,it=item();
    r.state='listen';r.result=null;changed();
    const stage=()=>{if(!stale()){r.state='shown';changed();}};
    const answer=await engine.hear(r.phase==='word'||r.phase==='check'?it.word:'',stage,r.phase==='recall'),{heard,error}=answer;
    if(stale()){if(answer.own)URL.revokeObjectURL(answer.own);return;}
    if(error){
      // Silence means that the word does not come. It brings the first letters and then the answer, without a tap.
      if(error==='silence'&&r.phase==='recall')return r.tries++?miss():help();
      r.state='ready';r.result={ok:false,error};if(error==='blocked')r.allowed=false;
      changed();return;
    }
    r.allowed=true;r.tries++;
    r.result=it.sl?window.Words.judge(it.i,heard):judge(it,r.phase,heard,answer.sound);
    // The first try at a sentence is what progress is measured by.
    if(r.phase==='recall'&&r.tries===1&&!it.again)window.Progress?.practice(r.result.ok,r.result.errors);
    forget(r);
    if(answer.own){if(r.result.ok||it.sl)URL.revokeObjectURL(answer.own);else r.own=answer.own;}
    if(r.phase==='recall'&&r.result.ok){
      const first=r.tries===1&&!r.hint;
      if(!it.again){window.Words.grade(it.i,first?2:1);r.tested++;if(first)r.first++;}
      // The right sentence is always heard, also after a correct answer.
      r.phase='answer';r.state='shown';changed();
      await speak(it,4,.95);if(stale())return;
      await engine.pause(r.result.pairs.length?1600:600);if(stale())return;
      return move();
    }
    r.state='shown';changed();
    await engine.pause(r.result.ok?1000:1500);
    if(stale())return;
    if(r.phase==='recall'){
      if(r.tries>1)return miss();
      help(r.result.hint);
    }else if(r.phase==='model'){if(r.result.ok||r.tries>1)later();else present();}
    else if(r.result.ok||r.tries>=3)advance();
    else if(r.phase==='check'){r.phase='word';r.tries=0;present();}
    else present();
  }
  function forget(r){if(r.own)URL.revokeObjectURL(r.own);r.own='';r.playing='';}
  // One more chance before the model: the first letters of the word, or the name of the mistake.
  function help(text){run.hint=text||'Namig: '+window.Words.hint(item().i);present();}
  function miss(){
    const it=item();run.why=run.result?.why||'';
    if(!it.again){window.Words.grade(it.i,0);run.tested++;if(it.fresh)run.learned++;}
    run.phase='model';run.tries=0;run.hint='';run.result=null;present();
  }
  // A missed sentence is asked again a few items later, when it has left the ear.
  function later(){
    const it=item();
    if(it.again<2)run.items.splice(Math.min(run.at+4,run.items.length),0,{...it,again:it.again+1});
    move();
  }
  function judge(it,phase,heard,sound){
    const target=phase==='sentence'?it.sentence:it.word,gaps=window.Drill.gaps,whole=phase==='sentence';
    const fits=text=>!whole&&it.forms?it.forms.test(clean(text)):gaps(target,text).length<=(whole&&target.split(' ').length>4?1:0);
    // A measured sound outweighs the spelling: recognition likes to repair what it heard.
    if(sound&&!sound.ok)return {ok:false,near:fits(heard[0]),slip:sound.slip,other:!!sound.other,sound:true,heard:heard[0],pairs:[]};
    const ok=fits(heard[0])||!!sound?.ok;
    // The right word among the lower guesses means: close, but not yet clear.
    const missed=ok?[]:gaps(target,heard[0]);
    // A completely different sentence has no differences worth listing.
    return {ok,sound:!!sound,near:!ok&&heard.slice(1).some(fits),heard:heard[0],pairs:whole&&missed.length>target.split(' ').length/2?[]:JSON.parse(JSON.stringify(missed)).filter(([,got])=>got).slice(0,2)};
  }
  function advance(){
    const it=item(),ok=run.result?.ok;
    if(run.phase==='check'&&ok){window.Drill.grade(it,true);run.first++;run.tested++;return move();}
    if(run.phase==='check'||run.phase==='word'&&it.sentence&&ok){
      run.phase=run.phase==='check'?'word':'sentence';run.tries=0;run.result=null;return present();
    }
    const clear=!!it.own&&ok&&run.tries===1;
    window.Drill.grade(it,clear);run.tested++;if(clear)run.first++;
    move();
  }
  function move(){
    if(++run.at>=run.items.length){run.at=run.items.length-1;run.state='done';run.turn++;changed();return;}
    open();
  }
  function skip(){
    if(!run||run.state==='done')return;
    run.turn++;hush();finishHearing();run.state='ready';
    if(run.phase==='model')later();else move();
  }
  // Before an answer this shows it. After that it plays the model again.
  function replay(){
    if(!run||run.state==='done'||run.state==='say')return;
    if(asking(run)){run.turn++;finishHearing();if(run.phase==='recall')return miss();run.phase='word';}
    else if(run.state==='listen'||run.phase==='answer')return;
    run.tries=0;run.result=null;present();
  }
  function act(){
    if(!run)return;
    if(run.state==='ready')listen();
    else if(run.state==='listen')finishHearing();
  }
  function view(){
    if(!run)return null;
    const {phase,state,result}=run,it=item(),ask=asking(run),base={phase,state,ask,result,playing:run.playing||'',left:run.items.length-run.at,tested:run.tested,first:run.first,learned:run.learned};
    if(!it)return {...base,left:0,line:'',meaning:'',hint:''};
    if(it.sl)return {...base,ahead:it.ahead,why:phase==='model'?run.why:'',line:ask?it.sl:it.de,meaning:ask?'':bare(it.sl),
      hint:phase==='recall'?run.hint||'Povej cel stavek po nemško.'+(run.at?'':' Če ne veš, tapni oko.'):it.word+' · '+it.meaning};
    return {...base,line:phase==='check'?'»'+it.meaning+'«':phase==='sentence'?it.sentence:it.word,
      meaning:phase==='check'?'Povej po nemško.':phase==='sentence'?it.line:it.meaning,
      hint:phase==='word'?it.hint||'Poslušaj in ponovi v svojem tempu.':''};
  }
  const active=()=>!!run;
  return {begin,stop,act,skip,replay,view,active,judge,voice,say,hush,hear:(...a)=>engine.hear(...a),finish:()=>finishHearing(),auto:()=>engine.auto,use:e=>{engine={...engine,...e};},available:()=>!!(synth&&(Recognition||home))};
})();
