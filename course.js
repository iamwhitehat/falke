'use strict';
// Every German line and stage direction sent to the tutor is built from this local catalogue.
window.Course=(()=>{
  const key='graz.course.v2';
  // Name, role shown to the learner, direction for the tutor, 1 for du. The first six return in later scenes.
  // All men for now: the agent has one male voice.
  const people=[null,
    ['Herr Berger','kupec','Herr Berger, purchasing manager in Graz. Formal Sie, courteous, wants firm commitments'],
    ['Franz','sodelavec','Franz, an electrician and colleague from Graz. Uses du, warm, short practical sentences',1],
    ['Michael','dobavitelj','Michael, a wholesaler. Uses Sie, friendly, mentions extra costs late'],
    ['Herr Gruber','zahtevna stranka','Herr Gruber, a demanding client. Formal Sie, impatient, notices every mismatch'],
    ['Andreas','podjetnik','Andreas, a business owner and acquaintance. Uses du, direct and curious',1],
    ['Herr Wagner','vodja podjetja','Herr Wagner, head of an electrical firm in Graz who is hiring. Formal Sie, calm'],
    ['Natakar','v kavarni','a waiter in a Graz café. Polite, uses Sie'],
    ['Prodajalec','v pekarni','a shop assistant in a Graz bakery. Brisk and friendly, uses Sie'],
    ['Mimoidoči','na ulici','a passer-by in Graz. Helpful, uses Sie']
  ];
  const regulars=6;
  // Person, kind, lowest trial pace, task for the learner, opening line, its translation, private facts, later complication.
  // Kind 0: Markus opens. Kind 1: the learner opens and leads. Kind 2: Markus repeats something wrongly.
  // Append only. Stored progress refers to the position in this list.
  const scenes=[
    [1,0,0,'Kupec potrebuje dobavo do {g}.','Grüß Gott, hier ist Berger. Können Sie am {d} liefern?','Dober dan, Berger tukaj. Lahko dostavite v {a}?',
      'You ordered {n} door signs and need to know when they arrive.','you now need {m} signs instead of {n}. Let me confirm the number.'],
    [1,0,0,'Kupec bo prestavil rok.','Hier ist Berger. Geht sich die Lieferung schon am {e} aus?','Berger tukaj. Bi se dostava izšla že v {ea}?',
      'The deadline was {d}. Your fitters now come on {e} at seven.','ask at what time the goods will be on site.'],
    [2,0,0,'Na gradbišču preveri čas prihoda.','Servus, Franz hier. Der Lkw fährt um sieben los. Ist er um acht da?','Živjo, Franz tukaj. Tovornjak odpelje ob sedmih. Bo ob osmih tukaj?',
      'The drive takes ninety minutes. Say so only if I ask.','the truck is stuck in traffic. Ask what we should do first.'],
    [7,0,0,'Naroči malico v Gradcu.','Grüß Gott! Was darf es heute sein?','Dober dan! Kaj bo danes?',
      'Ham rolls are sold out today.','bring the wrong drink and let me correct it.'],
    [5,0,0,'Dogovori se za srečanje.','Ich bin am {d} in Graz. Wann hast du Zeit?','V {a} sem v Gradcu. Kdaj imaš čas?',
      'You are free only from ten to twelve.','you have to move the meeting to another day.'],
    [3,0,0,'Preveri količino materiala.','Grüß Gott, hier ist Michael. Wie viele Platten brauchen Sie?','Dober dan, Michael tukaj. Koliko plošč potrebujete?',
      'One pack holds ten panels. Delivery costs 25 euros.','repeat my quantity wrongly once, thirteen as thirty or the reverse, and see whether I correct you.'],
    [2,0,0,'Povej sodelavcu, kaj potrebuješ.','Servus! Welches Werkzeug fehlt dir noch?','Živjo! Katero orodje ti še manjka?',
      'The drill is in the van, the ladder is on the second floor.','you found only one of the things. Offer a replacement.'],
    [3,0,0,'Vprašaj za ceno.','Der kleine Motor ist noch da. Was möchten Sie wissen?','Mali motor je še na voljo. Kaj vas zanima?',
      'It costs 120 euros net.','mention only now that delivery costs extra.'],
    [2,0,0,'Povej, kje te pobere sodelavec.','Wo soll ich dich morgen abholen?','Kje naj te jutri poberem?',
      'We start work at half past six.','you will be fifteen minutes late. Ask where I will wait.'],
    [4,0,0,'Dogovori se za termin pri stranki.','Guten Morgen! Wann können Sie die Anlage prüfen?','Dobro jutro! Kdaj lahko pregledate napravo?',
      'You are at home only after three in the afternoon.','ask how long the inspection takes.'],
    [2,1,0,'Vprašaj Franza, kje je in kdaj pride.','Servus, hier ist Franz.','Živjo, Franz tukaj.',
      'You are still at the wholesaler and need forty minutes. Say so only if I ask.','ask what you should bring along.'],
    [1,2,0,'Dogovorjeno je {nn} tablic. Preveri, kaj je kupec zapisal.','Ich habe notiert: {m} Schilder bis {d}. Stimmt das so?','Zapisal sem: {mm} tablic do {g}. Je to prav?',
      'We agreed on {n}. You wrote down {m} by mistake. Correct it only when I object. If I simply agree, order {m} and say what that will cost.','ask me to repeat the whole order once more.'],
    [3,1,0,'Vprašaj dobavitelja za ceno kabla in rok dobave.','Grüß Gott, Michael am Apparat.','Dober dan, Michael pri telefonu.',
      'The cable costs 48 euros a roll and arrives on {e}. Give each fact only when I ask for it.','only three rolls are left.'],
    [4,0,0,'Stranki ne dela luč. Dogovori prihod.','Im Büro geht das Licht nicht. Wann können Sie kommen?','V pisarni ne dela luč. Kdaj lahko pridete?',
      'The office closes at five.','I have to ring at the back entrance. Make sure I understood.'],
    [8,0,0,'Kupi zajtrk v pekarni.','Grüß Gott! Was bekommen Sie?','Dober dan! Kaj boste?',
      'A roll costs 90 cents, a coffee 3 euros 20.','give me too little change.'],
    [5,1,0,'Povabi Andreasa na kavo in predlagaj uro.','Servus, Andreas hier.','Živjo, Andreas tukaj.',
      'You like the idea but have no time before four.','ask where exactly we should meet.'],
    [9,1,0,'Vprašaj za pot do Glavnega trga.','Ja, bitte?','Ja, prosim?',
      'The Hauptplatz is ten minutes away on foot or two tram stops.','give one direction a little faster, so that I have to ask again.'],
    [1,0,1,'Reklamacija. Kupec je dobil premalo kosov.','Grüß Gott, Berger hier. Sie haben zwanzig Stück versprochen. Es sind aber nur {n} da.','Dober dan, Berger. Obljubili ste dvajset kosov. Prišlo jih je samo {nn}.',
      'You need the missing pieces by {d} or your fitters stand idle.','ask who pays for the second delivery.'],
    [3,0,1,'Dobavitelj zamuja. Poišči rešitev.','Leider schaffen wir {e} nicht. Am {d} würde es gehen. Passt das für Sie?','Žal nam v {ea} ne bo uspelo. V {a} bi šlo. Vam ustreza?',
      'You can deliver half of it on time, but only if I ask.','offer a different product that is in stock.'],
    [3,0,1,'Preveri količino, ceno in prevoz.','{N} Stück zu je vierundfünfzig Euro netto. Die Fracht kommt noch dazu.','{nn} kosov po 54 evrov neto. Prevoz se zaračuna posebej.',
      'Freight is 35 euros. Name it only if I ask.','the offer is valid only until tomorrow.'],
    [2,0,1,'Na gradbišču ni elektrike. Dogovorita se, kaj sledi.','Du, der Strom ist weg. Was machen wir jetzt?','Ti, elektrike ni. Kaj narediva zdaj?',
      'Only the second floor is affected. Nobody has checked the circuit yet.','the site manager wants to know how long it will take.'],
    [4,0,1,'Zamudil si. Pomiri stranko.','Sie wollten um acht da sein. Jetzt ist es halb neun. Was ist passiert?','Ob osmih ste hoteli biti tukaj. Zdaj je pol devetih. Kaj se je zgodilo?',
      'You have to leave at ten.','ask whether the work will still be finished today.'],
    [5,0,1,'Znanec išče elektrikarja. Predstavi ponudbo.','Ein Bekannter sucht jemanden für Elektroarbeiten. Was kannst du ihm anbieten?','Znanec išče nekoga za elektro dela. Kaj mu lahko ponudiš?',
      'He is renovating an old house in Gösting.','ask for a rough price.'],
    [6,0,1,'Razgovor. Dogovori se za začetek dela.','Wann könnten Sie bei uns anfangen?','Kdaj bi lahko začeli pri nas?',
      'Never ask about my current or past job.','ask whether I can work on some Saturdays.'],
    [1,1,1,'Blago odpošlješ v {a}, prihod še ni znan. Povej to kupcu.','Berger am Apparat, grüß Gott.','Berger pri telefonu, dober dan.',
      'You want to book fitters for {d} at seven. If I promise arrival on {d}, ask whether they can really start then.','ask when you will get a definite answer.'],
    [1,0,2,'Kupec pritiska na ceno.','Ihr Angebot ist mir zu teuer. Was können Sie beim Preis machen?','Vaša ponudba je zame predraga. Kaj lahko naredite pri ceni?',
      'You would accept five percent off or free delivery. Never reveal this. Push back once.','a competitor is ten percent cheaper, but without installation.'],
    [3,0,2,'Pogajaj se za popust pri večji količini.','Ab fünfzig Stück gebe ich Ihnen zehn Prozent. Wie viele nehmen Sie?','Od petdeset kosov naprej vam dam deset odstotkov. Koliko jih vzamete?',
      'You also accept two partial deliveries, but only if I ask.','the discount requires payment within eight days.'],
    [4,0,2,'Račun je višji od ponudbe. Pojasni razliko.','Die Rechnung ist höher als das Angebot. Können Sie mir das erklären?','Račun je višji od ponudbe. Mi lahko to razložite?',
      'You approved extra sockets by phone but have forgotten it.','you want such changes in writing next time.'],
    [6,0,2,'Razgovor. Dogovori plačo.','Welches Gehalt stellen Sie sich vor?','Kakšno plačo si predstavljate?',
      'You can go slightly higher or offer a company van. Never say so first. Never ask about my current job.','ask why I am worth more than the collective agreement.'],
    [2,0,2,'Razloži sodelavcu, zakaj morata počakati.','Warum können wir heute noch nicht einschalten?','Zakaj danes še ne moremo vklopiti?',
      'You are impatient because the client is waiting.','the client wants a written reason.'],
    [1,0,3,'Povzemi dogovor s kupcem.','Fassen Sie bitte zusammen: Wer macht was bis wann, und was kostet es?','Prosim, povzemite: kdo naredi kaj do kdaj in koliko stane?',
      'The order is {m} signs, arrival on {d}, freight 35 euros. Challenge anything vague.','the delivery address changes.'],
    [5,0,3,'Prepričaj podjetnika, zakaj naj kupuje pri tebi.','Warum sollte ein Grazer Betrieb bei dir kaufen und nicht beim Großhändler?','Zakaj bi podjetje iz Gradca kupovalo pri tebi in ne pri veletrgovcu?',
      'You doubt small suppliers because they can fail to deliver.','ask what happens when I am ill.'],
    [1,0,4,'Pogajaj se o pogodbeni kazni za zamudo.','Wir hätten gern eine Pönale für verspätete Lieferungen. Wie stehen Sie dazu?','Radi bi pogodbeno kazen za zamude pri dobavi. Kako gledate na to?',
      'You would accept a cap of five percent. Never offer it yourself.','your managing director wants an answer today.'],
    [6,0,0,'Potrdi termin za razgovor.','Grüß Gott, hier ist Wagner. Können Sie am {d} zum Gespräch kommen?','Dober dan, Wagner tukaj. Lahko pridete v {a} na razgovor?',
      'The interview is at nine in Graz-Liebenau. Never ask about my current or past job.','ask how I will get there.']
  ];
  // Headwords from lexicon.js the learner is likely to need, scene by scene. They are warmed up for free before the call.
  const needs=`der Liefertermin, liefern, pünktlich, die Menge, bestätigen
    möglich, der Vormittag, die Baustelle, dringend, prüfen
    der Lkw, der Stau, die Verspätung, ankommen, ungefähr
    die Semmel, der Schinken, der Käse, die Flasche, bestellen
    treffen, der Vormittag, passen, verschieben, das Gasthaus
    das Stück, die Platte, genug, inklusive, die Lieferung
    das Werkzeug, die Bohrmaschine, die Leiter, der Schraubenzieher, brauchen
    kosten, der Preis, netto, lagernd, der Versand
    abholen, der Bahnhof, der Parkplatz, die Tankstelle, warten
    der Termin, prüfen, der Nachmittag, die Stunde, ungefähr
    wo, wann, der Großhändler, bringen, zurück
    falsch, die Bestellung, dreizehn, dreißig, stimmen
    das Kabel, der Preis, die Lieferzeit, verfügbar, bestellen
    das Licht, die Sicherung, der Eingang, die Klingel, in der Früh
    das Frühstück, die Semmel, der Kaffee, das Sackerl, zahlen
    einladen, der Kaffee, der Nachmittag, passen, treffen
    links, rechts, geradeaus, die Haltestelle, weit
    fehlen, leidtun, die Reklamation, nachbestellen, die Lieferung
    die Verspätung, dringend, die Alternative, die Lösung, lagernd
    die Fracht, inklusive, der Betrag, das Angebot, gültig
    der Strom, die Sicherung, der Stromkreis, prüfen, der Kurzschluss
    leidtun, der Stau, die Verspätung, fertig, versprechen
    das Angebot, renovieren, ungefähr, anbieten, die Leitung
    anfangen, kündigen, der Vertrag, möglich, der Monat
    der Versand, bestätigen, sobald, schicken, eintreffen
    der Rabatt, die Qualität, senken, vergleichen, inklusive
    die Menge, der Rabatt, verhandeln, die Lieferung, die Bedingung
    die Rechnung, das Angebot, der Unterschied, außerdem, erklären
    das Gehalt, die Erfahrung, verdienen, zuverlässig, selbstständig
    weil, die Spannung, gefährlich, prüfen, einschalten
    zusammenfassen, der Liefertermin, der Betrag, die Fracht, bestätigen
    der Vorteil, der Lieferant, zuverlässig, die Qualität, der Großhändler
    die Verspätung, die Bedingung, einverstanden, der Vertrag, ablehnen
    das Vorstellungsgespräch, bestätigen, der Bus, passen, pünktlich`.split('\n').map(r=>r.trim().split(', '));
  const days=['','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
  const inDay=['','ponedeljek','torek','sredo','četrtek','petek'],byDay=['','ponedeljka','torka','srede','četrtka','petka'];
  // Returning scenes keep their task and change the facts. Each pair is a deadline and the earlier day asked for next.
  const deadlines=[[5,4],[3,2],[4,3],[2,1]];
  const pairs=[['dreizehn',13,'dreißig',30],['vierzehn',14,'vierzig',40],['sechzehn',16,'sechzig',60],['fünfzehn',15,'fünfzig',50],['achtzehn',18,'achtzig',80]];
  function fill(text,round){
    const [late,early]=deadlines[round%deadlines.length],[n,nn,m,mm]=pairs[round%pairs.length];
    const values={d:days[late],a:inDay[late],g:byDay[late],e:days[early],ea:inDay[early],n,nn,m,mm,N:n[0].toUpperCase()+n.slice(1)};
    return text.replace(/\{(\w+)\}/g,(_,k)=>values[k]);
  }
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const backgrounds=['','electrical installation','IT','electrical installation and IT','manufacturing','sales'];
  const goals=['everyday and business communication in Graz','work on site','selling to Austrian clients','everyday life in Graz'];
  const rates=['Speak slowly and clearly.','Very slow speech with long pauses.','Natural Austrian speed, short turns.'];
  const tracks=[scenes.map((_,i)=>i),
    [2,6,9,5,0,1,10,13,11,33,20,21,23,18,29,28,27],
    [0,1,5,7,9,2,11,12,13,24,17,19,18,22,25,26,27,30,31,32],
    [3,4,8,7,14,15,16,10,33,23,22,20,28,29]];
  const clearStory=()=>({topic:0,open:0,day:0,qty:0,clarified:0,again:0,at:0});
  const blank=()=>({cursor:0,background:0,goal:0,rate:0,partner:0,seen:[],...clearStory()});
  // Open point, line with Sie, line with du, translation.
  const resume=[null,
    ['Še odprto · potrdi termin.','Wegen unseres Termins: Welcher Tag passt Ihnen?','Wegen unserem Treffen: Welcher Tag passt dir?','Glede najinega termina: kateri dan ustreza?'],
    ['Še odprto · preveri količino.','Wie viele Stück sollen es sein?','Wie viele Stück sollen es sein?','Koliko kosov naj bo?'],
    ['Še odprto · razjasni rok.','Wann können Sie die Ware liefern?','Wann kommt die Ware?','Kdaj pride blago?'],
    ['Še odprto · preveri čas prihoda.','Wann kommt der Lkw bei uns an?','Wann kommt der Lkw bei uns an?','Kdaj pride tovornjak k nam?'],
    ['Še odprto · odgovori na vprašanje.','Wie geht es mit unserer Bestellung weiter?','Wie geht es mit unserer Bestellung weiter?','Kako naprej z najinim naročilom?']];
  let memory=blank(),temporary=false,call,road=false;
  function read(){
    if(temporary)return memory;
    let v;
    try{v=localStorage.getItem(key);}catch{temporary=true;return memory;}
    try{v=JSON.parse(v);}catch{v=null;}
    const d=blank();
    if(valid(v?.cursor,scenes.length-1))d.cursor=v.cursor;
    if(valid(v?.partner,regulars))d.partner=v.partner;
    if(Array.isArray(v?.seen))d.seen=v.seen.slice(0,scenes.length).map(n=>valid(n,1e4)?n:0);
    if(valid(v?.at,Date.now())&&Date.now()-v.at<14*86400000){
      for(const [k,max] of Object.entries({topic:scenes.length,open:resume.length-1,day:7,qty:999,clarified:1,again:1,at:Date.now()})){
        if(valid(v[k],max))d[k]=v[k];
      }
    }
    for(const [k,list] of Object.entries({background:backgrounds,goal:goals,rate:rates})){
      if(valid(v?.[k],list.length-1))d[k]=v[k];
    }
    return memory=d;
  }
  function save(d){
    memory=d;
    if(temporary)return;
    try{localStorage.setItem(key,JSON.stringify(d));}catch{temporary=true;}
  }
  function reset(){
    end();memory=blank();
    try{localStorage.removeItem(key);temporary=false;}catch{temporary=true;}
  }
  // Come back to an unanswered question once. An unrecognised answer must not start every later call the same way.
  const unfinished=d=>!!(d.open&&d.topic&&!d.again);
  const pace=()=>window.Mentor?.pace?.()??0;
  const round=(d,i)=>d.seen[i]||0;
  const track=d=>d.partner?tracks[0].filter(i=>scenes[i][0]===d.partner):tracks[d.goal];
  // Keep to scenes around the current trial pace. Without a screen the learner cannot read a task to open with.
  function pool(d){
    const top=pace(),fit=low=>track(d).filter(i=>scenes[i][2]>=low&&scenes[i][2]<=top&&!(road&&scenes[i][1]===1));
    let low=Math.max(0,top-1),list=fit(low);
    while(list.length<3&&low>0)list=fit(--low);
    // A chosen person may only have harder scenes. Take the easiest of them.
    for(let high=top+1;!list.length&&high<=4;high++)list=track(d).filter(i=>scenes[i][2]<=high&&!(road&&scenes[i][1]===1));
    return list.length?list:track(d);
  }
  function select(d,after=-1){
    const list=track(d),fit=new Set(pool(d));
    const from=after<0?Math.max(0,list.indexOf(d.cursor)):list.indexOf(after)+1;
    for(let k=0;k<list.length;k++){
      const i=list[(from+k)%list.length];
      if(fit.has(i)&&(i!==after||fit.size===1))return i;
    }
    return list[0];
  }
  // A scene that has started keeps its facts, also when a later call picks it up again.
  const facts=(d,i,k)=>fill(scenes[i][k],Math.max(0,round(d,i)-(call?.index===i&&(call.resumed||call.committed)?1:0)));
  const opening=(d,i)=>[3,4,5].map(k=>facts(d,i,k));
  function drive(value){road=!!value;}
  function preferences(){
    const d=read(),{background,goal,rate,partner}=d;
    return {background,goal,rate,partner,temporary,story:story(d)};
  }
  function setPreference(name,value){
    const sizes={background:backgrounds.length-1,goal:goals.length-1,rate:rates.length-1,partner:regulars};
    if(!Object.hasOwn(sizes,name)||!valid(value,sizes[name]))return;
    const d=read();
    if((name==='goal'||name==='partner')&&d[name]!==value){
      d[name]=value;Object.assign(d,clearStory());d.cursor=track(d)[0];
    }
    d[name]=value;save(d);
  }
  function begin(freeOpening=''){
    end();
    // Both modes need the greeting timer, but only guided calls enter the story.
    if(freeOpening){
      call={free:true,task:['Prosti pogovor',freeOpening,''],started:false,mode:'connecting',pending:false};
      return;
    }
    const d=read(),open=unfinished(d),review=!open&&window.Mentor?.reviewTask?.()||null,next=open?d.topic-1:select(d);
    call={index:review?-1:next,queued:review?next:-1,task:review||plan(d),next:review?opening(d,next):null,review:!!review,
      resumed:open,started:false,committed:false,mode:'connecting',pending:false,replies:0,twisted:open};
  }
  function end(){clearTimeout(call?.timer);call=null;}
  function plan(d){
    if(unfinished(d)){
      const row=resume[d.open],du=people[scenes[d.topic-1][0]][3];
      let line=row[du?2:1],sl=row[3];
      if(d.day&&d.open===3){
        line='Wegen der Lieferung am '+days[d.day]+': Geht sich das aus?';
        sl=inDay[d.day]?'Glede dostave v '+inDay[d.day]+': se izide?':'';
      }
      if(d.qty&&d.open===2){
        line='Es ging um '+d.qty+' Stück. Wie viele '+(du?'brauchst du':'brauchen Sie')+' jetzt?';
        sl='Šlo je za '+d.qty+' kosov. Koliko jih je treba zdaj?';
      }
      return [row[0],line,sl];
    }
    return window.Mentor?.reviewTask?.()||opening(d,select(d));
  }
  function task(){return call?.task??plan(read());}
  // What the screen shows before and during a scene.
  function scene(){
    if(call?.free)return {who:'Markus',role:'',kind:0,task:'Prosti pogovor',needs:[]};
    const d=read(),open=!call&&unfinished(d),i=call?call.index:open?d.topic-1:select(d);
    const later=i<0?call.queued:i,words=needs[later]||[];
    if(call?call.review&&i<0:!open&&window.Mentor?.reviewTask?.())return {who:'Kratka ponovitev',role:'',task:task()[0].replace(/^Ponovitev · /,'')+'.',kind:0,needs:words};
    const [who,kind]=scenes[i],[name,role]=people[who];
    return {who:name,role,kind,task:task()[0],needs:words};
  }
  function story(d){
    if(!d.topic)return '';
    const i=d.topic-1;
    return [people[scenes[i][0]][0],fill(scenes[i][3],Math.max(0,round(d,i)-1)),d.day&&days[d.day],d.qty&&d.qty+' kosov',
      d.clarified&&'razjasnitev roka',d.open&&resume[d.open][0]].filter(Boolean).join(' · ');
  }
  function openPoint(){const d=read();return unfinished(d)?resume[d.open][0].split(' · ')[1].replace(/\.$/,''):'';}
  function forgetStory(){if(!call){const d=read();Object.assign(d,clearStory());save(d);}}
  // Leave the suggested scene for later and offer the next one.
  function skip(){
    if(call)return;
    const d=read(),current=unfinished(d)?d.topic-1:select(d);
    Object.assign(d,clearStory());d.cursor=select(d,current);save(d);
  }
  function recall(d){
    if(!d.topic)return 'No previous scene on record.';
    const facts=[days[d.day],d.qty&&d.qty+' units'].filter(Boolean).join(', ');
    return ['Previous fictional exercise only.',facts?'Mentioned, not confirmed: '+facts+'.':'',
      unfinished(d)?'Resume the unfinished exchange.':d.topic===1&&select(d)===1?'Same buyer Berger, change the deadline.':'Use a new setting.',
      d.clarified?'They asked about dispatch vs arrival. Recheck that distinction later without a hint.':'',
      'Never treat role facts as facts about the learner.'].join(' ');
  }
  function direct(d,i){
    const s=scenes[i],met=scenes.reduce((n,x,k)=>n+(x[0]===s[0]?round(d,k):0),0);
    return ['You play '+people[s[0]][2]+'.',
      s[0]<=regulars?(met?'We already know each other from earlier exercises. After the opening line skip all introductions.':'This is our first exercise together.'):'',
      ['','I open and lead this conversation. Give only your short greeting, then wait for my reason. Never guess it for me.',
        'You repeat something wrongly on purpose. Do not point it out.'][s[1]],
      'Private facts, keep them stable: '+facts(d,i,6)].filter(Boolean).join(' ');
  }
  function context(){
    if(call?.free)return '';
    const d=read(),i=call?(call.index<0?call.queued:call.index):unfinished(d)?d.topic-1:select(d);
    return ['Falke practice for a Slovenian speaker. Goal: '+goals[d.goal]+'.',
      d.background?'Learner-confirmed experience: '+backgrounds[d.background]+'.':'Do not infer personal data from a role.',
      rates[d.rate],recall(d),'Use this scene unless the learner chooses another.',
      call?.review?'First ask only this review question: “'+task()[1]+'” After my answer go straight into the scene with: “'+call.next[1]+'”':'Opening: “'+task()[1]+'”',
      direct(d,i),'Wait for their reply. Never restart onboarding. Never invent memories or ask their job.'].join(' ');
  }
  function control(text){return /^Falke · Übungsstart\b/u.test(text);}
  const job=/was (?:machst du|machen sie) beruflich|was (?:bist du|sind sie) von beruf|welchen beruf (?:hast du|haben sie)|was ist (?:dein|ihr) beruf/i;
  const greeting=s=>job.test(s)||(!s.includes('?')&&/^(?:\[[^\]]+\]\s*)*(?:servus|hallo|grüß gott|guten (?:tag|morgen|abend))\b/i.test(s)&&
    (s.length<22||/\b(?:ki[ -]|markus|sprachtrainer)/i.test(s))&&s.length<150);
  function cue(c,delay){
    clearTimeout(c.timer);
    if(!c.pending||c.started||c.mode!=='listening')return;
    c.timer=setTimeout(()=>{
      if(call!==c||c.started||c.mode!=='listening')return;
      c.started=true;
      window.MarkusLink?.send('Falke · Übungsstart. '+(c.free?'Freies Gespräch. Stelle nur diese Frage und warte: ':'Beginne direkt in der Rolle, ohne dich als Markus vorzustellen. Sage nur diesen Satz und warte dann: ')+task()[1]);
    },delay);
  }
  function mode(name){
    if(!call)return;
    const wasSpeaking=call.mode==='speaking';
    call.mode=name;
    cue(call,wasSpeaking?250:1800);
  }
  const started=()=>!!call?.started;
  const numbers={zehn:10,elf:11,zwölf:12,dreizehn:13,vierzehn:14,fünfzehn:15,sechzehn:16,siebzehn:17,achtzehn:18,neunzehn:19,
    zwanzig:20,dreißig:30,dreissig:30,vierzig:40,fünfzig:50,sechzig:60,siebzig:70,achtzig:80,neunzig:90,hundert:100};
  const amount='(\\d{1,3}|'+Object.keys(numbers).join('|')+')';
  const qtyQuestion=/wie (?:viel|viele)|welche (?:menge|stückzahl)|wie groß.*bestellung/i;
  const delivery=/liefer|versand|ankunft|ware|bestell|spedition|ankomm|ankommen/i;
  const units=new RegExp('\\b'+amount+'\\s*(?:stück|platten|schilder|kabel|rollen|teile|motoren)\\b','i');
  const bare=new RegExp('^'+amount+'[!. ]*$');
  function record(d,text,user){
    const t=text.toLowerCase().trim();
    if(!user){
      if(job.test(t)||/wollen wir|möchtest du.*(?:üben|pause)|sag (?:bitte )?noch|wiederhole/i.test(t))return;
      if(t.includes('?')){
        d.open=qtyQuestion.test(t)&&!/preis|kost|euro/.test(t)?2:
          /lkw|abfahrt/.test(t)?4:delivery.test(t)?3:
          /welcher tag|wann|welchem tag/.test(t)?1:0;
      }
    }else{
      if(/^(?:bitte )?(?:langsamer|noch einmal|weiter|pause|auswertung|stopp|aussprache üben|ich verstehe (?:das )?nicht|razloži po slovensko)\b/.test(t))return;
      if(/(?:versand|verschick|abschick|abfahrt)/.test(t)&&/ankunft|ankomm|liefer|ankommt/.test(t)&&
        /[?]|meinen|oder|heißt/.test(t))d.clarified=1;
    }
    const day=days.findIndex(x=>x&&new RegExp('\\b'+x+'\\b','i').test(t));
    if(day>0)d.day=day;
    const v=(t.match(units)||((d.open===2)&&t.match(bare)))?.[1];
    if(v)d.qty=Number(v)||numbers[v.toLowerCase()];
    if(user&&((d.open===2&&v)||(d.open===1&&(day>0||/\buhr|morgen/.test(t)))||
       (d.open===3&&(day>0||d.clarified||/ja\b|nein\b|prüfe|klappt|geht sich|geht nicht/.test(t)))||
       (d.open===4&&/uhr|fahrt|lange|ankunft|weiß|ankommen/.test(t))||d.open===5))d.open=0;
    d.at=Date.now();
  }
  const bag=s=>(s.toLowerCase().match(/[\p{L}\d]+/gu)||[]);
  function near(line,expected){
    const have=new Set(bag(line)),need=bag(expected);
    return need.filter(w=>have.has(w)).length/need.length>=.6;
  }
  function commit(d,i){
    call.committed=true;
    if(d.topic===i+1&&unfinished(d))d.again=1;
    else Object.assign(d,clearStory());
    d.topic=i+1;d.seen=Array.from({length:scenes.length},(_,k)=>d.seen[k]||0);
    if(!call.resumed){d.cursor=select(d,i);d.seen[i]++;}
  }
  // Returns one stage direction for the tutor, or an empty string.
  function heard(text,user=false,correction=false){
    if(!call||control(text))return '';
    if(!user&&!call.started&&greeting(text)){
      call.pending=true;cue(call,1800);return '';
    }
    call.started=true;clearTimeout(call.timer);
    if(call.free)return '';
    if(job.test(text)&&!user)return '';
    const d=read();
    if(!user&&call.queued>=0&&near(text,call.next[1])){
      Object.assign(call,{index:call.queued,queued:-1,task:call.next,resumed:false,committed:false,replies:0,twisted:false});
    }
    if(call.index<0)return '';
    if(!call.committed)commit(d,call.index);
    if(correction&&call.beforeAgent)Object.assign(d,call.beforeAgent);
    if(!user)call.beforeAgent={open:d.open,day:d.day,qty:d.qty,clarified:d.clarified};
    else call.beforeAgent=null;
    record(d,text,user);save(d);
    return user?develop(d):'';
  }
  function develop(d){
    const c=call,s=scenes[c.index];
    c.replies++;
    if(!c.twisted&&c.replies>=(s[1]?3:2)){
      c.twisted=true;
      return 'After my next reply stay in role and bring in one complication: '+facts(d,c.index,7);
    }
    // A longer lesson runs on into the next scene without asking whether to continue.
    if(c.queued<0&&(c.replies>=8&&!d.open||c.replies>=14)){
      c.queued=select(d,c.index);c.next=opening(d,c.queued);
      return 'Once this exchange has reached its natural end, go straight on without announcing it. '+direct(d,c.queued)+' Open with: “'+c.next[1]+'”';
    }
    return '';
  }
  // German lines the app itself chooses, with their translations.
  function lines(){
    const all=[];
    for(let r=0;r<deadlines.length*pairs.length;r++)for(const s of scenes)if(r===0||/\{/.test(s[4]))all.push([fill(s[4],r),fill(s[5],r)]);
    for(const row of resume.slice(1))all.push([row[1],row[3]],[row[2],row[3]]);
    return all;
  }
  return {begin,end,reset,task,scene,context,mode,started,heard,control,job,preferences,setPreference,unfinished:openPoint,forgetStory,skip,drive,lines,scenes,needs,people,regulars};
})();
