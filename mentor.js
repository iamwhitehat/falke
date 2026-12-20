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
  const intervals=[1,3,7,30];
  const today=()=>Math.floor(Date.now()/86400000);
  const indices=skills.slice(1).map((_,i)=>i+1);
  const slots=Object.fromEntries(indices.flatMap(i=>['due','round','since','fact','attempt'].map(k=>[k+i,0])));
  const blank=()=>({...slots,turns:0,sessions:0,pace:0,extended:0,questions:0,reasons:0,conditions:0,
    contrasts:0,changed:0,slowed:0,skill:0,noted:0,weekday:0,areas:0,proof:0,atLevel:0,placed:0});
  let memory=blank(),temporary=false,call=null;
  const queue=d=>indices.filter(i=>d['due'+i]>0).sort((a,b)=>d['due'+a]-d['due'+b]||d['since'+a]-d['since'+b]);
  function choose(d){
    const next=queue(d).find(i=>d['due'+i]<=today())||0;
    d.skill=next;d.noted=d['since'+next]||0;d.weekday=next===1?d.fact1:0;
  }
  const prompts=[null,
    [['Welcher Tag passt Ihnen für die Montage?','Kateri dan vam ustreza za montažo?'],
      ['Wann soll ich die Teile abholen?','Kdaj naj prevzamem dele?'],['Wann brauchen Sie das Angebot?','Kdaj potrebujete ponudbo?']],
    [['Was wünschen Sie zum Frühstück?','Kaj želite za zajtrk?'],
      ['Was darf ich Ihnen bringen?','Kaj vam lahko prinesem?'],['Was hätten Sie gern für die Pause?','Kaj bi radi za malico?']],
    [['Was darf es zu trinken sein?','Kaj boste pili?'],
      ['Was bestellen Sie für Ihren Kollegen?','Kaj naročite za sodelavca?'],['Was trinken Sie heute?','Kaj boste pili danes?']]];
  function reviewTask(){
    const d=read();
    if(!d.skill)return null;
    const rows=prompts[d.skill],[line,sl]=rows[d.sessions%rows.length];
    return ['Ponovitev · '+skills[d.skill][0],line,sl];
  }
  function fact(i,s){
    if(i===1)return Math.max(0,weekdays.indexOf(s.match(/\b(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/)?.[0]));
    return ['','kaffee','tee','wasser','semmel','brot','saft','angebot','termin'].findIndex(v=>v&&s.includes(v))+1;
  }
  // Read before each write so another tab's results and a reconnect survive.
  // Never send values from storage or transcribed words verbatim to the tutor.
  function read(){
    if(temporary){choose(memory);return memory;}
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
         clean.placed>levels.length||clean.pace>0&&clean.pace>=clean.placed&&!hasEvidence(clean,clean.pace-1))return memory=blank();
      // Bring the previous single target forward without discarding earlier counters.
      if(clean.skill&&!clean['due'+clean.skill]){
        clean['due'+clean.skill]=today();
        clean['since'+clean.skill]=clean.noted;
        if(clean.skill===1)clean.fact1=clean.weekday;
      }
      for(const i of indices){
        if(clean['due'+i]>today()+31||clean['round'+i]>intervals.length||clean['since'+i]>clean.turns)clean['due'+i]=0;
        if(clean['fact'+i]>9)clean['fact'+i]=0;
      }
      choose(clean);memory=clean;
    }catch{temporary=true;}
    return memory;
  }
  function save(d){
    memory=d;
    try{localStorage.setItem(key,JSON.stringify(d));temporary=false;}catch{temporary=true;}
  }
  function begin(free=false){
    if(!call)call={free,seen:new Set(),models:[],assisted:false,counted:false,turns:0,prompts:0,slower:false,retested:false};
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
      d.slowed?'Na tvojo prošnjo vadiva krajše povedi pri isti težavnosti.':
      d.skill?'Prepis nakazuje mesto za preverjanje. Prepoznava govora se lahko zmoti.':
      !d.turns?'Začniva s kratkimi odgovori. Oznaka opisuje tempo vaje.':
      !d.pace?'Za težji preizkus zbiram različne samostojne odgovore in vprašanja.':
      'V prepisu se pojavljajo daljši odgovori in vprašanja. Težja naloga je poskus, ne ocena znanja.';
    if(temporary)explanation+=' Shranjevanje ni na voljo. Napredek ostane le na tej strani.';
    const reviews=queue(d).map(i=>({title:skills[i][0],days:Math.max(0,d['due'+i]-today()),wins:d['round'+i]}));
    return {level:levels[d.pace],turns:d.turns,sessions:d.sessions,focus:topic[0],next:topic[1],explanation,reviews};
  }
  function probe(d){
    const example=d.skill===1?' Use '+(d.weekday===2?'Donnerstag':'Dienstag')+' as the new fact.':'';
    return 'Check '+skills[d.skill][2]+'.'+example+' If it comes out wrong, correct it with your loop.';
  }
  function context(){
    const d=read();
    return 'Silent practice plan, not a grade. Keep the chosen scene and explicit learner settings. '+
      levels[d.pace]+' trial pace. '+program[d.pace][2]+' '+
      (d.slowed?'Shorter clauses and longer pauses. ':'')+
      (d.skill?probe(d):window.Course?'Respect the selected Falke activity.':'Next topic unless already in a chosen scene: '+program[d.pace][3]+' Use new facts.')+
      ' Correct mistakes at once with your correction loop, also inside this scene, then retest later without a model. Only a requested exam or role-play defers correction. You see text only, so never praise my pronunciation.';
  }
  const clean=text=>typeof text==='string'?(text.slice(0,2000).normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' '):'';
  const shape=s=>s.replace(/^(?:(?:ja|also|genau|hmm?|ähm?|okay) )+/,'')
    .replace(/\b(?:\d+|dreizehn|dreißig|dreissig|vierzehn|vierzig|sechzehn|sechzig)\b/g,'#');
  // Identify only narrow prompts. A matching answer is a cue for practice, not proof of truth.
  const targets=[
    ['Količina',/wie viele |welche (?:menge|stückzahl)|wie viel stück/,/\b(?:\d{1,4}|eins?|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn|zwanzig|dreißig|dreissig|vierzig|sechzig|hundert)\b/],
    ['Cena',/wie teuer|wie (?:hoch|viel).*(?:preis|kost)|was kost|welche[nr]? preis/,/\b(?:euro|cent|preis|kostet|kostenlos)\b|^\d+(?: \d+)?$/],
    ['Rok in čas',/\bwann\b|welche[mnr]? tag|wie spät|wie viel uhr|\bum wie viel\b/,/\b(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|uhr|morgen|heute|woche|mittag|nachmittag|halb|viertel|am abend|versand|ankunft|abfahrt)\b|(?:^| )übermorgen\b|^\d{1,2}(?: \d\d)?$/],
    ['Naročilo',/mit milch|schwarz oder|was darf es|was (?:trink|bestell)|was möchten sie (?:trinken|essen)/,/\b(?:milch|schwarz|kaffee|tee|wasser|melange|saft|semmel|brot|bier|espresso|zucker)\b/],
    ['Predstavitev',/wie heiß|wie heiss|wie ist (?:ihr|dein) name/,/^(?:mein name ist|ich heiße|ich heisse|ich bin) /],
    ['Kraj',/\bwo (?:bist|ist|sind|soll|treffen|finde|wart)/,/\b(?:in|im|beim|am|vor|hinter|bei|neben|hier|dort|links|rechts|gegenüber)\b/],
    ['Dostava',/liefern|lieferung|geht sich|wann kommt der lkw|fährt um/,/\b(?:ankunft|versand|abfahrt|lieferung|liefern|montag|dienstag|mittwoch|donnerstag|freitag|uhr|prüfe|klappt|anlieferung|fahrzeit|ankommen|dauert)\b|geht sich/],
    ['Vprašanje',/was (?:wollen|möchten) sie wissen|was fragst du|welche frage/,/^(?:was|wo|wer|wie|wann|kann|können|welche|ist|wäre|könnte|gibt)\b/],
    ['Razlog',/warum|weshalb|wieso/,/\b(?:weil|wegen|denn|deshalb|daher|damit)\b/],
    ['Pogoj',/unter welcher bedingung|was wäre wenn/,/\b(?:wenn|falls|sofern|vorausgesetzt)\b/]
  ];
  function agent(text,correction=false){
    if(!call)return;
    const s=clean(text);
    if(!s)return;
    if(!correction)call.prompts++;
    else call.models.shift();
    call.expected=call.free?0:targets.findIndex(t=>t[1].test(s))+1;
    call.models=[shape(s),...call.models].slice(0,3);
    call.assisted=/\b(?:hör (?:mal )?(?:kurz|zu)|sprich (?:mir )?(?:bitte )?nach|sag(?:e)? (?:(?:es|das|den satz|bitte|jetzt|mal) )*(?:nach|noch einmal|noch mal|nochmal)|noch ?(?:ein)?mal langsam|es heißt|wiederhol(?:e)? (?:bitte )?(?:das|den|dies|jetzt)|so sagt man|du kannst (?:auch )?sagen|richtig (?:ist|heißt es)|versuch es (?:noch einmal|noch mal)|ponovi za)\b/.test(s);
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
    if(d.skill||d.turns-d.changed<5||d.turns-d.questions<2||!hasEvidence(d,d.pace)||
      d.proof-d.atLevel<3||d.areas.toString(2).split('1').length<4)return false;
    d.atLevel=d.proof;
    d.pace++;d.changed=d.turns;d.slowed=0;
    return true;
  }
  function user(text){
    const silence={update:''};
    const s=clean(text);
    if(!call||!s)return silence;
    if(/^(?:schneller|bitte schneller|normales tempo|wieder normal|normalno)$/.test(s)){
      call.slower=false;
      window.Course?.setPreference('rate',2);
      return {update:'Use a natural speaking speed again. Keep the task difficulty.'};
    }
    const difficulty=confused.test(s);
    if(difficulty){
      const last=call.confusion;
      if(last&&last.text===s&&last.prompt===call.prompts)return silence;
      call.confusion={text:s,prompt:call.prompts,at:call.turns};
      if(!last||call.turns-last.at>2||call.prompts-last.prompt>4)return silence;
    }
    if(!difficulty&&slow.test(s)&&!/einfacher|schwer|schwierig/.test(s)){
      if(call.slower)return silence;
      call.slower=true;window.Course?.setPreference('rate',1);
      return {update:'Slow down the voice only. Repeat just the last sentence with pauses. Keep the same task and difficulty.'};
    }
    if(difficulty||slow.test(s)){
      if(difficulty&&call.simplified)return silence;
      if(difficulty)call.simplified=true;
      const d=read();
      if(difficulty&&!call.free){
        d.pace=Math.max(0,d.pace-1);d.changed=d.turns;d.atLevel=d.proof;
      }
      if(call.free)return {update:'Use easier words for the same idea. Give one short example and wait.'};
      d.slowed=difficulty?2:1;
      save(d);
      return {update:'Slow down, rephrase with one familiar clause and allow more time. Keep the same scene. Do not mention an assessment.'};
    }
    if(command.test(s)||controls.test(s))return silence;
    const expected=call.expected||0,target=targets[expected-1];
    call.expected=0;
    const signature=target?s.replace(/\bdreizehn\b/g,'13').replace(/\bdrei(?:ß|ss)ig\b/g,'30'):shape(s),assisted=call.assisted;
    call.assisted=false;
    const key=expected+' '+signature;
    if(call.seen.has(key))return silence;
    call.seen.add(key);
    if(assisted||(!target&&echoed(signature))||(target&&call.models[0]===shape(s)))return silence;
    const suspect=call.free?-1:skills.findIndex(row=>row&&row[3].test(s));
    const words=s.split(' ');
    const timeCueOnly=expected===3&&words.length>3&&
      !/\b(?:ich|wir|sie|liefer\w*|ware|auftrag|besuch|termin|treffen|passt|klappt|anreise|bin|kann|können|komme\w*|geht|ankunft|abfahrt|zug|lkw|bus|beginn\w*)\b/.test(s);
    if(target&&suspect<1&&(timeCueOnly||!target[2].test(s))){
      return {update:'The answer may need clarification. Check the requested detail naturally, without declaring an error. Accept valid alternatives and clarification questions.'};
    }
    if(!target&&suspect<1&&(words.length<3||new Set(words).size<3||!german.test(s)))return silence;
    const d=read();
    if(!call.counted||!d.sessions){d.sessions++;call.counted=true;}
    d.turns++;call.turns++;
    // Free exchanges are conversation activity, never proof of a guided skill.
    if(call.free){save(d);return {update:'',counted:true,area:-1};}
    let update='';
    if(suspect<1){
      if(target){
        d.areas|=1<<(expected-1);d.proof++;
      }
      if(words.length>=5&&new Set(words).size>=4)d.extended++;
      if(question.test(s)||text.includes('?'))d.questions++;
      if(/\b(?:weil|denn|deshalb|daher|deswegen|damit)\b/.test(s))d.reasons++;
      if(/\b(?:wenn|falls|sofern|vorausgesetzt)\b/.test(s))d.conditions++;
      if(/\b(?:obwohl|allerdings|dennoch|einerseits|andererseits|stattdessen|trotzdem)\b/.test(s))d.contrasts++;
    }
    if(suspect>0){
      d['due'+suspect]=today();d['round'+suspect]=0;
      d['since'+suspect]=d.turns;d['fact'+suspect]=fact(suspect,s);
      d['attempt'+suspect]=d.sessions;
      choose(d);
      if(d.skill===suspect){
        call.retested=false;
        update=probe(d);
      }
    }else if(d.skill){
      const i=d.skill,match=s.match(skills[i][4]),value=fact(i,s);
      const delayed=d.sessions>d['attempt'+i]||d.turns-d.noted>=3;
      if(delayed&&match&&(!d['fact'+i]||value&&value!==d['fact'+i])){
        const n=d['round'+i];
        d['due'+i]=n<intervals.length?today()+intervals[n]:0;
        d['round'+i]=Math.min(n+1,intervals.length);
        d['since'+i]=d.turns;d['attempt'+i]=d.sessions;d['fact'+i]=value;
        d.skill=0;choose(d);call.retested=false;
        if(d.skill)update='Later in the scene, without a model: '+probe(d);
      }else if(!call.retested&&d.turns-d.noted>=3){
        call.retested=true;
        update='At the next natural moment, retest without a hint. '+probe(d)+' Stay in character.';
      }
    }
    if(advance(d))update='Try one slightly harder task if compatible with the selected mode. '+program[d.pace][2]+' Keep the current scene and wait.';
    save(d);
    // area: index of the detail Markus asked for and the learner supplied without a model, or -1.
    return {update,counted:true,area:target&&suspect<1?expected-1:-1};
  }
  // The monthly test sets the pace directly. Evidence from calls takes over from there.
  function place(level){
    const d=read(),n=Math.max(0,Math.min(levels.length-1,level));
    Object.assign(d,{pace:n,placed:n+1,changed:d.turns,atLevel:d.proof,slowed:0});save(d);
  }
  const pace=()=>read().pace,areas=targets.map(t=>t[0]),lines=()=>prompts.slice(1).flat();
  return {begin,user,agent,profile,context,reset,end,reviewTask,pace,place,areas,lines};
})();
