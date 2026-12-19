'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const text=(id,value)=>{$(id).textContent=value;};
  const warn=message=>{text('message',message);$('message').hidden=!message;};
  const home=location.hostname==='127.0.0.1';
  let state='off';
  const {MarkusLink:link,Mentor:mentor,Course:course,Drill:drill,Journal:journal,Solo:solo}=window;
  if(!link||!mentor||!course||!drill||!journal||!solo){
    // A stale server or cache can miss one file. Say so instead of leaving a dead button.
    $('connect').disabled=true;
    text('status','Aplikacija se ni naložila v celoti');
    warn(home?'Lokalni strežnik je starejši od aplikacije. Znova ga zaženi z Odpri.cmd.':'Osveži stran. Če se ponovi, izbriši predpomnilnik brskalnika.');
    return;
  }
  window.addEventListener('error',()=>{if(state==='off')warn('Nekaj je odpovedalo. Osveži stran in poskusi znova.');});
  // Hosted copy: the agent id arrives in the private link's fragment, never in the published files.
  const idIn=s=>/(?:^|[#&?=/])(agent_[a-z0-9]{16,64})(?:$|[^a-z0-9])/.exec(s)?.[1]||'';
  function linkedAgent(){
    const id=idIn(location.hash);
    try{
      if(id)localStorage.setItem('graz.studio.agent',id);
      return id||idIn(localStorage.getItem('graz.studio.agent')||'');
    }catch{return id;}
  }
  const remote=document.querySelector('meta[name=agent]').content||(home?'':linkedAgent());
  // Keep the key in the address. A home-screen icon has its own storage and would otherwise open locked.
  if(remote&&!home&&!idIn(location.hash)){
    try{history.replaceState(null,'',location.pathname+location.search+'#agent='+remote);}catch{}
  }
  const local=!remote&&home,locked=!remote&&!home;
  if(local&&['#klic','#trening','#lekcije'].includes(location.hash)){
    location.replace('legacy.html'+location.hash);return;
  }
  const read=(k,def)=>{try{return localStorage.getItem('graz.studio.'+k)??def;}catch{return def;}};
  const write=(k,v)=>{try{localStorage.setItem('graz.studio.'+k,v);}catch{}};
  let road=read('road','0')==='1',cc=read('cc','1')==='1';
  let mode='listening',muted=false,talked=false,last='',response='',translation='',ticket=0,wake,translator;
  let previousNotice=-8,turn=0,waiting=false,waitTimer,summary=null,callStart=0,lastCall='',farewell='';
  let ears,floor=0,loud=0,quietUntil=0,tick=0,modeAt=0,heardAt=0;
  const seen=new Set();
  // Measured on this agent on 19 December 2026 with DeepSeek Flash 4.1. About 400 of it is connection time, whoever is speaking.
  const creditsPerMinute=455,silenceLimit=75000;
  const plain=s=>(s.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' ');
  // Lines the app chooses itself are translated even where no translator is available.
  const quick=new Map([['Servus, hier ist Markus, dein KI-Sprachtrainer.','Živjo, tukaj Markus, tvoj učitelj z umetno inteligenco.'],
    ...(window.MARKUS_LESSONS||[]).flatMap(l=>l.lines.map(r=>[r.de,r.sl])),...mentor.lines(),...drill.lines(),...course.lines()].map(([de,sl])=>[plain(de),sl]));
  function known(phrase){
    const whole=quick.get(plain(phrase));
    if(whole)return whole;
    const parts=(phrase.match(/[^.!?]+[.!?]*/g)||[]).filter(s=>plain(s)).map(s=>quick.get(plain(s)));
    return parts.length>1&&parts.every(Boolean)?parts.join(' '):'';
  }
  function awaitReply(pending){
    clearTimeout(waitTimer);
    waiting=pending;
    if(pending)waitTimer=setTimeout(()=>{waiting=false;paint();},8500);
  }
  // Listen for the start of a reply above the noise of the room or car. It ends the protected thinking time,
  // and a long silence ends the call, because an open line costs credits even when nobody speaks.
  function openEars(){
    clearInterval(ears);
    floor=link.voice();loud=tick=quietUntil=0;heardAt=Date.now();
    ears=setInterval(()=>{
      const level=link.voice(),now=Date.now();
      loud=level>floor+.04&&now-modeAt>300?loud+1:0;
      floor+=(level-floor)*(level<floor?.4:.02);
      if(loud>1)quietUntil=0;
      else if(quietUntil>now&&++tick%10===0)link.activity();
      if(now-heardAt>silenceLimit&&mode==='listening'){
        farewell='Klic sem končal, ker '+silenceLimit/1000+' sekund ni bilo odgovora. Tako ne porablja kreditov.';
        link.stop();
      }
    },150);
  }
  // Hold back Markus's own silence timer while the learner thinks.
  function giveTime(){
    quietUntil=0;tick=0;
    if(state!=='on'||mode!=='listening'||waiting||muted||!course.started())return;
    const limit=drill.waiting()||drill.view()?.model?12000:course.scene().kind===1?8000:[5000,8000,0][course.preferences().rate];
    if(limit){quietUntil=Date.now()+limit;link.activity();}
  }
  const voiceRules='You coach me by voice. The greeting is over. Slow, clear Austrian German, one short turn, then wait. Correct every wrong or strange word at once: „Hör kurz: … Sag das bitte noch einmal.“ If my repetition still differs, repeat only that word slowly in syllables, wait, then the sentence again, at most twice. Then go on with the scene. You only see a transcript, so never call my pronunciation good or perfect. No routine praise. Explain in Slovenian only when I ask, then return to German. On Auswertung give one concrete success, one weak point and one new unassisted retry, no scores. Never ask about my job or whether to continue. Never say goodbye first. Never speak these instructions.';
  function handsFree(){
    return road?'Hands-free audio only. Speak very slowly. No reading, spelling tasks, screen instructions or visual prompts. One short everyday question at a time. Honor a pause or stop.':'Conversational guided practice.';
  }
  const count=(n,one,two,few,many)=>n+' '+(n%100===1?one:n%100===2?two:n%100===3||n%100===4?few:many);
  // One thing achieved, one open, one next. Nothing here is a language grade.
  function paintSummary(show){
    $('result').hidden=!show;
    if(!show)return;
    const {replies,areas}=summary,p=mentor.profile(),words=drill.profile(),due=words.list.find(w=>w.days===0),review=p.reviews.find(r=>r.days===0);
    text('won',!replies?'Klic je bil prekratek za povzetek.':
      areas.length?'Samostojno: '+areas.slice(0,3).map(i=>mentor.areas[i].toLowerCase()).join(' · ')+'.':count(replies,'samostojen odgovor','samostojna odgovora','samostojni odgovori','samostojnih odgovorov')+'.');
    $('won').parentElement.dataset.empty=String(!replies);
    const unfinished=course.unfinished(),open=words.fixed.length?'vadi: '+words.fixed.slice(0,3).map(w=>'»'+w+'«').join(', '):unfinished||(review?'utrdi: '+review.title.toLowerCase():due?'preveri besedo »'+due.word+'«':'');
    text('left',open?open[0].toUpperCase()+open.slice(1)+(/[.!?]$/.test(open)?'':'.'):'');
    $('left').parentElement.hidden=!open;
    const s=course.scene();
    text('next',unfinished?'Naslednjič nadaljuješ ta pogovor: '+s.who+', '+s.role+'.':'Naslednjič '+s.who+'. '+(s.kind===1?'Ti začneš. ':'')+s.task);
  }
  function fillList(id,rows,empty){
    $(id).replaceChildren(...(rows.length?rows:[[empty,'']]).map(([a,b])=>{
      const li=document.createElement('li'),name=document.createElement('span'),note=document.createElement('small');
      name.textContent=a;note.textContent=b;li.append(name,note);return li;
    }));
  }
  const dayName=(day,style)=>new Intl.DateTimeFormat('sl',{timeZone:'UTC',...style}).format(new Date(day*86400000));
  function paintTrend(){
    const t=journal.trend();
    $('trend').hidden=!t.any;
    if(!t.any)return;
    const top=Math.max(4,...t.days.map(d=>d.replies)),words=n=>count(n,'odgovor','odgovora','odgovori','odgovorov');
    text('week',words(t.week));
    text('weekNote','v zadnjih 7 dneh'+(t.before?', teden prej '+t.before:''));
    const say=d=>(d.day===t.days.at(-1).day?'Danes':dayName(d.day,{weekday:'long',day:'numeric',month:'numeric'}))+': '+
      (d.calls?words(d.replies)+', '+count(d.calls,'pogovor','pogovora','pogovori','pogovorov'):'brez pogovora');
    const tip=d=>text('tip',say(d));
    $('bars').replaceChildren(...t.days.map(d=>{
      const b=document.createElement('button'),bar=document.createElement('i');
      b.type='button';b.setAttribute('aria-label',say(d));
      bar.style.height=d.replies?Math.max(5,d.replies/top*100)+'%':'0';
      b.append(bar);b.onclick=b.onfocus=b.onpointerenter=()=>tip(d);
      return b;
    }));
    tip(t.days.at(-1));
    text('from',dayName(t.days[0].day,{day:'numeric',month:'numeric'}));
    $('rows').replaceChildren(...t.days.filter(d=>d.calls).reverse().map(d=>{
      const tr=document.createElement('tr');
      for(const v of [dayName(d.day,{day:'numeric',month:'numeric'}),d.calls,d.replies,d.solo]){const td=document.createElement('td');td.textContent=v;tr.append(td);}
      return tr;
    }));
  }
  function paintProfile(){
    const p=mentor.profile(),d=drill.profile(),prefs=course.preferences(),s=course.scene(),idle=state==='off';
    text('pace',p.level);text('count',p.sessions);text('turns',p.turns);text('explain',p.explanation);
    paintTrend();
    const known=journal.known(),times=(n,days)=>n+'× samostojno'+(days>1?' v '+days+' dneh':'');
    fillList('known',[...known.filter(a=>a.firm).map(a=>[mentor.areas[a.area],times(a.times,a.days)]),
      ...d.firm.map(w=>['Beseda »'+w+'«','razumljiva tudi čez mesec dni'])],'Sem pride, kar vsaj trikrat poveš brez vzora, v najmanj dveh dneh.');
    const when=n=>n?'čez '+count(n,'dan','dneva','dni','dni'):'ob naslednji priložnosti';
    fillList('reviews',[...p.reviews.map(r=>[r.title,when(r.days)+(r.wins?' · '+r.wins+'× samostojno':'')]),
      ...d.list.map(w=>['Izgovor »'+w.word+'«'+(w.meaning?' · '+w.meaning:''),when(w.days)+(w.wins?' · '+w.wins+'× razumljivo':'')]),
      ...known.filter(a=>!a.firm).map(a=>[mentor.areas[a.area],times(a.times,a.days)])],'Trenutno ni odprtih ponovitev.');
    text('plan',s.who+(s.role?', '+s.role:'')+'. '+s.task);
    text('story',prefs.story?'Zadnja vaja · '+prefs.story:'Ni shranjene zgodbe.');
    $('forgetStory').hidden=!prefs.story||!idle;
    for(const k of ['background','goal','rate','partner']){$(k).disabled=!idle;$(k).selectedIndex=prefs[k];}
    text('storageInfo',prefs.temporary?'Shranjevanje ni dostopno. Nastavitve ostanejo samo do zaprtja strani.':
      idle?'Shranjeno samo v tem brskalniku. Spremembe veljajo od naslednjega klica.':'Nastavitve lahko spremeniš po klicu.');
    $('reset').disabled=!idle;
  }
  function paint(){
    const on=state==='on',idle=state==='off',visible=cc&&!road,practice=on?drill.view():null,step=practice?.step||0,fix=!step&&practice?.model||'',gap=!step&&practice?.gap||null;
    course.drive(road);
    const scene=course.scene(),speaking=mode==='speaking',yours=step&&practice.turn==='attempt'&&!speaking&&!waiting;
    document.body.dataset.state=state;
    const phase=idle?'idle':!on?'connecting':muted?'muted':waiting?'waiting':mode;
    document.body.dataset.mode=phase;
    document.body.dataset.road=String(road);
    document.body.dataset.drill=String(!!step||!!fix);
    document.body.dataset.view=idle&&summary&&!road?'summary':state;
    window.FalkeOrb?.change(phase,road);
    text('level',mentor.profile().level);
    $('subtitle').lang=on?'de-AT':'sl';
    $('road').setAttribute('aria-pressed',String(road));$('cc').setAttribute('aria-pressed',String(visible));
    $('mute').setAttribute('aria-pressed',String(muted));
    $('mute').setAttribute('aria-label',muted?'Vklopi mikrofon':'Izklopi mikrofon');
    $('mute').hidden=!on||(road&&!muted);
    $('slow').hidden=!on||road;
    $('say').hidden=!on||road;
    $('say').disabled=!course.started()&&!step;
    $('say').setAttribute('aria-pressed',String(!!step));
    $('say').querySelector('span').textContent=step?'Preskoči':'Izgovor';
    $('connect').disabled=state==='closing'||locked;
    $('connect').querySelector('span').textContent=({on:'Končaj',off:summary?'Nov pogovor':'Začni pogovor',connecting:'Prekliči',closing:'Zaključujem …'})[state];
    // During a call the line beside the name shows whom Markus is playing.
    const playing=on&&course.started()&&scene.role;
    text('place',playing?'kot '+scene.who:'Graz');text('role',playing?', '+scene.role:'');
    if(on)text('status',muted?'Mikrofon je izklopljen':fix&&!speaking&&!waiting?'Ponovi za Markusom':step?'Izgovor '+step+' od 2 · '+(yours?'ponovi na glas':waiting?'čakam …':'poslušaj'):
      waiting?'Čakam na odgovor …':speaking?'Markus govori':'Markus posluša');
    if(idle&&solo.active())return paintSolo();
    $('connect').hidden=false;
    paintSummary(idle&&!!summary&&!road);
    $('swap').hidden=$('alone').hidden=!idle||locked;
    if(!idle||road||!solo.available())$('alone').hidden=true;
    for(const id of ['road','cc'])$(id).hidden=false;
    for(const id of ['replay','skip'])$(id).hidden=true;
    // In a call the task stays visible only when the learner leads or has to catch a mistake.
    text('mission',on&&visible&&!step&&scene.kind?'Naloga · '+scene.task:'');
    if(idle){
      const fresh=!summary||road;
      text('subtitle',fresh&&!locked?scene.who+(scene.role?' · '+scene.role:''):'');
      text('subtext',locked?'':road?'Klic nastavi in začni, ko je avto parkiran.':fresh?(scene.kind===1?'Ti začneš. ':'')+scene.task:'');
    }else{
      text('subtitle',!on||!visible?'':step?practice.line:fix?fix:waiting?response:last);
      text('subtext',!on?'':road?'Za konec reci »Stopp«.':!visible?'':step?[practice.meaning,practice.hint].filter(Boolean).join('\n'):
        waiting&&!fix?'':[translation,practice?.hint?'Namig · '+practice.hint:''].filter(Boolean).join('\n'));
    }
    const heard=step&&practice.heard?practice.heard===1?'V prepisu je bilo razumljivo.':'Prepis te besede ni ujel. Poslušaj še enkrat.':
      gap?gap.ok?'V prepisu je zdaj pravilno.':gap.pairs.map(p=>p.got?'»'+p.got+'« → »'+p.want+'«':'manjka »'+p.want+'«').join('   '):'';
    $('reply').hidden=!on||!visible||!heard&&(!!step||waiting||!response||speaking);
    $('reply').lang=heard?'sl':'de';$('reply').dataset.gap=String(!!gap&&!gap.ok||!!step&&practice.heard===2);
    text('reply',on&&visible?heard||response:'');
    text('privacy',idle?summary&&lastCall||'ElevenLabs prejme zvok in porablja kredite.':road?'Med vožnjo ne upravljaj telefona.':
      step?'Vzemi si čas. »Genug« konča vajo.':'Tapni besedo za izgovor  ·  »Langsamer«  ·  »Auswertung«');
    if($('settings').open)paintProfile();
  }
  // Practice on the device. The same orb and text, but no call behind it.
  function paintSolo(){
    const v=solo.view(),done=v.state==='done',r=v.result;
    document.body.dataset.state='solo';document.body.dataset.view='solo';document.body.dataset.drill='true';
    const phase=v.state==='say'?'speaking':v.state==='listen'?'listening':'idle';
    document.body.dataset.mode=phase;window.FalkeOrb?.change(phase,false);
    paintSummary(false);text('mission','');text('place','Graz');text('role','');warn('');
    for(const id of ['swap','alone','road','cc','mute','slow'])$(id).hidden=true;
    for(const id of ['replay','skip'])$(id).hidden=done;
    $('say').hidden=false;$('say').disabled=false;$('say').setAttribute('aria-pressed','false');$('say').querySelector('span').textContent='Končaj vajo';
    $('replay').disabled=v.state==='say'||v.state==='listen';
    text('status',done?'Vaja je končana':'Izgovor brez kreditov · '+v.at+' od '+v.of);
    $('subtitle').lang=v.phase==='check'||done?'sl':'de-AT';
    text('subtitle',done?(v.first?count(v.first,'beseda','besedi','besede','besed')+' takoj razumljivo.':'Besede se vrnejo jutri.'):v.line);
    text('subtext',done?'Markus jih preveri tudi v naslednjem pogovoru.':[v.meaning,v.hint].filter(Boolean).join('\n'));
    const trouble={silence:'Nisem slišal odgovora. Tapni in povej na glas.',blocked:'Mikrofon je blokiran. Dovoli ga v brskalniku.',network:'Prepoznava govora ni dosegljiva. Poskusi znova.',unsupported:'Ta brskalnik ne prepozna govora. Poslušaj in ponovi sam.'};
    text('reply',done||!r?'':r.error?trouble[r.error]:r.ok?'Razumljivo.':(r.near?'Skoraj. ':'')+(r.pairs.length?r.pairs.map(([want,got])=>'»'+got+'« → »'+want+'«').join('   '):'Slišano: »'+r.heard+'«'));
    $('reply').hidden=!$('reply').textContent;$('reply').lang='sl';$('reply').dataset.gap=String(!!r&&!r.ok);
    $('connect').hidden=false;$('connect').disabled=v.state==='say'||v.state==='shown';
    $('connect').querySelector('span').textContent=done?'Zaključi':{say:'Poslušaj …',listen:'Poslušam …',shown:'Preverjam …'}[v.state]||'Povej';
    text('privacy','Brez klica in kreditov. Tvoj govor prepozna brskalnik.');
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
    if(state==='closing'||state==='off'){
      clearInterval(ears);course.end();drill.end();
      const result=journal.end();
      if(talked){
        summary=result;
        if(callStart){
          const seconds=Math.round((Date.now()-callStart)/1000);
          lastCall='Klic '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+', približno '+(Math.max(10,Math.round(seconds/60*creditsPerMinute/10)*10)).toLocaleString('sl')+' kreditov.';
          callStart=0;
        }
      }
    }
    if(state==='off'){
      release();mentor.end();awaitReply(false);ticket++;last=response=translation='';seen.clear();muted=false;
      const issue=msg!=='Pogovor je končan.'&&msg!=='Povezovanje preklicano.';
      text('status',issue?'Klic ni vzpostavljen':msg);
      warn(issue?msg:farewell);farewell='';
      $('direct').hidden=!issue||!remote;
    }else if(state==='on'){
      if(!talked){talked=true;callStart=Date.now();openEars();}
      hold();
      warn(msg!=='Povezava je vzpostavljena.'?msg:'');
    }else text('status',msg);
    paint();
  }
  async function translate(){
    const phrase=last,job=++ticket;
    translation='';
    if(!phrase||!cc||road)return;
    let sl=known(phrase);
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
  function practise(chosen=''){
    if(state!=='on')return;
    const step=drill.active()?chosen?null:drill.stop():drill.start({chosen});
    if(!step)return;
    quietUntil=0;heardAt=Date.now();
    if(step.update)link.update(step.update);
    if(step.send&&link.send(step.send))awaitReply(true);
    paint();
  }
  function onMessage({source,role,message,event_id}){
    if(!message?.trim())return;
    const me=source==='user'||role==='user',line=message.trim();
    // Silence sometimes arrives as a line of dots.
    if(course.control(line)||(me&&(line===slower||!/[\p{L}\d]/u.test(line))))return;
    if(event_id!=null){
      const key=JSON.stringify([me,event_id,line]);
      if(seen.has(key))return;
      seen.add(key);
    }
    if(me){
      const command=line.toLowerCase().replace(/[.,!?]+/gu,'').trim();
      if(/^(?:markus )?(?:stopp?|beende das gespräch|pogovor končaj|končaj pogovor|zaključi pogovor|konec pogovora)$/u.test(command)){link.stop();return;}
      quietUntil=0;heardAt=Date.now();
      response=line;awaitReply(true);
      const repeat=drill.repeated(line),step=drill.user(line);
      if(step){
        // Copying a model is practice. It never reaches the scene or the learning record.
        if(step.update)link.update(step.update);
        if(step.send)link.send(step.send);
      }else{
        const stage=repeat?'':course.heard(line,true),result=repeat?{}:mentor.user(line);
        journal.add(result);
        const notes=[result.update,stage,repeat?'':drill.notice(line,road)].filter(Boolean).join(' ');
        if(notes)link.update(notes);
      }
    }else{
      const practising=drill.active();
      awaitReply(false);turn++;last=line;response='';
      // "Are you still there?" is not part of the scene and changes nothing in it.
      if(/(?:bist du|sind sie) (?:noch )?(?:da|dran)\b|hörst du mich|hören sie mich/iu.test(line)){translate();paint();return;}
      if(drill.agent(line)){
        const reminder=drill.remind();
        if(reminder)link.update(reminder);
      }else{
        if(practising)link.update(drill.context());
        course.heard(line);mentor.agent(line);
        const stale=/^(?:sehr gut|perfekt|super|guter versuch)|(?:möchtest du|wollen wir|willst du|sollen wir) (?:noch |jetzt )?(?:weiter|üben|eine runde)|machen wir weiter\?/iu.test(line);
        if((stale&&turn-previousNotice>=4)||(course.job.test(line)&&turn<=3)){
          if(link.update('React only to my answer. Move to a concrete event in the practice plan. Skip praise, occupation questions and invitations to continue.'))previousNotice=turn;
        }
      }
      translate();
    }
    paint();
  }
  function onCorrection({original_agent_response,corrected_agent_response}){
    if(last!==original_agent_response?.trim())return;
    last=corrected_agent_response?.trim()||'';
    if(!drill.active()){course.heard(last,false,true);mentor.agent(last,true);}
    translate();paint();
  }
  function onMode(value){
    mode=value;modeAt=Date.now();course.mode(value);
    if(value==='speaking'){awaitReply(false);quietUntil=0;}else giveTime();
    paint();
  }
  $('connect').onclick=()=>{
    if(link.active()){link.stop();return;}
    if(solo.active()){if(solo.view().state==='done'){solo.stop();paint();}else solo.act();return;}
    solo.stop();seen.clear();last=response=translation='';turn=0;previousNotice=-8;muted=talked=false;mode='listening';farewell='';
    $('direct').hidden=true;warn('');course.drive(road);course.begin();mentor.begin();drill.begin();journal.begin();prepareTranslation();
    link.start({agentId:remote,onState,onMessage,onCorrection,onMode,
      context:[voiceRules,handsFree(),mentor.context(),course.context(),drill.context()].join(' ')});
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
  $('mute').onclick=()=>{if(link.mute(!muted)){muted=!muted;giveTime();paint();}};
  const slower='Bitte sprich langsamer. Wiederhole nur den letzten Satz.';
  $('slow').onclick=()=>{
    quietUntil=0;heardAt=Date.now();
    if(link.send(slower)){
      const {update}=drill.user('Langsamer')||mentor.user('Langsamer');
      if(update)link.update(update);
      paint();
    }
  };
  $('say').onclick=()=>{if(solo.active()){solo.stop();paint();}else practise();};
  $('alone').onclick=()=>{if(state==='off'){solo.begin(paint);paint();}};
  $('replay').onclick=()=>solo.replay();
  $('skip').onclick=()=>solo.skip();
  // Tap a word in Markus's line to hear it slowly and repeat it.
  $('subtitle').onclick=e=>{
    if(state!=='on'||road||waiting||muted||drill.active()||!course.started())return;
    const spot=document.caretPositionFromPoint?.(e.clientX,e.clientY),range=spot?null:document.caretRangeFromPoint?.(e.clientX,e.clientY);
    const node=spot?.offsetNode??range?.startContainer,at=spot?.offset??range?.startOffset;
    if(node?.nodeType!==3||!$('subtitle').contains(node))return;
    const before=/\p{L}*$/u.exec(node.data.slice(0,at))[0],after=/^\p{L}*/u.exec(node.data.slice(at))[0];
    if((before+after).length>1)practise(before+after);
  };
  for(const k of ['background','goal','rate','partner'])$(k).onchange=()=>{
    if(state==='off')course.setPreference(k,$(k).selectedIndex);
    paint();
  };
  $('swap').onclick=()=>{if(state==='off'){course.skip();paint();}};
  $('profile').onclick=()=>{$('settings').showModal();paint();$('settings').scrollTop=0;};
  $('close').onclick=()=>$('settings').close();
  $('forgetStory').onclick=()=>{course.forgetStory();paint();};
  $('reset').onclick=()=>{
    if(state==='off'&&confirm('Izbrišem učni spomin o pogovorih na tej napravi?')){
      for(const part of [mentor,course,drill,journal])part.reset();
      summary=null;paint();
    }
  };
  if(remote)$('direct').href='https://elevenlabs.io/app/talk-to?agent_id='+encodeURIComponent(remote);
  $('archive').hidden=!local;
  text('captionInfo',local?'Nemški prepis dopolni lokalni prevajalnik, če je na voljo.':'Nemški prepis pride po replikah. Slovenski prevod se pokaže za znane stavke ali kadar ima brskalnik pripravljen ustrezen prevajalnik. Sicer reci »Razloži po slovensko«.');
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)hold();});
  window.addEventListener('pagehide',()=>{release();solo.stop();mentor.end();});
  paint();
  if(locked){
    warn('Ta naslov sam ne omogoča klica. Odpri svojo zasebno povezavo ali jo prilepi spodaj.');
    $('unlock').hidden=false;
    $('unlock').oninput=()=>{
      const id=idIn($('unlock').value.trim());
      if(id){location.hash='agent='+id;location.reload();}
    };
    window.addEventListener('hashchange',()=>location.reload());
  }
})();
