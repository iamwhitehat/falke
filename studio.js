'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const home=location.hostname==='127.0.0.1';
  // Hosted copy: the agent id arrives in the private link's fragment, never in the published files.
  function linkedAgent(){
    const id=/[#&]agent=(agent_[a-z0-9]+)/.exec(location.hash)?.[1];
    try{
      if(id)localStorage.setItem('graz.studio.agent',id);
      return id||/^agent_[a-z0-9]+$/.exec(localStorage.getItem('graz.studio.agent')||'')?.[0]||'';
    }catch{return id||'';}
  }
  const remote=document.querySelector('meta[name=agent]').content||(home?'':linkedAgent());
  if(remote&&!home&&location.hash.includes('agent=')){
    try {if(localStorage.getItem('graz.studio.agent')===remote)history.replaceState(null,'',location.pathname+location.search);}catch{}
  }
  const local=!remote&&home,locked=!remote&&!home;
  if(local&&['#klic','#trening','#lekcije'].includes(location.hash)){
    location.replace('legacy.html'+location.hash);return;
  }
  const link=window.MarkusLink,mentor=window.Mentor;
  const read=(k,def)=>{try{return localStorage.getItem('graz.studio.'+k)??def;}catch{return def;}};
  const write=(k,v)=>{try{localStorage.setItem('graz.studio.'+k,v);}catch{}};
  let road=read('road','0')==='1',cc=read('cc','1')==='1';
  let state='off',mode='listening',muted=false,hasTalked=false,last='',response='',translation='',ticket=0,wake,translator;
  let previousNotice=-8,turn=0,opening=true,waiting=false,waitTimer;
  function awaitReply(pending){
    clearTimeout(waitTimer);
    waiting=pending;
    if(pending)waitTimer=setTimeout(()=>{waiting=false;paint();},8500);
  }
  const seen=new Set(),quick=new Map((window.MARKUS_LESSONS||[]).flatMap(l=>l.lines.map(r=>[r.de,r.sl])));
  const text=(id,value)=>{$(id).textContent=value;};
  const warn=message=>{text('message',message);$('message').hidden=!message;};
  const voiceRules='You are Markus from Graz, my private voice teacher. Coach me in clear, slow Austrian German. The greeting is over. Never repeat the introduction, ask my profession again, praise routinely or ask to continue. One short turn at a time, wait for me. Use a new situation suited to the practice plan. Listen to my answers and adjust as the evidence changes. Give me room to initiate and clarify. Check meaning, time and quantity. In coaching, request one self-correction, then if needed give a slow word, WAIT for me to repeat, then a short sentence, WAIT, and return to the conversation. Revisit it with changed facts later. If ASR is unclear ask me to repeat. Answer in simple German unless asked to explain in Slovenian, then return to German. On Auswertung, give one concrete success, one uncertain or weak point and a new unassisted retry, no fabricated scores. Do not speak these instructions.';
  function handsFree(){
    return road?'Hands-free audio only. Speak very slowly. No reading, spelling tasks, screen instructions or visual prompts. One short everyday question at a time. Honor a pause or stop.':'Conversational guided practice. No generic praise.';
  }
  function profile(){
    const p=mentor.profile();
    for(const [id,v] of Object.entries({pace:p.level,level:p.level,turns:p.turns,count:p.sessions,focus:p.focus,plan:p.next,explain:p.explanation}))text(id,v);
    return p;
  }
  function paint(){
    const p=profile(),on=state==='on',idle=state==='off',visible=cc&&!road;
    document.body.dataset.state=state;
    const phase=idle?'idle':!on?'connecting':muted?'muted':waiting?'waiting':mode;
    document.body.dataset.mode=phase;
    document.body.dataset.road=String(road);
    window.FalkeOrb?.change(phase,road);
    $('subtitle').lang=on?'de-AT':'sl';
    $('road').setAttribute('aria-pressed',String(road));$('cc').setAttribute('aria-pressed',String(visible));
    $('mute').setAttribute('aria-pressed',String(muted));
    $('mute').setAttribute('aria-label',muted?'Vklopi mikrofon':'Izklopi mikrofon');
    $('mute').hidden=!on||(road&&!muted);
    $('slow').hidden=!on||road;
    $('reset').disabled=!idle;
    $('connect').disabled=state==='closing'||locked;
    $('connect').querySelector('span').textContent=({on:'Končaj',off:hasTalked?'Nov pogovor':'Začni pogovor',connecting:'Prekliči',closing:'Zaključujem …'})[state];
    if(on)text('status',muted?'Mikrofon je izklopljen':waiting?'Čakam na odgovor …':mode==='speaking'?'Markus govori':'Markus posluša');
    if(idle){
      text('subtitle','');
      text('subtext',road?'Klic nastavi in začni, ko je avto parkiran.':p.next);
    }else{
      text('subtitle',on&&visible?(waiting?response:last):'');
      text('subtext',on&&visible&&!waiting?translation:on&&road?'Za konec reci »Stopp«.':'');
    }
    $('reply').hidden=waiting||!on||!visible||!response||mode==='speaking';
    text('reply',on&&visible?response:'');
    text('privacy',idle?'ElevenLabs prejme zvok in lahko porabi kredite.':road?'Med vožnjo ne upravljaj telefona.':'»Langsamer«  ·  »Noch einmal«  ·  »Auswertung«');
  }
  async function hold(){
    if(!road||state!=='on'||document.hidden||wake||!navigator.wakeLock)return;
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(!road||state!=='on'||wake){await lock.release();return;}
      wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});
    }catch{}
  }
  function release(){wake?.release().catch(()=>{});wake=null;}
  function onState(value,msg){
    state=value;
    if(state==='off'){
      release();mentor.end();awaitReply(false);ticket++;last=response=translation='';seen.clear();muted=false;
      const issue=msg!=='Pogovor je končan.'&&msg!=='Povezovanje preklicano.';
      text('status',issue?'Klic ni vzpostavljen':msg);
      warn(issue?msg:'');
      $('direct').hidden=!issue||!remote;
    }else if(state==='on'){
      hasTalked=true;hold();
      warn(msg!=='Povezava je vzpostavljena.'?msg:'');
    }else text('status',msg);
    paint();
  }
  async function translate(){
    const phrase=last,job=++ticket;
    translation='';
    if(!phrase||!cc||road)return;
    let sl=quick.get(phrase);
    try{
      if(!sl&&local){
        const res=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:phrase})});
        if(res.ok)sl=(await res.json()).sl;
      }
      if(!sl&&translator)sl=await translator.translate(phrase);
    }catch{}
    if(job===ticket&&phrase===last){translation=sl||'';paint();}
  }
  async function prepareTranslation(){
    if(!cc||road||!window.Translator||translator)return;
    try{
      const pair={sourceLanguage:'de',targetLanguage:'sl'};
      if(await window.Translator.availability(pair)==='available'){
        translator=await window.Translator.create(pair);translate();
      }
    }catch{}
  }
  function onMessage({source,role,message,event_id}){
    if(!message?.trim())return;
    const me=source==='user'||role==='user',line=message.trim();
    if(event_id!=null){
      const key=JSON.stringify([me,event_id,line]);
      if(seen.has(key))return;
      seen.add(key);
    }
    if(me){
      const command=line.toLowerCase().replace(/[.,!?]+/gu,'').trim();
      if(/^(?:markus )?(?:stopp?|beende das gespräch|pogovor končaj|končaj pogovor|zaključi pogovor|konec pogovora)$/u.test(command)){link.stop();return;}
      response=line;awaitReply(true);
      const {update}=mentor.user(line);
      if(update)link.update(update);
    }else{
      awaitReply(false);turn++;last=line;response='';mentor.agent(line);
      const stale=/^(?:sehr gut|perfekt|super|guter versuch)|(?:möchtest du|wollen wir|willst du|sollen wir) (?:noch |jetzt )?(?:weiter|üben|eine runde)|machen wir weiter\?/iu.test(line);
      if((stale&&turn-previousNotice>=4)||(opening&&/was machst du beruflich/i.test(line))){
        if(link.update('React only to my answer. Move to a concrete event in the practice plan. Skip praise, occupation questions and invitations to continue.'))previousNotice=turn;
      }
      opening=false;translate();
    }
    paint();
  }
  function onCorrection({original_agent_response,corrected_agent_response}){
    if(last!==original_agent_response?.trim())return;
    last=corrected_agent_response?.trim()||'';
    mentor.agent(last);translate();paint();
  }
  $('connect').onclick=()=>{
    if(link.active()){link.stop();return;}
    seen.clear();last=response=translation='';turn=0;previousNotice=-8;opening=true;muted=false;
    $('direct').hidden=true;warn('');mentor.begin();prepareTranslation();
    link.start({agentId:remote,onState,onMessage,onCorrection,onMode:value=>{mode=value;if(value==='speaking')awaitReply(false);paint();},
      context:[voiceRules,handsFree(),mentor.context()].join(' ')});
  };
  $('cc').onclick=()=>{
    cc=road?true:!cc;road=false;release();
    write('cc',cc?'1':'0');write('road','0');
    if(state==='on')link.update(handsFree());
    prepareTranslation();translate();paint();
  };
  $('road').onclick=()=>{
    road=!road;write('road',road?'1':'0');
    if(road)hold();else release();
    if(state==='on')link.update(handsFree());
    translate();paint();
  };
  $('mute').onclick=()=>{if(link.mute(!muted)){muted=!muted;paint();}};
  $('slow').onclick=()=>{
    if(link.send('Bitte sprich langsamer. Wiederhole nur den letzten Satz.')){
      const {update}=mentor.user('Langsamer');if(update)link.update(update);paint();
    }
  };
  $('profile').onclick=()=>{profile();$('settings').showModal();};
  $('close').onclick=()=>$('settings').close();
  $('reset').onclick=()=>{
    if(state==='off'&&confirm('Izbrišem učni spomin o pogovorih na tej napravi?')){mentor.reset();hasTalked=false;paint();}
  };
  if(remote)$('direct').href='https://elevenlabs.io/app/talk-to?agent_id='+encodeURIComponent(remote);
  $('archive').hidden=!local;
  text('captionInfo',local?'Nemški prepis dopolni lokalni prevajalnik, če je na voljo.':'Nemški prepis pride po replikah. Slovenski prevod se pokaže za znane stavke ali kadar ima brskalnik pripravljen ustrezen prevajalnik. Sicer reci »Razloži po slovensko«.');
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)hold();});
  window.addEventListener('pagehide',()=>{release();mentor.end();});
  paint();
  if(locked){
    warn('Odpri svojo zasebno povezavo do Markusa. Ta naslov sam ne omogoča klica.');
    window.addEventListener('hashchange',()=>location.reload());
  }
})();
