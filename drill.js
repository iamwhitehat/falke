'use strict';
// Repeat-after-me practice with a real pause after every model, and a record of the words that need it.
// The only test is the transcript: a word that comes back as another word was not understood. It says nothing about accent.
window.Drill=(()=>{
  const key='graz.drill.v1';
  // Word, meaning, model sentence, translation, mouth hint, accepted transcripts,
  // later question that needs the word, nudge for it, 1 if the question works without the screen.
  const words=[
    ['möchte','rad bi','Ich möchte einen Termin vereinbaren.','Rad bi se dogovoril za termin.',
      'Ö: zaokroži ustnice kot za o in reci e. Ch je mehak, skoraj šepetan j.',/\bmöchten?\b/,'Womit kann ich Ihnen helfen?','Prosi za termin.',0],
    ['fünf','pet','Wir brauchen fünf Platten.','Potrebujemo pet plošč.',
      'Ü: zaokroži ustnice kot za u in reci i.',/\b(?:fünf|5)\b/,'Wie viele Finger hat eine Hand?','Odgovori s številom.',1],
    ['dreizehn','trinajst','Es sind dreizehn Stück.','Trinajst kosov je.',
      'Naglas je na začetku: DRAJ-ceen. Z beri kot c, zadnji e je dolg.',/\b(?:dreizehn|13)\b/,'Wie viel ist zehn plus drei?','Izračunaj in odgovori.',1],
    ['dreißig','trideset','Die Montage dauert dreißig Minuten.','Montaža traja trideset minut.',
      'SS je oster s: DRAJ-sik. V Avstriji končni g pogosto zveni kot k.',/\b(?:drei(?:ß|ss)ig|30)\b/,'Wie viele Minuten hat eine halbe Stunde?','Odgovori s številom.',1],
    ['zwölf','dvanajst','Wir treffen uns um zwölf.','Dobimo se ob dvanajstih.',
      'Začni s cv. Ö: zaokroži ustnice kot za o in reci e.',/\b(?:zwölf|12)\b/,'Wie viele Monate hat ein Jahr?','Odgovori s številom.',1],
    ['Stück','kos','Wie viele Stück brauchen Sie?','Koliko kosov potrebujete?',
      'Začni s št. Ü: zaokroži ustnice kot za u in reci i.',/\bstück\b/,'Ich möchte Schilder bestellen.','Vprašaj, koliko kosov potrebuje.',0],
    ['Lieferung','dostava','Die Lieferung kommt am Freitag.','Dostava pride v petek.',
      'I je dolg: LII-fe-rung. Ng je en sam glas v nosu.',/\blieferung\b/,'Was kommt am Freitag an?','Povej, da pride dostava.',0],
    ['Rechnung','račun','Bitte schicken Sie mir die Rechnung.','Prosim, pošljite mi račun.',
      'Ch je mehak, skoraj šepetan j. Ng izgovori v nosu.',/\brechnung\b/,'Was brauchen Sie noch von mir?','Prosi za račun.',0],
    ['Angebot','ponudba','Ich schicke Ihnen heute das Angebot.','Danes vam pošljem ponudbo.',
      'Naglas je na začetku: AN-ge-boot. O je dolg.',/\bangebot\b/,'Wie geht es jetzt weiter?','Povej, da boš poslal ponudbo.',0],
    ['prüfen','preveriti','Ich muss das kurz prüfen.','To moram na hitro preveriti.',
      'Ü je dolg: zaokroži ustnice kot za u in reci i.',/prüfe/,'Geht sich das bis morgen aus?','Povej, da moraš še preveriti.',0],
    ['bestätigen','potrditi','Können Sie den Termin bestätigen?','Lahko potrdite termin?',
      'Naglas je na ä: be-ŠTEE-ti-gen. St beri kot št.',/bestätig/,'Der Termin ist am Montag um acht.','Prosi, naj termin potrdi.',0],
    ['zurück','nazaj','Ich rufe Sie gleich zurück.','Takoj vas pokličem nazaj.',
      'Z beri kot c. Naglas je na koncu: cu-RÜK.',/\bzurück\b/,'Ich habe jetzt leider keine Zeit.','Povej, da pokličeš nazaj.',0],
    ['heute','danes','Ich komme heute noch vorbei.','Še danes se oglasim.',
      'Eu beri oj: HOJ-te. H je samo izdih, brez hrkanja.',/\bheute\b/,'Wann kommen Sie vorbei?','Povej, da prideš še danes.',0],
    ['Gebäude','stavba','Das Werkzeug ist im Gebäude.','Orodje je v stavbi.',
      'Äu beri oj: ge-BOJ-de.',/\bgebäude\b/,'Wo soll ich auf Sie warten?','Povej, naj počaka v stavbi.',0],
    ['Schaltschrank','elektro omara','Der Schaltschrank ist im Keller.','Elektro omara je v kleti.',
      'Sch je obakrat š: ŠALT-šrank.',/schalt ?schrank/,'Was prüfen Sie im Keller?','Povej, da elektro omaro.',0],
    ['Strom','elektrika','Der Strom ist ausgeschaltet.','Elektrika je izklopljena.',
      'Začni s št. O je dolg: štroom.',/\bstrom\b/,'Warum ist es hier so dunkel?','Povej, da ni elektrike.',0],
    ['Werkzeug','orodje','Mein Werkzeug liegt im Auto.','Moje orodje je v avtu.',
      'W je pravi v, eu beri oj: VERK-cojk.',/\bwerkzeug\b/,'Was holen Sie aus dem Auto?','Povej, da svoje orodje.',0],
    ['pünktlich','točno','Wir liefern pünktlich.','Dostavimo točno.',
      'Ü: zaokroži ustnice kot za u in reci i. Končni ch je mehak.',/\bpünktlich\b/,'Kann ich mich auf den Termin verlassen?','Zagotovi, da boste točni.',0],
    ['natürlich','seveda','Natürlich, kein Problem.','Seveda, ni problema.',
      'Naglas je na ü: na-TÜÜR-lich. Končni ch je mehak.',/\bnatürlich\b/,'Können Sie mir kurz helfen?','Odgovori s »seveda«.',0],
    ['vielleicht','mogoče','Vielleicht klappt es am Donnerstag.','Mogoče bo šlo v četrtek.',
      'V beri kot f, ei kot aj: fi-LAJHT. Ch je mehak.',/\bvielleicht\b/,'Klappt es am Donnerstag?','Povej, da mogoče.',0],
    ['Verspätung','zamuda','Der Lkw hat Verspätung.','Tovornjak ima zamudo.',
      'V beri kot f, sp kot šp: fer-ŠPEE-tung.',/\bverspätung\b/,'Wo bleibt der Lkw?','Povej, da ima zamudo.',0],
    ['Vertrag','pogodba','Den Vertrag schicke ich morgen.','Pogodbo pošljem jutri.',
      'V beri kot f, a je dolg: fer-TRAAK.',/\bvertrag\b/,'Was muss ich noch unterschreiben?','Povej, da pogodbo.',0],
    ['zahlen','plačati','Kann ich mit Karte zahlen?','Lahko plačam s kartico?',
      'Z beri kot c, a je dolg, h ne slišiš: CAA-len.',/zahlen\b/,'Das macht zwölf Euro.','Vprašaj, ali lahko plačaš s kartico.',0],
    ['ungefähr','približno','Das kostet ungefähr hundert Euro.','To stane približno sto evrov.',
      'Ä je dolg e, h ne slišiš: UN-ge-fer.',/\bungefähr\b/,'Was wird das kosten?','Povej približno ceno.',0]
  ];
  const intervals=[1,3,7,30];
  const today=()=>Math.floor(Date.now()/86400000);
  const clean=text=>typeof text==='string'?(text.slice(0,600).normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[]).join(' '):'';
  // Single German words Markus had to correct, with their schedule. Never the learner's sentences.
  const ownLimit=24,wordShape=/^[a-zäöüß][a-zäöüß-]{2,30}$/i;
  const blank=()=>({own:[],done:0,cursor:0,...Object.fromEntries(words.flatMap((_,k)=>[['due'+(k+1),0],['round'+(k+1),0]]))});
  let memory=blank(),temporary=false,call=null;
  function read(){
    if(temporary)return memory;
    let v;
    try{v=localStorage.getItem(key);}catch{temporary=true;return memory;}
    try{v=JSON.parse(v);}catch{v=null;}
    const d=blank(),int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
    if(int(v?.done,1e6))d.done=v.done;
    if(int(v?.cursor,words.length-1))d.cursor=v.cursor;
    if(Array.isArray(v?.own))for(const row of v.own.slice(0,ownLimit)){
      if(Array.isArray(row)&&typeof row[0]==='string'&&wordShape.test(row[0])&&int(row[1],today()+31)&&int(row[2],intervals.length)&&
        !d.own.some(o=>clean(o[0])===clean(row[0])))d.own.push([row[0],row[1],row[2]]);
    }
    words.forEach((_,k)=>{
      const i=k+1;
      if(int(v?.['round'+i],intervals.length))d['round'+i]=v['round'+i];
      if(int(v?.['due'+i],today()+31))d['due'+i]=v['due'+i];
    });
    return memory=d;
  }
  function save(d){
    memory=d;
    if(temporary)return;
    try{localStorage.setItem(key,JSON.stringify(d));}catch{temporary=true;}
  }
  function reset(){
    end();fixedLast=[];memory=blank();
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
  }
  // Prefer a word from Markus's latest lines, then the next one that has not been practised yet.
  function pick(){
    const d=read(),fresh=i=>!d['due'+i]&&!d['round'+i]&&!call?.drilled.has(i);
    const near=words.findIndex((w,k)=>fresh(k+1)&&call?.models.some(m=>w[5].test(m)))+1;
    return near||words.findIndex((_,k)=>fresh(k+1))+1||d.cursor%words.length+1;
  }
  function begin(free=false){
    call={free,phase:'off',turn:'',i:0,word:'',sentence:'',tries:0,heard:0,next:0,since:99,
      models:[],drilled:new Set(),used:new Set(),probe:0,asked:false,tested:false,replies:0,model:'',whole:'',gap:null,fixed:[]};
    call.next=pick();
  }
  let fixedLast=[];
  function end(){if(call)fixedLast=[...new Set(call.fixed)];call=null;}
  function changeTopic(){
    if(!call?.free)return;
    Object.assign(call,{phase:'off',turn:'',model:'',gap:null,whole:'',remind:false,models:[]});
  }
  const active=()=>!!call&&call.phase!=='off';
  function steps(word,sentence){
    return 'First say only »'+word+'« twice, clearly and slowly, with a pause in between. Then wait in silence. After my attempt say only '+
      (sentence?'»'+sentence+'«':'one short sentence with »'+word+'«')+' slowly, then wait in silence. '+
      'After my attempt return to our last open question. If an attempt is unclear, say only »Noch einmal, bitte.«, once per step. '+
      'No praise and no comment on my sound. You only see a transcript.';
  }
  function context(){
    if(!call)return '';
    if(call.free)return 'Only on »Aussprache üben«, pause the conversation. '+steps(window.Freestyle.word(),'');
    const w=words[call.next-1];
    return 'If I say »Aussprache üben«, pause the scene. '+steps(w[0],w[2]);
  }
  // chosen: one word tapped in Markus's own line. spoken: the learner asked aloud, so the plan is already known.
  function start({chosen='',spoken=false}={}){
    if(!call||active())return null;
    if(call.free&&!chosen)chosen=window.Freestyle.word();
    const asked=clean(chosen);
    if(chosen&&!/^\p{L}{2,32}$/u.test(asked))return null;
    const known=call.free?0:asked?words.findIndex(w=>clean(w[0])===asked)+1:spoken?call.next:pick();
    const w=words[known-1],word=w?w[0]:chosen.match(/\p{L}+/u)[0],sentence=w?w[2]:'';
    Object.assign(call,{phase:'word',turn:'model',i:known,word,sentence,tries:0,heard:0,probe:0});
    if(spoken)return {update:'',send:''};
    return {update:'Pronunciation practice now, the scene is paused. '+steps(word,sentence),
      send:'Falke · Übungsstart. Ausspracheübung. Sage nur dieses Wort, zweimal, langsam und deutlich, mit einer Pause dazwischen. Warte dann: '+word};
  }
  function finish(){
    const c=call;
    if(c.i){
      c.drilled.add(c.i);
      if(c.phase==='sentence'||c.heard){
        const d=read();
        d.done++;d.cursor=c.i%words.length;d['due'+c.i]=today();d['round'+c.i]=0;
        save(d);
      }
    }
    Object.assign(c,{phase:'off',turn:'',tries:0,heard:0,since:0});
    c.next=pick();
  }
  function stop(){
    if(!active())return null;
    finish();
    return {update:context(),send:'Falke · Übungsstart. Ende der Ausspracheübung. '+(call.free?'Zurück zum freien Gespräch. Wiederhole deine letzte offene Frage.':'Stelle in deiner Rolle nur noch einmal deine letzte offene Frage aus der Szene.')};
  }
  const again=/\bnoch ?(?:ein)?mal\b|\bwiederhol/;
  // True while the line belongs to the drill and must not reach the scene or the learning record.
  function agent(line){
    const c=call,s=clean(line);
    if(!c||!s)return false;
    if(!active()){
      c.models=[s,...c.models].slice(0,3);
      if(c.probe&&!c.asked&&overlap(clean(words[c.probe-1][6]),s)>=.6)c.asked=true;
      c.model=modelIn(line);
      if(c.model.includes(' '))c.whole=c.model;
      // "Now the whole sentence again" refers to the last sentence he modelled.
      else if(!c.model&&c.whole&&/\b(?:ganzen? satz|im ganzen|alles zusammen)\b/.test(s))c.model=c.whole;
      if(!c.model||c.gap?.ok)c.gap=null;
      return false;
    }
    const word=clean(c.word),full=clean(c.sentence),count=s.split(' ').length;
    const retry=count<7&&again.test(s),said=!!full&&overlap(full,s)>=.6;
    // While the learner is still thinking, only a question can mean that Markus has left the drill.
    const back=count>1&&line.includes('?')||count>3&&c.turn==='next';
    if(c.phase==='word'){
      if(!retry&&(said||!full&&c.turn==='next'&&count>2&&s.includes(word))){
        Object.assign(c,{phase:'sentence',turn:'attempt',tries:0,heard:0,remind:true,sentence:c.sentence||line.trim()});
        return true;
      }
      if(c.turn==='model'||retry||s.includes(word)||!back){c.turn='attempt';return true;}
    }else if(retry||said||!back){c.turn='attempt';return true;}
    finish();
    c.models=[s];
    return false;
  }
  // Markus corrects in his own words: "Hör kurz: …", "Sprich mir nach: …", "Noch einmal, langsam: Ge-tränk. Getränk."
  function modelIn(line){
    const text=line.replace(/\[[^\]]*\]/g,' '),labels=[...text.matchAll(/(?:hör(?: mal)?(?: kurz| zu)?|sag(?: (?:es|das|den satz|bitte|jetzt|mal))*(?: noch ?(?:ein)?mal)?|sprich(?: mir)?(?: bitte)? nach|noch ?(?:ein)?mal,? (?:bitte )?langsam|langsam|es heißt|richtig heißt es|ganzen? satz(?: noch ?(?:ein)?mal)?|sag(?:en|t)(?: wir| man)?(?: meistens| oft| auch| besser| so)*|wiederhole?(?: bitte)?)\s*:\s*/giu)];
    if(!labels.length)return '';
    const last=labels.at(-1),rest=text.slice(last.index+last[0].length).replace(/[„“”"»«]/g,'').split(/(?<=[.!?…])\s+/).map(p=>p.trim()).filter(Boolean);
    const stop=rest.findIndex((p,i)=>i>0&&/^(?:und |gut,? )?(?:sag|sprich|versuch|probier|wiederhol|kannst|noch ?(?:ein)?mal|jetzt|neue situation)\b/i.test(p));
    const parts=stop<0?rest:rest.slice(0,stop);
    // A word split into syllables is followed by the whole word.
    const whole=parts.filter(p=>!/\p{L}-\p{Ll}/u.test(p)),chosen=(whole.length?whole:parts)[parts.length>1&&whole.length<parts.length?whole.length-1:0]||'';
    return clean(chosen).split(' ').length<=14?chosen.replace(/\p{L}-(?=\p{Ll})/gu,x=>x[0]).replace(/[.!?…]+$/,'').trim():'';
  }
  function distance(a,b){
    let row=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){
      const next=[i];
      for(let k=1;k<=b.length;k++)next[k]=Math.min(next[k-1]+1,row[k]+1,row[k-1]+(a[i-1]===b[k-1]?0:1));
      row=next;
    }
    return row[b.length];
  }
  const digits={null:'0',ein:'1',eins:'1',zwei:'2',drei:'3',vier:'4',fünf:'5',sechs:'6',sieben:'7',acht:'8',neun:'9',zehn:'10',elf:'11',zwölf:'12',dreizehn:'13',
    vierzehn:'14',fünfzehn:'15',sechzehn:'16',siebzehn:'17',achtzehn:'18',neunzehn:'19',zwanzig:'20',dreißig:'30',vierzig:'40',fünfzig:'50',sechzig:'60',siebzig:'70',achtzig:'80',neunzig:'90',hundert:'100',tausend:'1000'};
  const plain=w=>digits[w]||w.replace(/ss/g,'ß');
  // Which words of the model came back as something else.
  function gaps(model,said){
    const want=(model.match(/[\p{L}\d]+/gu)||[]),targets=new Set(want.map(clean));
    // "Ter-mins" is the learner copying syllables, "Wago-Klemmen" is a spelling.
    const got=said.split(/\s+/).flatMap(t=>targets.has(clean(t.replace(/-/g,'')))?[clean(t.replace(/-/g,''))]:clean(t).split(' ')).filter(Boolean);
    const free=got.map(plain),result=[];
    for(const word of want){
      const w=plain(clean(word)),at=free.indexOf(w);
      if(at>=0){free[at]='';continue;}
      result.push([word,'']);
    }
    for(const pair of result){
      const w=clean(pair[0]);let best=-1,score=.45;
      free.forEach((g,i)=>{if(!g)return;const like=1-distance(w,got[i])/Math.max(w.length,got[i].length);if(like>=score){score=like;best=i;}});
      if(best>=0){pair[1]=got[best];free[best]='';}
    }
    return result;
  }
  // Personal names are skipped, together with every word that is not spelled in German letters.
  const names=/^(?:markus|graz|berger|franz|michael|gruber|andreas|wagner|herr|frau)$/;
  // A word that came back differently goes on the practice list. The catalogue keeps its own schedule.
  function keep(word){
    const w=clean(word);
    if(!wordShape.test(word)||w.length<4&&!/[üöäß]/.test(w)||names.test(w))return;
    const d=read(),day=today(),known=words.findIndex(x=>x[5].test(w))+1;
    if(known){d['due'+known]=day;d['round'+known]=0;}
    else{
      d.own=d.own.filter(o=>clean(o[0])!==w);
      d.own.unshift([word,day,0]);d.own.length=Math.min(d.own.length,ownLimit);
    }
    if(call){call.fixed.unshift(word);call.since=0;}
    save(d);
  }
  // The learner repeated Markus's correction. Returns the difference to show, or null when there was no model.
  function repeated(line){
    const c=call;
    if(!c?.model||active())return null;
    const said=clean(line);
    if(!said||help.test(said)||leave.test(said))return null;
    const diff=gaps(c.model,line),heard=diff.filter(([,got])=>got);
    // A completely different reply is an answer or a question, not an attempt.
    if(diff.length&&!heard.length&&overlap(clean(c.model),said)<.34&&clean(c.model).split(' ').length>1){c.model='';c.gap=null;return null;}
    const worst=[...heard].sort((a,b)=>b[0].length-a[0].length)[0]||(diff.length===1?diff[0]:null);
    if(worst)keep(worst[0]);
    c.gap={model:c.model,ok:!diff.length,pairs:(heard.length?heard:diff).slice(0,2).map(([want,got])=>({want,got}))};
    return c.gap;
  }
  function overlap(expected,s){
    const need=expected.split(' '),have=new Set(s.split(' '));
    return need.filter(w=>have.has(w)).length/need.length;
  }
  // Sent just before the learner's last attempt, when the tutor is most likely to slip into praise.
  function remind(){
    if(!active()||!call.remind)return '';
    call.remind=false;
    if(call.free)return 'After my attempt, pick up our last idea in the free conversation. No praise or sound assessment.';
    return 'After my next attempt speak in role at once, starting with your open question from the scene. No „Sehr gut“, no „Genau“, no remark about my attempt or about the exercise.';
  }
  const wants=/^(?:(?:markus|bitte|können wir|lass uns|ich möchte|jetzt) )*(?:(?:die )?aussprache(?: bitte)?(?: üben| trainieren)?|(?:vadi|vadiva|vadimo) izgovor(?:javo)?|izgovor|izgovorjava)(?: bitte)?$/;
  const leave=/^(?:bitte )?(?:weiter|genug|das reicht|reicht|es reicht|zurück zur szene|überspringen|fertig|naprej|dovolj|preskoči|nazaj)(?: bitte)?$/;
  const help=/^(?:bitte )?(?:sprich )?(?:noch ?mal|noch einmal|langsamer|wiederhol\w*|wie bitte|ponovi|počasneje)\b/;
  // null: ordinary conversation. Otherwise the drill has handled the line.
  function user(line){
    const c=call,s=clean(line);
    if(!c||!s)return null;
    if(!active())return wants.test(s)?start({spoken:true}):null;
    if(leave.test(s))return stop();
    if(help.test(s)){c.turn='model';return {update:'',send:''};}
    const w=words[c.i-1];
    c.heard=(c.phase==='word'?(w?w[5].test(s):s.includes(clean(c.word))):overlap(clean(c.sentence),s)>=.6)?1:2;
    c.turn='next';
    if(++c.tries<3)return {update:'',send:''};
    // Two unclear attempts are enough. Move on without calling it a mistake.
    c.tries=0;
    if(c.phase==='word'&&c.sentence)return {update:'',send:'Falke · Übungsstart. Ausspracheübung. Sage jetzt langsam nur diesen Satz und warte dann: '+c.sentence};
    return stop();
  }
  // Ordinary turns: notice a practised word used without a fresh model, and plan one later check.
  function notice(line,road=false){
    const c=call,s=clean(line);
    if(!c||!s||active())return '';
    c.replies++;c.since++;
    const d=read(),day=today();
    let changed=false;
    words.forEach((w,k)=>{
      const i=k+1;
      if(!d['due'+i]||d['due'+i]>day||c.used.has(i)||!w[5].test(s))return;
      if((c.drilled.has(i)||c.fixed.some(f=>w[5].test(clean(f))))&&c.since<6||c.models.some(m=>w[5].test(m)))return;
      const r=d['round'+i];
      d['due'+i]=r<intervals.length?day+intervals[r]:0;
      d['round'+i]=Math.min(r+1,intervals.length);
      c.used.add(i);changed=true;
      if(c.probe===i)c.probe=0;
    });
    if(changed)save(d);
    for(const row of d.own){
      const w=clean(row[0]);
      if(row[1]>day||c.used.has(w)||!(' '+s+' ').includes(' '+w+' ')||c.models.some(m=>(' '+m+' ').includes(' '+w+' '))||c.fixed.includes(row[0])&&c.since<6)continue;
      row[1]=row[2]<intervals.length?day+intervals[row[2]]:0;row[2]=Math.min(row[2]+1,intervals.length);
      c.used.add(w);save(d);
    }
    if(c.probe&&c.asked)c.probe=0;
    if(c.free||c.probe||c.tested||c.replies<3)return '';
    const i=words.findIndex((w,k)=>d['due'+(k+1)]&&d['due'+(k+1)]<=day&&!c.used.has(k+1)&&!c.drilled.has(k+1)&&(!road||w[8])&&
      !(c.since<6&&c.fixed.some(f=>w[5].test(clean(f)))))+1;
    if(!i)return '';
    c.probe=i;c.asked=false;c.tested=true;
    return 'At the next natural moment ask exactly: »'+words[i-1][6]+'« Then wait. Never say »'+words[i-1][0]+'« yourself before my answer. Afterwards continue the scene without comment.';
  }
  function view(){
    if(!call)return null;
    if(active()){
      const w=words[call.i-1],first=call.phase==='word';
      return {step:first?1:2,turn:call.turn,heard:call.heard,line:first?call.word:call.sentence,
        meaning:w?(first?w[1]:w[3]):'',hint:w?w[4]:'Poslušaj, počakaj in ponovi v svojem tempu.'};
    }
    if(call.model||call.gap)return {step:0,model:call.model,gap:call.gap};
    return call.probe&&call.asked?{step:0,hint:words[call.probe-1][7]}:null;
  }
  function profile(){
    const d=read(),day=today(),list=[];
    words.forEach((w,k)=>{
      const i=k+1;
      if(d['due'+i])list.push({word:w[0],meaning:w[1],days:Math.max(0,d['due'+i]-day),wins:d['round'+i]});
    });
    for(const [word,due,wins] of d.own)if(due)list.push({word,meaning:'',days:Math.max(0,due-day),wins,own:true});
    return {list:list.sort((a,b)=>a.days-b.days||!!b.own-!!a.own),done:d.done,temporary,fixed:[...new Set(call?.fixed||fixedLast)],
      firm:[...words.filter((_,k)=>!d['due'+(k+1)]&&d['round'+(k+1)]===intervals.length).map(w=>w[0]),...d.own.filter(o=>!o[1]).map(o=>o[0])]};
  }
  // Practice without a call. Due words first, then up to `fresh` new ones. A word with a meaning is asked for before it is shown.
  function round(size=6,fresh=size){
    const d=read(),day=today(),items=[];
    const add=(i,own)=>{if(items.length<size){const w=words[i-1];items.push(own?{own:own[0],word:own[0],sentence:'',meaning:'',line:'',hint:'',forms:null,check:false}:
      {i,word:w[0],sentence:w[2],meaning:w[1],line:w[3],hint:w[4],forms:w[5],check:!!d['due'+i]});}};
    for(const row of d.own)if(row[1]&&row[1]<=day)add(0,row);
    words.forEach((_,k)=>{if(d['due'+(k+1)]&&d['due'+(k+1)]<=day)add(k+1);});
    const room=items.length+fresh;
    words.forEach((_,k)=>{if(items.length<room&&!d['due'+(k+1)]&&!d['round'+(k+1)])add(k+1);});
    return items;
  }
  // first: understood without hearing a model. Otherwise it was practised and comes back tomorrow.
  function grade(item,first){
    const d=read(),day=today(),next=r=>r<intervals.length?day+intervals[r]:0;
    if(item.own){
      const row=d.own.find(o=>o[0]===item.own);
      if(!row)return;
      row[1]=first?next(row[2]):day+1;row[2]=first?Math.min(row[2]+1,intervals.length):0;
    }else{
      const i=item.i;
      d['due'+i]=first?next(d['round'+i]):day+1;d['round'+i]=first?Math.min(d['round'+i]+1,intervals.length):0;d.done++;
    }
    save(d);
  }
  const lines=()=>words.flatMap(w=>[[w[2],w[3]],[w[0],w[1]]]);
  // The learner's turn inside a drill. The caller keeps Markus quiet for longer.
  const waiting=()=>active()&&call.turn==='attempt';
  return {begin,end,reset,active,waiting,context,start,stop,agent,remind,user,repeated,gaps,modelIn,keep,notice,changeTopic,view,profile,round,grade,lines,words,plain,distance};
})();
