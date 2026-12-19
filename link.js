'use strict';
// One deliberate click starts at most one voice session. Never replay a failed request.
window.MarkusLink=(()=>{
  let current=null;
  const cancelled='Povezovanje preklicano.';
  const ended='Pogovor je končan.';
  const busy='Povezava se še vzpostavlja. Če se ne odziva, osveži stran.';
  function diagnose(e={},details={}){
    // Match known failure classes only. Provider strings may contain credentials or transcript fragments.
    const meta=details||{},ctx=e?.context||{};
    const code=Number(e?.closeCode??ctx.code??meta.code);
    const text=[typeof e==='string'?e:'',e?.name,e?.message,e?.closeReason,ctx.type,ctx.reason,
      ctx.closeReason,meta.errorType,meta.name,meta.message,meta.debugMessage,meta.code]
      .filter(x=>typeof x==='string').join(' ').replace(/[_-]/g,' ');
    if(/NotAllowedError|PermissionDeniedError|microphone permission/i.test(text))
      return 'Mikrofon je blokiran. Dovoli ga za to stran v brskalniku in v nastavitvah naprave.';
    if(/NotFoundError|DevicesNotFoundError|OverconstrainedError/i.test(text))
      return 'Mikrofona ni mogoče najti. Priključi ga in preveri izbrani vhod.';
    if(/NotReadableError|TrackStartError|audio source|input device|input muted/i.test(text))
      return 'Mikrofon ni na voljo. Zapri druge klice in preveri izbrani mikrofon.';
    if(/worklet|resampl|AudioContext|sample rate|WebAssembly|load a module|permissions|PermissionName/i.test(text))
      return 'Brskalnik ni pripravil zvoka. Odpri stran neposredno v posodobljenem Chromu ali Safariju in preveri dovoljenja.';
    if(/dynamic variable|falke opening|override|first message/i.test(text))
      return 'ElevenLabs je zavrnil začetne nastavitve. V agentu preveri prvi stavek in obvezne spremenljivke.';
    if(/origin|allow.?list|whitelist|domain|refer(r)?er/i.test(text))
      return 'ElevenLabs ni dovolil tega naslova. Preveri seznam dovoljenih spletnih mest agenta.';
    if(/quota|credit|insufficient|payment|balance|billing/i.test(text)||code===402)
      return 'Preveri razpoložljive kredite za pogovore v ElevenLabs.';
    if(/rate limit|concurren|too many|capacity/i.test(text)||code===429)
      return 'Preveč sočasnih zahtev. Zapri morebitni drugi klic in poskusi pozneje.';
    if(/max duration|duration limit/i.test(text))return 'Dosežena je časovna omejitev tega klica.';
    if(/agent (?:not found|does not exist|not published)|invalid agent|unpublished/i.test(text)||code===404)
      return 'Preveri ID agenta in ali je njegova različica objavljena.';
    if(/unauthori|forbidden|private agent|authenticat|signed url|access denied|token expired/i.test(text)||code===401||code===403)
      return 'Dostop do agenta je zavrnjen. Zasebni agent potrebuje veljavno podpisano povezavo s strežnika.';
    if(code===1008)return 'ElevenLabs je zavrnil povezavo (1008). Preveri dovoljena mesta in dostop do agenta.';
    if(/socket|network|timeout|failed to fetch|connection closed/i.test(text)||code===1006)
      return 'Povezava z ElevenLabs se je prekinila. Preveri omrežje in ali dovoljuje povezave WebSocket.';
    return 'Glasovni klic ni uspel'+(Number.isInteger(code)&&code>=100&&code<=4999?' ('+code+')':'')+'. Preveri dostop do agenta in povezavo.';
  }
  async function credentials(s,id){
    if(id)return {agentId:id};
    const res=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({start:true}),signal:s.controller.signal,redirect:'error'});
    if(!res.ok)throw Error(res.status===502?'signed url':'local session');
    const data=await res.json();
    if(/^wss:\/\/api\.elevenlabs\.io\//.test(data.signedUrl))return {signedUrl:data.signedUrl};
    if(data.agentId)return {agentId:data.agentId};
    throw Error('invalid agent');
  }
  function finish(s,text){
    if(current!==s)return;
    clearTimeout(s.timer);
    current=null;
    s.onState('off',text);
  }
  async function close(s){
    try {await s.call.endSession();}
    catch {s.final='Zapiranja ni mogoče potrditi. Osveži stran, da sprostiš mikrofon.';}
    finish(s,s.final);
  }
  async function stop(){
    const s=current;
    if(!s||s.final)return;
    s.final=s.call?ended:cancelled;
    s.controller.abort();
    s.onState('closing','Zaključujem …');
    if(s.call)return close(s);
    // No SDK abort hook until startSession resolves. Keep the lock and close the late handle.
    if(!s.dialling)finish(s,s.final);
  }
  async function start({onState,onMessage,onCorrection,onMode,context,agentId}){
    if(current)return false;
    const s=current={onState,controller:new AbortController(),mode:'listening'};
    const valid=()=>current===s&&!s.final;
    const fail=text=>{finish(s,text);return false;};
    onState('connecting','Preverjam mikrofon …');
    try{
      const sdk=window.ElevenLabsClient?.Conversation;
      if(!sdk?.startSession)return fail('Glasovni modul se ni naložil. Osveži stran.');
      if(!window.isSecureContext)return fail('Za mikrofon odpri stran prek HTTPS ali na tej napravi prek 127.0.0.1.');
      if(!navigator.mediaDevices?.getUserMedia)return fail('Ta brskalnik nima dostopa do mikrofona. Odpri stran neposredno v Chromu ali Safariju.');
      if(navigator.onLine===false)return fail('Brez internetne povezave. Preveri omrežje in poskusi znova.');
      let permission;
      try {permission=await navigator.permissions?.query({name:'microphone'});}catch{/* Some mobile browsers omit this query. */}
      if(!valid())return false;
      if(permission?.state==='denied')return fail(diagnose('Microphone permission denied'));
      // Resolve an initial permission prompt before handing control to the non-abortable SDK.
      if(permission?.state!=='granted'){
        const probe=await navigator.mediaDevices.getUserMedia({audio:true});
        for(const track of probe.getTracks())track.stop();
        if(!valid())return false;
      }
      onState('connecting','Povezujem se z Markusom …');
      const auth=await credentials(s,agentId);
      if(!valid())return false;
      s.dialling=true;
      s.timer=setTimeout(()=>{if(current===s)onState(s.final?'closing':'connecting',busy);},25000);
      // The bundled SDK primes iOS audio on touch and handles Android's device delay.
      // Omit textOnly as well: the SDK serializes even an explicit false as an override.
      s.call=await sdk.startSession({
        ...auth,connectionType:'websocket',stripAudioTags:true,
        workletPaths:{rawAudioProcessor:'./rawAudioProcessor.js',audioConcatProcessor:'./audioConcatProcessor.js'},
        libsampleratePath:'./libsamplerate.worklet.js',
        onMessage:e=>{if(valid())onMessage?.(e);},
        onAgentResponseCorrection:e=>{if(valid())onCorrection?.(e);},
        onModeChange:({mode})=>{if(valid()){s.mode=mode;if(s.call)onMode?.(mode);}},
        onError:(message,details)=>{
          if(!valid())return;
          s.error=diagnose(message,details);
          onState(s.call?'on':'connecting',s.error);
        },
        onDisconnect:e=>{
          const error=e?.reason==='error'||!s.call;
          finish(s,s.final||(error?s.error||diagnose(e):ended));
        }
      });
      clearTimeout(s.timer);
      if(!valid()){await close(s);return false;}
      let status=s.error||'Povezava je vzpostavljena.';
      if(context){
        try{s.call.sendContextualUpdate(context);}
        catch{status='Povezava deluje. Markusu povej, kako želiš vaditi.';}
      }
      onState('on',status);
      if(valid())onMode?.(s.mode);
      return valid();
    }catch(e){
      if(s.call){s.final=diagnose(e);await close(s);return false;}
      return fail(s.final||s.error||(e?.message==='local session'?'Lokalna seja ni na voljo. Zaženi aplikacijo prek Odpri.cmd.':diagnose(e)));
    }
  }
  function invoke(method,value){
    const s=current;
    if(!s?.call||s.final)return false;
    try{s.call[method](value);return true;}
    catch(e){s.onState('on',diagnose(e));return false;}
  }
  // Sample the SDK's existing analysers. Never open a second input or retain the audio.
  function levels(out){
    out.fill(0);
    const s=current;
    if(!s?.call||s.final)return;
    try{
      const speaking=s.mode==='speaking';
      const bins=speaking?s.call.getOutputByteFrequencyData?.():s.call.getInputByteFrequencyData?.();
      if(!bins?.length){
        const level=speaking?s.call.getOutputVolume?.():s.call.getInputVolume?.();
        if(Number.isFinite(level))out[speaking?1:0]=out[2]=Math.min(1,level*3);
        return;
      }
      const split=Math.ceil(bins.length*.17);
      let sum=0,low=0,high=0;
      for(let i=0;i<bins.length;i++){
        const value=bins[i]/255;
        sum+=value*value;
        if(i<split)low+=value;else high+=value;
      }
      out[speaking?1:0]=Math.max(0,Math.min(1,(Math.sqrt(sum/bins.length)-.042)*2.65));
      out[2]=Math.max(0,Math.min(1,(low/split-.06)*2));
      out[3]=Math.min(1,high/Math.max(1,bins.length-split)*4);
    }catch{ /* The provider can release its analyser while a call is closing. */ }
  }
  // Loudness of the learner's microphone in the voice band, 0 to 1, also while Markus speaks.
  function voice(){
    try{
      const bins=current?.call?.getInputByteFrequencyData?.();
      if(!bins?.length)return 0;
      let sum=0;for(let i=0;i<bins.length;i++)sum+=bins[i];
      return sum/bins.length/255;
    }catch{return 0;}
  }
  window.addEventListener('pagehide',stop);
  return {start,stop,levels,voice,active:()=>!!current,mute:value=>invoke('setMicMuted',!!value),
    // Keeps the agent from taking the turn for about two seconds. Older SDKs may not have it.
    activity(){try{if(!current?.final)current?.call?.sendUserActivity?.();}catch{}},
    send:text=>invoke('sendUserMessage',text),update:text=>invoke('sendContextualUpdate',text)};
})();
