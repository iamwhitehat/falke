'use strict';
// Live practice only. This suggests task difficulty from limited transcript cues.
// No language score, ASR accuracy, pronunciation or listening grade is inferred.
window.Mentor=(()=>{
  const key='graz.mentor.v1';
  const levels=['A1','A2','B1','B2','C1'];
  const program=[
    ['Kratke povedi','Naroči malico in sam vprašaj za ceno.','Speak slowly, one short clause. Accept short replies.','Ordering a snack in Graz. Let me ask the price.'],
    ['Ura, kraj in količina','Dogovori se za srečanje in preveri spremembo ure.','Use familiar short sentences.','Arrange a meeting, then change the time and let me confirm it.'],
    ['Razlog in dogovor','Pojasni zamudo in predlagaj nov rok.','Use clear natural speech.','Let me explain a delay and propose a new deadline.'],
    ['Pogoji in tveganja','Razjasni pogoj dobave in ponudi dve izvedljivi možnosti.','Use natural pace.','Add one delivery constraint. Let me clarify it and offer two alternatives.'],
    ['Pogajanje in povzetek','Obravnavaj ugovor kupca in povzemi obveznosti obeh strani.','Use nuanced Austrian business German.','Raise one buyer objection, then let me summarize both parties’ commitments.']
  ];
  const dates='(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)';
  const skills=[
    null,
    ['Dan ali rok','Pri drugem dnevu loči »am« za dan in »bis« za rok.',
      'whether a day means on or by; elicit a different weekday without supplying the preposition',
      new RegExp('\\b(?:bei|in) '+dates+'\\b'),new RegExp('\\b(?:am|bis(?: zum)?) '+dates+'\\b')],
    ['Vljudna prošnja','Z »ich möchte« prosi za nekaj drugega.',
      'the first-person form of möchten; elicit a different request',
      /(?:^|(?:weil|dass|aber) )ich möchten\b/,/\bich möchte\b/],
    ['Naročilo v kavarni','Naroči drugo pijačo in uporabi ustrezno končnico.',
      'the ending in a masculine drink order; elicit a new order',
      /\b(?:eine|einen) große (?:kaffee|tee)\b/,/\beinen (?:großen|kleinen) (?:kaffee|tee)\b/]
  ];
  const weekdays=['','montag','dienstag','mittwoch','donnerstag','freitag','samstag','sonntag'];
  // Variety required for the next trial pace, never a CEFR classification.
  // Turns, calls, longer turns, questions, reasons, conditions, contrasts.
  const stages=[[5,1,3,1,0,0,0],[14,2,8,3,2,0,0],[32,4,18,6,5,3,0],[64,8,40,12,10,7,4]];
  function hasEvidence(d,pace){
    const evidence=[d.turns,d.sessions,d.extended,d.questions,d.reasons,d.conditions,d.contrasts];
    return stages[pace]?.every((n,i)=>evidence[i]>=n);
  }
  const blank=()=>({turns:0,sessions:0,pace:0,extended:0,questions:0,reasons:0,conditions:0,
    contrasts:0,changed:0,slowed:0,skill:0,noted:0,weekday:0});
  let memory=blank(),temporary=false,call=null;
  // Read before each write so another tab's results and a reconnect survive.
  // Never send values from storage or transcribed words verbatim to the tutor.
  function read(){
    if(temporary)return memory;
    try{
      const raw=localStorage.getItem(key);
      let data;
      try{data=JSON.parse(raw);}catch{/* Ignore a damaged entry. */}
      const clean=blank();
      for(const field of Object.keys(clean)){
        const n=data?.[field];
        if(Number.isSafeInteger(n)&&n>=0&&n<=1e7)clean[field]=n;
      }
      if(clean.pace>=levels.length||clean.skill>=skills.length||clean.weekday>=weekdays.length||clean.slowed>2||
         clean.sessions>clean.turns||clean.changed>clean.turns||clean.noted>clean.turns||
         clean.pace>0&&!hasEvidence(clean,clean.pace-1))return memory=blank();
      memory=clean;
    }catch{temporary=true;}
    return memory;
  }
  function save(d){
    memory=d;
    try{localStorage.setItem(key,JSON.stringify(d));temporary=false;}catch{temporary=true;}
  }
  function begin(){
    if(!call)call={seen:new Set(),models:[],assisted:false,counted:false,turns:0,prompts:0,slower:false,retested:false};
  }
  function end(){call=null;}
  function reset(){
    const active=!!call;
    end();memory=blank();
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
    if(active)begin();
  }
  function profile(){
    const d=read(),topic=skills[d.skill]||program[d.pace];
    let explanation=d.slowed===2?'Dvakrat si nakazal težave z razumevanjem. Poskusiva s krajšimi povedmi.':
      d.slowed?'Na tvojo prošnjo vadiva počasneje.':
      d.skill?'Prepis nakazuje mesto za preverjanje. Prepoznava govora se lahko zmoti.':
      !d.turns?'Začniva s kratkimi odgovori. Oznaka opisuje tempo vaje.':
      !d.pace?'Za težji preizkus zbiram različne samostojne odgovore in vprašanja.':
      'V prepisu se pojavljajo daljši odgovori in vprašanja. Težja naloga je poskus, ne ocena znanja.';
    if(temporary)explanation+=' Shranjevanje ni na voljo. Napredek ostane le na tej strani.';
    return {level:levels[d.pace],turns:d.turns,sessions:d.sessions,focus:topic[0],next:topic[1],explanation};
  }
  function probe(d){
    const example=d.skill===1?' Use '+(d.weekday===2?'Donnerstag':'Dienstag')+' as the new fact.':'';
    return 'Check '+skills[d.skill][2]+'.'+example+' Treat it as uncertain. Never imply I made an error based on ASR alone.';
  }
  function context(){
    const d=read();
    return 'Silent practice plan, not a grade. Keep the chosen scene and explicit learner settings. '+
      levels[d.pace]+' trial pace. '+program[d.pace][2]+' '+
      (d.slowed?'Shorter clauses and longer pauses. ':'')+
      (d.skill?probe(d):'Next topic unless already in a chosen scene: '+program[d.pace][3]+' Use new facts.')+
      ' Guided only: cue one repair, wait, then retest later without a model. In role-play or exams defer teaching to review. Never judge pronunciation from text.';
  }
  const clean=text=>typeof text==='string'?(text.slice(0,2000).normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' '):'';
  const shape=s=>s.replace(/^(?:(?:ja|also|genau|hmm?|ähm?|okay) )+/,'')
    .replace(/\b(?:\d+|dreizehn|dreißig|dreissig|vierzehn|vierzig|sechzehn|sechzig)\b/g,'#');
  function agent(text){
    if(!call)return;
    const s=clean(text);
    if(!s)return;
    call.prompts++;
    call.models=[shape(s),...call.models].slice(0,3);
    call.assisted=/\b(?:sprich (?:mir )?(?:bitte )?nach|sag(?:e)? (?:bitte )?(?:nach|noch einmal|noch mal)|wiederhol(?:e)? (?:bitte )?(?:das|den|dies|jetzt)|so sagt man|du kannst (?:auch )?sagen|richtig (?:ist|heißt es)|versuch es (?:noch einmal|noch mal)|ponovi za)\b/.test(s);
  }
  const command=/^(?:(?:bitte|kannst du|können sie) )?(?:(?:noch )?(?:einmal|mal|mal bitte)|nochmal|nochmals|weiter|pause|stopp?|ende|schluss|tschüss|auf wiedersehen|auswertung|prüfung|rollenspiel|üben|aussprache üben|auf hochdeutsch|wie sagt man das in graz|sprich langsamer|wiederholen|wiederhol das|kannst du das wiederholen|razloži po slovensko|ponovi|naprej|nadaljuj|slower|repeat|again|continue)(?: bitte)?$/;
  const slow=/^(?:(?:bitte|sprich|sprechen sie|kannst du|könntest du|könn(?:t)?en sie|etwas|noch|ein bisschen) )*(?:langsamer|einfacher|zu schnell|zu schwer|zu schwierig|das ist zu (?:schwer|schnell|schwierig)|počasneje|počasnejši|slower)(?: bitte| sprechen)?$/;
  const confused=/^(?:(?:sorry|leider|entschuldigung|tut mir leid|nein) )?(?:(?:ich )?verstehe? (?:(?:das|es|sie|dich|die frage|leider|noch|gar) )*nicht|ich hab(?:e)? (?:(?:das|es|sie|dich|die frage|leider|noch|gar) )*nicht verstanden|das (?:verstehe ich nicht|habe ich nicht verstanden)|nicht verstanden|ne razumem|nisem razumel|i don t understand)$/;
  const controls=/^(?:aussprache üben |wie sagt man |was bedeutet |was heißt |erklär(?:e)? (?:mir )?(?:bitte )?das |bitte wiederhol|(?:kannst du|könntest du|könn(?:t)?en sie) (?:das )?(?:bitte )?(?:noch ?mal|noch einmal|wiederholen)|ich verstehe (?:das )?nicht\b|ich habe (?:das )?nicht verstanden\b)/;
  const german=/\b(?:ich|wir|sie|du|er|es|das|der|die|dem|den|einen|eine|ein|mein|meine|mich|mir|bitte|bis|möchte|habe|bin|kann|können|wann|wo|wer|wie|warum|welche|was|gibt|brauche|brauchen|würde|könnten|hätte|muss|ist|sind|kommt|kommen|passt)\b/;
  const question=/^(?:wer|was|wie|wo|wohin|womit|wieviel|wann|warum|welche\w*|kann|könn(?:t?en|test)|kannst|darf|haben|hast|ist|sind|gibt|passt|wären|würden|sollen|möchten|brauchen|heißt|stimmt)\b/;
  function echoed(s){
    const phrase=' '+s+' ';
    return call.models.some(m=>(' '+m+' ').includes(phrase));
  }
  function advance(d){
    if(d.skill||d.turns-d.changed<5||d.turns-d.questions<2||!hasEvidence(d,d.pace))return false;
    d.pace++;d.changed=d.turns;d.slowed=0;
    return true;
  }
  function user(text){
    const silence={update:''};
    const s=clean(text);
    if(!call||!s)return silence;
    const difficulty=confused.test(s);
    if(difficulty){
      const last=call.confusion;
      if(last&&last.text===s&&last.prompt===call.prompts)return silence;
      call.confusion={text:s,prompt:call.prompts,at:call.turns};
      if(!last||call.turns-last.at>2||call.prompts-last.prompt>4)return silence;
    }
    if(difficulty||slow.test(s)){
      if(call.slower)return silence;
      call.slower=true;
      const d=read();
      d.pace=Math.max(0,d.pace-1);d.changed=d.turns;d.slowed=difficulty?2:1;
      save(d);
      return {update:'Slow down, rephrase with one familiar clause and allow more time. Keep the same scene. Do not mention an assessment.'};
    }
    if(command.test(s)||controls.test(s))return silence;
    const signature=shape(s),assisted=call.assisted;
    call.assisted=false;
    if(call.seen.has(signature))return silence;
    call.seen.add(signature);
    if(assisted||echoed(signature))return silence;
    const suspect=skills.findIndex(row=>row&&row[3].test(s));
    const words=s.split(' ');
    if(suspect<1&&(words.length<3||new Set(words).size<3||!german.test(s)))return silence;
    const d=read();
    if(!call.counted||!d.sessions){d.sessions++;call.counted=true;}
    d.turns++;call.turns++;
    let update='';
    if(suspect<1){
      if(words.length>=5&&new Set(words).size>=4)d.extended++;
      if(question.test(s)||text.includes('?'))d.questions++;
      if(/\b(?:weil|denn|deshalb|daher|deswegen|damit)\b/.test(s))d.reasons++;
      if(/\b(?:wenn|falls|sofern|vorausgesetzt)\b/.test(s))d.conditions++;
      if(/\b(?:obwohl|allerdings|dennoch|einerseits|andererseits|stattdessen|trotzdem)\b/.test(s))d.contrasts++;
    }
    if(d.skill&&d.turns-d.noted>16)d.skill=0;
    if(suspect>0&&!d.skill){
      d.skill=suspect;d.noted=d.turns;
      d.weekday=Math.max(0,weekdays.indexOf(skills[suspect][3].exec(s)[1]));
      call.retested=false;
      update=probe(d)+' In guided mode, first allow one self-repair. During role-play save feedback for review.';
    }else if(d.skill){
      const match=s.match(skills[d.skill][4]);
      const delayed=call.turns===1&&d.turns>d.noted||d.turns-d.noted>=3;
      if(delayed&&suspect<1&&match&&(!d.weekday||weekdays.indexOf(match[1])!==d.weekday)){
        d.skill=0;d.weekday=0;
      }else if(!call.retested&&d.turns-d.noted>=3){
        call.retested=true;
        update='At the next natural moment, retest without a hint. '+probe(d)+' Stay in character.';
      }
    }
    if(advance(d))update='Try one slightly harder task if compatible with the selected mode. '+program[d.pace][2]+' Keep the current scene and wait.';
    save(d);
    return {update};
  }
  return {begin,user,agent,profile,context,reset,end};
})();
