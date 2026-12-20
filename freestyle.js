'use strict';
// The deck contains only keys of authored prompts. Never replay a transcript as instructions.
window.Freestyle=(()=>{
  const rows=window.FalkeTopics;
  if(!Array.isArray(rows)||rows.length<2)return null;
  const key='graz.freestyle.v1',topics=new Map(rows.map(([id,domain,title,de,sl,fact])=>[id,{id,domain,title,de,sl,fact}]));
  let enabled=false,deck=[],call=null,temporary=false;
  try{
    const data=JSON.parse(localStorage.getItem(key)||'null');
    enabled=data?.enabled===true;
    if(Array.isArray(data?.deck)&&data.deck.length<=rows.length+1&&data.deck.every(id=>topics.has(id))&&
       new Set(data.deck.slice(-rows.length)).size===Math.min(data.deck.length,rows.length))deck=data.deck;
  }catch{/* A broken or unavailable store must not prevent a call. */}
  function save(){
    try{localStorage.setItem(key,JSON.stringify({enabled,deck}));temporary=false;}catch{temporary=true;}
  }
  // One random invitation from each field per round, with a different neighbour at each boundary.
  const take=a=>a.splice(Math.floor(Math.random()*a.length),1)[0];
  function refill(){
    if(deck.length>=2)return;
    const groups=new Map();
    for(const t of topics.values()){
      if(!groups.has(t.domain))groups.set(t.domain,[]);
      groups.get(t.domain).push(t.id);
    }
    while(groups.size){
      const fields=[...groups.keys()];
      while(fields.length){
        const last=topics.get(deck.at(-1)),choices=fields.filter(f=>f!==last?.domain);
        const field=take(choices.length?choices:[...fields]),group=groups.get(field);
        fields.splice(fields.indexOf(field),1);
        deck.push(take(group));
        if(!group.length)groups.delete(field);
      }
    }
    save();
  }
  function preview(){refill();return topics.get(deck[0]);}
  function select(value){if(!call){enabled=!!value;save();}}
  function skip(){if(!call&&enabled){refill();deck.shift();save();}}
  function reset(){
    call=null;deck=[];enabled=false;
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
  }
  function begin(){
    if(!enabled)return;
    call={topic:preview(),next:topics.get(deck[1]),opened:false};
    return call.topic.de;
  }
  function end(){call=null;}
  function opened(){
    if(call.opened)return;
    call.opened=true;
    deck.shift();refill();save();
  }
  const fold=s=>(s.toLowerCase().normalize('NFC').match(/[\p{L}\d]+/gu)||[]).join(' ');
  const change=s=>/^(?:(?:markus|bitte|jetzt|ein) )*(?:(?:neues|anderes|nächstes) thema|thema wechseln|themenwechsel|wechsel das thema|nova tema|druga tema|zamenjaj temo)(?: bitte| prosim)?$/.test(fold(s));
  const prompt=s=>/^(?:(?:markus|bitte) )*(?:frag mich ab|teste mich|preveri me|geh(?:e)? tiefer|mehr dazu)(?: bitte)?$/.test(fold(s));
  // Only derive a default pronunciation word from the authored question, never a name from the transcript.
  function word(){
    const tokens=call?.topic.de.match(/\p{L}{4,32}/gu)||[];
    const nouns=tokens.filter(s=>/^\p{Lu}/u.test(s)&&!/^(?:Eine|Welch|Woran|Woher|Kannst|Stell|Sind|Willst|Warum|Wieso|Wozu)/u.test(s));
    return (nouns.length?nouns:tokens).sort((a,b)=>b.length-a.length)[0]||'Frage';
  }
  const reserve=t=>'Reserved next question: „'+t.de+'“ Private explanation for AFTER the learner tries: '+t.fact;
  function context(level,rate){
    const {topic,next}=call;
    return ['Falke free conversation. You are Markus, a curious conversation partner in Graz. No role play or lesson scenario. Use du.',
      'Slovenian learner, '+level+' German. '+['Slow clear speech.','Very slow with long pauses.','Natural pace.'][rate],
      'Keep the ideas interesting for an adult. Use easy words, a short sentence or two, at most one question. Wait for me.',
      'Let me guess first. Build on my answer. Teach ONE useful idea with an example and its German name. If stuck, offer two choices. If fluent, invite reasons or a counterexample. Occasionally ask me to explain it in my own words.',
      'Treat guesses and opinions as ideas, not language errors. Correct a false fact kindly, separately from German. Distinguish facts from opinions. Admit uncertainty. Never invent figures, sources or current news.',
      'Follow my questions and any topic I choose, even before your opening. Stay as long as I am interested. When a thread winds down after several exchanges, move naturally to the reserved question verbatim. No quiz or lecture.',
      'On „Neues Thema“ or „Nova tema“ drop any pending correction or drill and ask ONLY the reserved question. On „Geh tiefer“ explain the next cause or tradeoff using simple words. On „Frag mich ab“ check one idea from our actual talk without a hint. Wait, then clarify what I missed.',
      'Start only when cued. Opening: „'+topic.de+'“ Private explanation after my guess: '+topic.fact,reserve(next)].join(' ');
  }
  // A spoken command is itself a user turn. The next prompt was supplied in advance
  // because the service may already be generating its response by the time ASR arrives.
  function advance(){
    opened();
    const topic=call.next;
    call={topic,next:topics.get(deck[1]),opened:false,refresh:true};
    return 'The topic change is to „'+topic.de+'“ Ask only that question once. After my guess: '+topic.fact;
  }
  function switchTopic(spoken){
    if(!call)return false;
    if(!spoken&&!window.MarkusLink.send('Falke · Übungsstart. Neues Thema. Stelle nur diese Frage und warte: '+call.next.de))return false;
    window.MarkusLink.update(advance());
    return true;
  }
  function heard(line){
    if(!call||!line)return;
    if(fold(line).includes(fold(call.next.de))){
      advance();
      window.MarkusLink.update('You just asked the next question. After my guess: '+call.topic.fact);
    }
    // Install the next reserve only AFTER the new opener. An update racing the
    // voice command would otherwise let the tutor skip straight to a third topic.
    if(!call.opened&&call.refresh)window.MarkusLink.update(reserve(call.next)+' '+window.Drill.context());
    opened();
  }
  const lines=()=>rows.map(r=>[r[3],r[4]]);
  return {get enabled(){return enabled;},get temporary(){return temporary;},preview,select,skip,reset,begin,end,context,word,change,prompt,switchTopic,heard,lines};
})();
