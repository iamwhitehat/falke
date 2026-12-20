'use strict';
// Compares what was said with a model sentence and names the kind of mistake: article, ending, preposition, word order, verb or word.
// Works on the transcript only. Correct variants such as another word in front or "ein" for "der" are accepted.
window.Grammar=(()=>{
  const set=s=>new Set(s.trim().split(/\s+/));
  // Case (nominative, accusative, dative, genitive) with gender or plural, for every form of an article.
  const der={der:'nm df gf gp',die:'nf af np ap',das:'nn an',den:'am dp',dem:'dm dn',des:'gm gn'};
  const ending={'':'nm nn an',e:'nf af np ap',en:'am dp',em:'dm dn',er:'df gf gp',es:'gm gn'},strong={e:'nf af np ap',en:'am dp',em:'dm dn',er:'nm df gf gp',es:'nn an gm gn'};
  const articles=new Map();
  for(const [w,f] of Object.entries(der))articles.set(w,{kind:'der',f:f.split(' ')});
  for(const base of ['ein','kein','mein','dein','sein','ihr','unser'])for(const [e,f] of Object.entries(ending))
    articles.set(base+e,{kind:base==='ein'||base==='kein'?base:'mein',f:f.split(' ').filter(x=>base!=='ein'||x[1]!=='p')});
  for(const base of ['dies','jed','welch'])for(const [e,f] of Object.entries(strong))articles.set(base+e,{kind:base,f:f.split(' ')});
  const joined={am:['an','dem'],im:['in','dem'],ins:['in','das'],ans:['an','das'],beim:['bei','dem'],zum:['zu','dem'],zur:['zu','der'],vom:['von','dem'],fürs:['für','das'],aufs:['auf','das']};
  const cases={mit:'d',bei:'d',von:'d',zu:'d',aus:'d',nach:'d',seit:'d',ab:'d',für:'a',ohne:'a',durch:'a',gegen:'a',um:'a',bis:'a',in:'ad',an:'ad',auf:'ad',vor:'ad',hinter:'ad',über:'ad',unter:'ad',neben:'ad',zwischen:'ad',
    wegen:'g',trotz:'g',während:'g',statt:'g',per:'a'};
  const links=set('weil dass wenn ob damit obwohl als bevor nachdem sobald solange falls während bis'),asks=set('wer was wo wohin woher wann warum wie welcher welche welches welchen welchem wen wem womit worüber');
  const pronouns=set('ich du er sie es wir ihr mir mich dir dich ihm ihn uns ihnen sich euch man jemand niemand'),prefixes=set('an auf ab aus ein zu mit vor her um weiter zurück zusammen los heraus hinein vorbei nach weg hin teil');
  // May be left out without making the sentence wrong.
  const soft=set('da so mal kurz eben denn doch bitte gerade schon noch uhr');
  const modals=set('können müssen dürfen sollen wollen mögen');
  const steady=set('nicht gut bereit bitte gerade genau gestern morgen gesund gern größeren hinten vorne kältesten oben unten offen recht selten sieben zehn trocken übermorgen weiß zufrieden einverstanden neben eben zusammen eigenen anderen');
  const fillers=set('äh ähm hm hmm also ja nein genau okay ok na und so ahm');
  // Verb forms that can be the finite verb. Infinitives double as the form for wir, sie and Sie.
  const finite=set(`abbiegen arbeite arbeiten arbeitest arbeitet aussehen bauen baut baue bedeutet bedeuten beginne beginnen beginnt befestigen befestige bekomme bekommen bekommst bekommt besprechen bespreche bestätige bestätigen beträgt bezahle bezahlen biegen biegt bin bist ist sind seid sei seien
    war waren warst blinkt bleibe bleiben bleibst bleibt brauche brauchen brauchst braucht brauchte bring bringe bringen bringst bringt brummt darf dürfen darfst dauert dauern dauerte denke denken denkst denkt dusche duschen endet enden entscheide entscheiden entscheidet entspricht erinnere erinnern
    erkennt erkläre erklären erklärt erledige erledigen erledigt ersetzen ersetze erzähl erzählen esse essen isst fahre fahren fährst fährt fällt fallen fange fangen fängst fängt fasse fassen fasst feiern feiere fehlt fehlen finde finden findest findet frag frage fragen fragst fragt freut freue freuen
    funktioniert funktionieren fülle füllen füllt gab gaben gebe geben gibst gibt gib gefällt gefallen gehe gehen gehst geht ging gehört gehören gilt gelten glaube glauben glaubst glaubt habe haben hab hast hat hatte hatten hattest halte halten halt hält hängt hängen hätte hätten heben hebe hebt heirate heiraten heiratet heiße heißen heißt helfe helfen hilf hilfst hilft
    hoffe hoffen hofft hole holen holt hört höre hören interessiere interessieren interessiert installieren installiere investieren investiert kann können kannst konnte konnten kaufe kaufen kauft kenne kennen kennst kennt klappt klebt kleben koche kochen kocht komme kommen kommst kommt kam kamen kontrollieren kontrolliere kostet kosten kriegst kriege kriegen kriegt könnte könnten
    lade laden lädt leite leiten leitet leg lege legen legt lebt leben lebe lerne lernen lernst lernt lese lesen liest lieben liebt liebe liefern liefere liefert liegt liegen liege lass lasse lassen lässt läuft laufen laufe läutet löst lösen löse mach mache machen machst macht markier markiere markieren meinen meint meine melde melden meldet messen misst messe
    montieren montiere muss müssen musst musste mussten möchte möchten möchtest nehme nehmen nimm nimmst nimmt öffne öffnen öffnet passt passen passiert passieren pass plane planen plant probier probiere probieren produziert produzieren prüfe prüfen prüft putzt putzen putze reagiert reagieren regnet regnete reicht reichen reise reisen reist renovieren renoviere rufe rufen ruft rufst sage sagen sagst sagt sag
    schaffe schaffen schafft schalte schalten schaltet schau schaue schauen schaut scheint schicke schicken schickst schickt schlafe schlafen schläft schlag schlage schlagen schlägt schmeckt schmecken schneide schneiden schneidet schrauben schraubt schraube schreibe schreiben schreibst schreibt schweißen sehe sehen siehst sieht setzen setze soll sollen sollst sollte sollten solltest
    sparen spart spare spiele spielen spielt spreche sprechen sprichst spricht startet starten stehe stehen stehst steht stand steige steigen steigt steig stell stelle stellen stellt stimmt stimmen streiche streichen suche suchen suchst sucht tauschen tausche telefoniere telefonieren testen teste trage tragen trägst trägt treffe treffen triffst trifft trinke trinken trinkst trinkt tut tun tue übe üben übst übt
    übernimmt übernehme überweise überweisen verbinde verbinden verdient verdiene verdienen verdrahtet vergiss vergesse vergessen vergleiche vergleichen verkauft verkaufe verkaufen verlegen verlege verpacken verstehe verstehen verstehst versteht versuche versuchen versucht versprechen verspreche warnt warte warten wartest wartet wasche waschen wäscht weiß wissen weißt wusste werde werden wirst wird wurde wurden würde würden
    will wollen willst wollte wollten wohne wohnen wohnst wohnt wächst wachsen wünsche wünschen wünscht zahle zahlen zahlst zahlt zeige zeigen zeigt zieh ziehe ziehen zieht drücken drücke ärgern ärgere montiert befestigt rechne rechnet störe stört merke merkt vermisse pass holt bereite bereitet übersetze schließe schließt wechsle wechseln sitze sitzen sitzt unterschreiben unterschreibe unterschreibt entschuldigen entschuldige kläre klären klärt vorbereite steigst beeil ruf notiere notieren häng hänge wüsste wüssten bleibst stimmte konntest durfte durften sollen käme telefoniert repariert vermietet sperrt fängst trink iss lies sprich tu arbeitete arbeiteten`);
  // Irregular forms by their infinitive. The rest is compared by the stem.
  const irregular={};
  for(const row of `sein bin bist ist sind seid sei seien war waren warst gewesen|haben habe hab hast hat hatte hatten gehabt hätte hätten|werden werde wirst wird wurde wurden geworden worden|können kann kannst konnte konnten|müssen muss musst musste mussten|dürfen darf darfst durfte|sollen soll sollst sollte solltest|wollen will willst wollte wollten|mögen mag möchte möchten möchtest
    wissen weiß weißt wusste gewusst|geben gebe gibst gibt gib gab gaben gegeben|nehmen nehme nimmst nimmt nimm nahm genommen|fahren fahre fährst fährt fuhr gefahren|kommen komme kommst kommt kam kamen gekommen|gehen gehe gehst geht ging gegangen|sehen sehe siehst sieht sah gesehen|sprechen spreche sprichst spricht sprach gesprochen|helfen helfe hilfst hilft hilf half geholfen
    essen esse isst aß gegessen|lesen lese liest las gelesen|treffen treffe triffst trifft traf getroffen|laufen laufe läufst läuft lief gelaufen|halten halte hältst hält hielt gehalten|lassen lasse lässt ließ gelassen|tragen trage trägst trägt trug getragen|schlafen schlafe schläfst schläft schlief geschlafen|fallen falle fällst fällt fiel gefallen|fangen fange fängst fängt fing gefangen
    finden finde findest findet fand gefunden|bringen bringe bringst bringt brachte gebracht|denken denke denkst denkt dachte gedacht|stehen stehe stehst steht stand gestanden|tun tue tust tut tat getan|bleiben bleibe bleibst bleibt blieb geblieben|schreiben schreibe schreibst schreibt schrieb geschrieben|trinken trinke trinkst trinkt trank getrunken|verlieren verliert verlor verloren`.split('|')){
    const [base,...forms]=row.trim().split(/\s+/);irregular[base]=base;for(const f of forms)irregular[f]=base;}
  const ordinals={erste:'1',ersten:'1',erster:'1',erstes:'1',zweite:'2',zweiten:'2',zweiter:'2',zweites:'2',dritte:'3',dritten:'3',zehnte:'10',zehnten:'10'};
  const plain=w=>ordinals[w]||window.Drill.plain(w);
  const flat=w=>w.replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss');
  // Two forms of one word: an irregular verb, or the same beginning with endings of inflection.
  const endings=set('e en n er es em s ns ens st t te ten et est ete ern'),bareForm=w=>flat(w).replace(/^(ab|an|auf|aus|ein|mit|vor|zu|um|weg|nach|her|hin|los|zuruck|zusammen|teil)ge(?=.{3,}(?:t|en)$)/,'$1').replace(/^ge(?=.{3,}(?:t|en)$)/,'');
  function kin(x,y){
    if(irregular[x]||irregular[y])return irregular[x]===irregular[y];
    for(const [a,b] of [[flat(x),flat(y)],[bareForm(x),bareForm(y)]]){
      let p=0;while(p<a.length&&a[p]===b[p])p++;
      // Step back where the shared beginning already contains part of an ending.
      for(let k=p;k>=Math.max(3,p-2);k--)if([a.slice(k),b.slice(k)].every(r=>!r||endings.has(r)))return true;
    }
    return false;
  }
  const alike=(a,b)=>{const n=Math.max(a.length,b.length);return Math.min(a.length,b.length)>5&&a.slice(0,3)===b.slice(0,3)&&window.Drill.distance(a,b)<=(n>9?2:1);};
  const units={cm:'Zentimeter',mm:'Millimeter',km:'Kilometer',kg:'Kilogramm',kW:'Kilowatt',m:'Meter'};
  // Words with their original spelling. Hyphens disappear, joined forms stay whole and are opened where they are compared.
  function words(text){
    return (text.normalize('NFC').replace(/\*/g,'').replace(/[’']s\b/g,' es').replace(/€/g,' Euro ').replace(/%/g,' Prozent ').replace(/(\d)\s?(cm|mm|km|kg|kW|m)\b/g,(_,n,u)=>n+' '+units[u]).replace(/(\d)\.(?=\d{3}\b)/g,'$1').replace(/(?<=[\p{L}\d])-(?=[\p{L}\d])/gu,'')
      .match(/[\p{L}\d]+|[,.!?;:…]/gu)||[]).map(raw=>({raw,w:raw.toLowerCase()}));
  }
  const gender=new Map();
  function genders(){
    if(!gender.size)for(const [head] of window.FALKE_WORDS||[]){const m=/^(der|die|das) (\S+)$/.exec(head);if(m&&/^\p{Lu}/u.test(m[2]))gender.set(m[2].toLowerCase().replace(/-/g,''),{der:'m',die:'f',das:'n'}[m[1]]);}
    return gender;
  }
  function genderOf(w){
    const g=genders();
    for(const form of [w,w.replace(/(?:en|es|n|s)$/,''),w.replace(/n$/,'')])if(g.has(form))return g.get(form);
    // A compound has the gender of its last part.
    let best='';for(const k of g.keys())if(k.length>3&&w.endsWith(k)&&k.length>best.length)best=k;
    return best?g.get(best):'';
  }
  // ankommt, zurückrufen: the separable verb in one piece, as at the end of a side clause.
  const parted=w=>{for(const p of ['heim','zurück','zusammen','weiter','vorbei','teil','statt','auf','aus','ein','mit','vor','her','hin','los','weg','ab','an','um','zu'])if(w.startsWith(p)&&finite.has(w.slice(p.length)))return p;return '';};
  const verbal=w=>finite.has(w)||!!parted(w);
  const loud=/^\p{Lu}/u,polite=set('sie ihnen ihr ihre ihren ihrem ihrer');
  // Tags: D article, N noun, P preposition, C joined preposition, V finite verb, S finite verb at the end of a side clause, W other verb form,
  // Z separated prefix, K link of a side clause, Q question word, R pronoun, A other content word, x small word, I word outside the clause.
  function tag(model){
    const list=words(model),clauses=[];let part=[];
    const ask=/\?\s*$/.test(model);
    for(const t of list){if(/^[,.!?;:…]$/.test(t.raw)){if(part.length)clauses.push(part);part=[];}else part.push(t);}
    if(part.length)clauses.push(part);
    // "komme um acht und bleibe bis vier" holds two clauses.
    for(let c=0;c<clauses.length;c++){
      const k=clauses[c].findIndex((t,i)=>i>1&&/^(?:und|oder|aber|denn)$/.test(t.w)&&clauses[c].slice(0,i).some((x,j)=>j&&finite.has(x.w)&&!loud.test(x.raw))&&clauses[c].slice(i+1,i+4).some(x=>finite.has(x.w)&&!loud.test(x.raw)));
      if(k>0)clauses.splice(c,1,clauses[c].slice(0,k),clauses[c].slice(k));
    }
    let offset=0;
    const tokens=[],spans=[];
    clauses.forEach((t,c)=>{
      const n=t.length,last=t[n-1],first=t[0].w,is=x=>finite.has(x.w)&&(!loud.test(x.raw)||x===t[0]&&!(articles.has(x.w)&&t[1]&&loud.test(t[1].raw)));
      const closes=verbal(last.w)&&!loud.test(last.raw);
      const link=links.has(first)&&!(first==='während'&&n>1&&articles.has(t[1].w)&&!closes)&&closes;
      const inner=c>0&&closes&&(asks.has(first)||cases[first]&&(asks.has(t[1]?.w)||/^(?:der|die|das|den|dem|denen)$/.test(t[1]?.w||'')&&!(t[2]&&loud.test(t[2].raw)))||/^(?:der|die|das|den|dem|deren|dessen)$/.test(first)&&!is(t[1]||{w:'',raw:''})&&!(t[1]&&loud.test(t[1].raw)));
      const side=n>2&&(link||inner);
      let verb=-1,kind='none';
      if(side){verb=n-1;kind='side';}
      else{
        const start=/^(?:und|oder|aber|denn|sonst|deshalb|trotzdem|bitte|dann|danach|also|ja|nein|wenn)$/.test(first)&&/^(?:und|oder|aber|denn|bitte|ja|nein)$/.test(first)?1:0;
        const body=t.slice(start),at=body.findIndex((x,i)=>i?is(x):is(x)&&(ask||c>0||!pronouns.has(x.w)));
        if(at>=0){
          // "Deutsch lernen macht Spaß": the infinitive belongs to the subject.
          verb=at+start+(at===1&&/en$/.test(body[at].w)&&!pronouns.has(body[0].w)&&!modals.has(irregular[body[at].w])&&body[at+1]&&is(body[at+1])&&!loud.test(body[at+1].raw)?1:0);
          const wh=asks.has(body[0].w)||cases[body[0].w]&&asks.has(body[1]?.w)||/^wie$/.test(body[0].w);
          // After a side clause the verb comes first, because that clause already fills the first place.
          kind=at===0?(c>0&&spans[c-1].kind==='side'?'after':ask?'ask':c===0||first==='bitte'?'order':'main'):wh?'wh':'main';
        }
      }
      const from=offset;
      t.forEach((x,i)=>{
        const w=x.w,next=t[i+1],noun=loud.test(x.raw)&&!(polite.has(w)&&(i||!articles.has(w)||!(next&&loud.test(next.raw))))&&(i>0||!!genderOf(w)&&!is(x)&&!asks.has(w)&&!articles.has(w)&&!cases[w]);
        const nounAhead=()=>{for(let j=i+1;j<Math.min(n,i+5);j++){const y=t[j];if(loud.test(y.raw)&&!(polite.has(y.w)&&!(articles.has(y.w)&&t[j+1]&&loud.test(t[j+1].raw))))return true;if(finite.has(y.w)||cases[y.w]||pronouns.has(y.w)&&!articles.has(y.w)||articles.has(y.w)||joined[y.w])return false;}return false;};
        let g;
        if(i===verb)g=side?'S':'V';
        else if(side&&i===0)g='K';
        else if(i===0&&asks.has(w)||kind==='wh'&&i<verb&&asks.has(w))g='Q';
        else if(joined[w]&&(nounAhead()||i<n-1))g='C';
        else if(articles.has(w)&&nounAhead()&&!(w==='ihr'&&!loud.test(x.raw)&&!nounAhead()))g='D';
        else if(noun)g='N';
        else if(prefixes.has(w)&&i===n-1&&verb>=0&&verb<i&&!side&&!/^(?:da|so)$/.test(t[i-1].w))g='Z';
        else if(cases[w]&&next&&!(w==='zu'&&!/^\p{Lu}|^(?:zwei|dritt|viert)/u.test(next.raw)&&!articles.has(next.w))&&!(w==='während'&&i))g='P';
        else if(pronouns.has(w)||articles.has(w))g='R';
        else if(verb>=0&&(finite.has(w)||/(?:en|ern|eln)$/.test(w)&&i===n-1||/^(?:ab|an|auf|aus|ein|ver|be|er|ge|zer|ent|über|unter|um|vor|zurück|nach|weg|mit|hin|her)?ge\w{2,}(?:t|en)$/.test(flat(w))||i===n-1&&/^(?:be|ver|er|ent|über|unter|zer)\w{2,}(?:t|en)$/.test(flat(w))||side&&i===n-2&&/(?:t|en)$/.test(w))&&!steady.has(w))g='W';
        else if(verb<0)g='I';
        else if(/^(?:und|oder|aber|denn|bitte|ja|nein)$/.test(w))g='x';
        else g=soft.has(w)?'x':'A';
        tokens.push({...x,g,c});
      });
      spans.push({from,to:from+n,verb:verb<0?-1:from+verb,kind,link:t[0].raw});offset+=n;
    });
    return {tokens,spans};
  }
  // Versand and versandt, seid and seit sound alike, so the transcript decides nothing.
  const tone=w=>flat(w).replace(/(?:dt|th|d|t)$/,'t').replace(/(?:ck|g|k)$/,'k').replace(/(?:b|p)$/,'p');
  const same=(a,b)=>plain(a)===plain(b)||a===b+'e'&&finite.has(a)||tone(a)===tone(b)&&a.length>3||a==='email'&&b==='mail';
  const swap={nen:'einen',ne:'eine',n:'ein',ner:'einer',nem:'einem'};
  // One transcript as comparable words. Recognition splits compounds, joins small words and writes times as digits.
  function listen(text,tokens){
    let h=words(text).filter(t=>!/^[,.!?;:…]$/.test(t.raw)).map(t=>swap[t.w]?{raw:swap[t.w],w:swap[t.w]}:t);
    const own=new Set(tokens.map(t=>t.w)),has=w=>own.has(w);
    if(has('halb')||has('viertel'))for(let i=0;i<h.length-1;i++)if(/^\d{1,2}$/.test(h[i].w)&&/^(?:30|15)$/.test(h[i+1].w)){
      const hour=Number(h[i].w),put=h[i+1].w==='30'?['halb',String(hour%12+1)]:['viertel','nach',String(hour)];
      h.splice(i,h[i+2]?.w==='uhr'?3:2,...put.map(w=>({raw:w,w})));}
    const out=[];
    for(let i=0;i<h.length;i++){
      const two=h[i].w+(h[i+1]?.w||'');
      if(h[i+1]&&own.has(two)&&!(own.has(h[i].w)&&own.has(h[i+1].w))){out.push({raw:two,w:two});i++;continue;}
      const cut=!own.has(h[i].w)&&tokens.findIndex((t,k)=>tokens[k+1]&&t.w+tokens[k+1].w===h[i].w);
      if(cut!==false&&cut>=0){out.push({raw:tokens[cut].raw,w:tokens[cut].w},{raw:tokens[cut+1].raw,w:tokens[cut+1].w});continue;}
      if(fillers.has(h[i].w)&&!own.has(h[i].w))continue;
      out.push(h[i]);
    }
    return out;
  }
  // Pairs of model word and heard word: equal ones in order first, then moved ones, other forms and near misses of recognition.
  function align(m,h){
    const n=m.length,k=h.length,best=Array.from({length:n+1},()=>Array(k+1).fill(0)),to=Array(n).fill(-1),how=Array(n).fill(''),used=new Set();
    for(let i=n-1;i>=0;i--)for(let j=k-1;j>=0;j--)best[i][j]=Math.max(best[i+1][j],best[i][j+1],same(m[i].w,h[j].w)?best[i+1][j+1]+(/[NVSWAQ]/.test(m[i].g)?1.1:1):0);
    for(let i=0,j=0;i<n&&j<k;){
      if(same(m[i].w,h[j].w)&&best[i][j]===best[i+1][j+1]+(/[NVSWAQ]/.test(m[i].g)?1.1:1)){to[i]=j;how[i]='same';used.add(j);i++;j++;}
      else if(best[i+1][j]>=best[i][j+1])i++;else j++;
    }
    const fill=(kind,test)=>m.forEach((t,i)=>{
      if(to[i]>=0||/[DCP]/.test(t.g)&&kind!=='same')return;
      let pick=-1;h.forEach((x,j)=>{if(!used.has(j)&&test(t,x)&&(pick<0||Math.abs(j-i)<Math.abs(pick-i)))pick=j;});
      if(pick>=0){to[i]=pick;how[i]=kind;used.add(pick);}
    });
    fill('same',(t,x)=>same(t.w,x.w));
    fill('form',(t,x)=>/[NVSWA]/.test(t.g)&&!articles.has(x.w)&&!/\d/.test(x.w)&&kin(t.w,x.w));
    fill('whole',(t,x)=>/[VS]/.test(t.g)&&!!parted(x.w)&&kin(x.w.slice(parted(x.w).length),t.w));
    fill('like',(t,x)=>/[NVSWAQ]/.test(t.g)&&alike(t.w,x.w));
    return {to,how,used};
  }
  const twins=[set('an bei'),set('zu in')],pairs=[['sie','du'],['ihnen','dir'],['sie','dich'],['ihr','dein'],['ihre','deine'],['ihren','deinen'],['ihrem','deinem'],['ihrer','deiner']];
  const register=(a,b)=>pairs.some(([x,y])=>x===a&&y===b||x===b&&y===a);
  // Cases an article can have at this place, from its form, the preposition in front and the gender of the noun.
  function narrow(forms,prep,noun){
    let f=forms;const allowed=cases[prep];
    if(allowed)f=f.filter(x=>allowed.includes(x[0]));else f=f.filter(x=>x[0]!=='g'||!f.some(y=>y[0]!=='g'));
    const g=genderOf(noun),one=f.filter(x=>x[1]===g),many=f.filter(x=>x[1]==='p');
    return g?(one.length?one:many.length?many:f):f;
  }
  function compare(model,said,target){
    const {tokens:m,spans}=tag(model),h=listen(said,m),{to,how,used}=align(m,h),errors=[],notes=[],done=new Set();
    const raw=(i,j)=>m.slice(i,j+1).map(t=>t.raw).join(' '),err=(t,how,more)=>errors.push({t,how,...more});
    const nounAfter=i=>{for(let j=i+1;j<m.length&&m[j].c===m[i].c&&j<i+6;j++){if(m[j].g==='N')return j;if(/[VSPCDRK]/.test(m[j].g))return -1;}return -1;};
    const left=at=>{let k=at-1,steps=0;while(k>=0&&steps++<4){const w=h[k].w,i=to.indexOf(k);
      if(i>=0&&m[i].g==='R')return -1;
      if(articles.has(w)||joined[w])return k;if(cases[w]||pronouns.has(w)||i>=0&&/[VSWNPRZQK]/.test(m[i].g)||i<0&&finite.has(w))return -1;k--;}return -1;};
    // Articles and prepositions are looked for next to their noun, wherever that noun now stands.
    m.forEach((t,i)=>{
      if(!/[DCP]/.test(t.g))return;
      const n=nounAfter(i),prepOf=t.g==='P'?t.w:t.g==='C'?joined[t.w][0]:'';
      if(n<0){
        if(t.g==='P'&&m[i+1]){const at=to[i+1];done.add(i);if(at<0)return;const before=h[at-1]?.w,p=joined[before]?.[0]||before;
          if(p!==t.w)err('pred',cases[p]?'wrong':'missing',{want:t.raw,got:cases[p]?h[at-1].raw:'',phrase:raw(i,i+1),noun:m[i+1].raw});else used.add(at-1);}
        return;}
      const at=to[n];done.add(i);
      if(at<0)return;
      const a=left(at),heard=a>=0?joined[h[a].w]?{w:h[a].w,art:articles.get(joined[h[a].w][1]),prep:joined[h[a].w][0]}:{w:h[a].w,art:articles.get(h[a].w)}:null;
      if(a>=0)used.add(a);
      let k=(a>=0&&!heard.prep?a:at)-1;if(a<0)while(k>=0&&to.indexOf(k)>i&&to.indexOf(k)<n)k--;
      const prep=heard?.prep||(cases[h[k]?.w]?h[k].w:joined[h[k]?.w]?.[0]||'');if(cases[h[k]?.w]&&!heard?.prep)used.add(k);
      let moved=false;
      if(prepOf&&prep!==prepOf){
        if(twins.some(s=>s.has(prep)&&s.has(prepOf)))notes.push({want:t.raw,got:prep});
        else{moved=true;err('pred',prep?'wrong':'missing',{want:t.raw,got:prep?heard?.prep?h[a].raw:h[k].raw:'',phrase:raw(i,n),noun:m[n].raw});}
      }
      if(t.g==='P')return;
      const word=t.g==='C'?joined[t.w][1]:t.w,art=articles.get(word),before=t.g==='C'?prepOf:m[i-1]?.g==='P'?m[i-1].w:'',cand=narrow(art.f,before,m[n].w),more={want:t.raw,phrase:raw(t.g==='D'&&before?i-1:i,n),noun:m[n].raw,cand,prep:before};
      if(!heard){if(!(t.g==='C'&&moved))err('clen','missing',more);}
      else if(heard.w===t.w)return;
      else if(art.kind==='kein'!==(heard.art.kind==='kein'))err('clen','kein',{...more,got:h[a].raw});
      else if(!heard.art.f.some(f=>cand.includes(f)))err('clen','wrong',{...more,got:h[a].raw});
      else if(art.kind!==heard.art.kind&&!register(t.w,heard.w))notes.push({want:t.raw,got:h[a].raw});
    });
    const spare=()=>h.findIndex((x,j)=>!used.has(j)&&!articles.has(x.w)&&!cases[x.w]&&!joined[x.w]&&!soft.has(x.w)&&!fillers.has(x.w));
    const subject=i=>{const s=spans[m[i].c];for(const j of [...Array(s.to-s.from).keys()].map(k=>k+s.from))if(m[j].g==='R'&&/^(?:ich|du|er|sie|es|wir|man)$/.test(m[j].w))return m[j].raw;const n=m.findIndex((t,j)=>j>=s.from&&j<s.to&&t.g==='N');return n>=0?raw(m[n-1]?.g==='D'?n-1:n,n):'';};
    let swaps=0,lost=false;
    const content=m.filter(t=>/[NVSWAQR]/.test(t.g)&&!soft.has(t.w)).length;
    m.forEach((t,i)=>{
      if(done.has(i)||t.g==='Z'||t.g==='I'&&soft.has(t.w))return;
      const j=to[i],mark=target.has(i);
      if(j>=0&&how[i]==='same'||how[i]==='like')return;
      if(how[i]==='form'){
        if(/[VSW]/.test(t.g)){
          if(/[VS]/.test(t.g)&&m.some((x,k)=>x.c===t.c&&/^(?:sie|du)$/.test(x.w)&&h.some(y=>register(x.w,y.w))))return notes.push({want:t.raw,got:h[j].raw});
          return err('glag','form',{want:t.raw,got:h[j].raw,subject:/[VS]/.test(t.g)?subject(i):''});
        }
        return err('konc','form',{want:t.raw,got:h[j].raw,noun:t.g==='N',phrase:t.g==='A'&&nounAfter(i)>=0?raw(m[i-1]?.g==='D'?i-1:i,nounAfter(i)):t.raw});
      }
      if(how[i]==='whole')return;
      if(t.g==='R'){
        const k=h.findIndex((x,j)=>!used.has(j)&&(pronouns.has(x.w)||articles.has(x.w)));
        if(k>=0){used.add(k);return register(t.w,h[k].w)?notes.push({want:t.raw,got:h[k].raw}):err('clen','pron',{want:t.raw,got:h[k].raw});}
      }
      if(soft.has(t.w)&&!mark)return notes.push({want:t.raw,got:''});
      if(/[xKIQDCP]/.test(t.g)&&!mark||t.g==='R')return err('bes','missing',{want:t.raw,small:true});
      const k=spare();
      if(k>=0&&!mark){used.add(k);swaps++;return err('bes','swap',{want:t.raw,got:h[k].raw});}
      if(mark)lost=true;
      err('bes',mark?'target':'missing',{want:t.raw});
    });
    if(swaps>Math.max(1,content*.34))errors.push({t:'bes',how:'other'});
    // Word order, clause by clause. Another part of the sentence may stand in front, but only one.
    const core=t=>/[NRAQW]/.test(t.g)&&!soft.has(t.w);
    for(const s of spans){
      if(s.verb<0)continue;
      const v=m[s.verb],hv=to[s.verb],all=[...Array(s.to-s.from).keys()].map(k=>k+s.from),z=m[s.to-1].g==='Z'?s.to-1:-1;
      const modal=h.some((x,j)=>!used.has(j)&&/^(?:sein|haben|werden|können|müssen|dürfen|sollen|wollen|mögen)$/.test(irregular[x.w]||''));
      if(z>=0){
        const cut=h.findIndex((x,j)=>j>hv&&x.w===m[z].w&&(to.indexOf(j)<0||to.indexOf(j)===z)&&!all.some(i=>i!==z&&core(m[i])&&to[i]>j));
        if(how[s.verb]==='whole'){if(!modal){err('red','split',{want:v.raw+' … '+m[z].raw});continue;}notes.push({want:v.raw+' … '+m[z].raw,got:h[hv].raw});continue;}
        if(hv>=0&&cut<0)err('red','prefix',{want:v.raw+' … '+m[z].raw,verb:v.raw});
      }
      if(hv<0)continue;
      const glue=i=>/^(?:und|oder|aber|denn)$/.test(m[i].w)&&i===s.from;
      const before=all.filter(i=>i!==s.verb&&!glue(i)&&(core(m[i])||s.kind==='main'||s.kind==='wh')&&!/[DCP]/.test(m[i].g)&&to[i]>=0&&to[i]<hv),front=all.filter(i=>i<s.verb&&!glue(i)),start=raw(s.from+(/^(?:und|oder|aber|denn)$/.test(m[s.from].w)?1:0),Math.min(s.verb+1,s.to-1));
      if(s.kind==='side'){
        if(all.some(i=>i!==s.verb&&core(m[i])&&to[i]>hv))err('red','side',{link:s.link,phrase:raw(s.from,s.to-1),verb:v.raw});
      }else if(s.kind==='ask'||s.kind==='order'||s.kind==='after'){
        if(before.length)err('red',s.kind,{phrase:start,verb:v.raw});
      }else{
        const own=before.filter(i=>front.includes(i)),other=before.filter(i=>!front.includes(i));
        if(other.length&&own.length||other.some(i=>m[i].g==='R')&&other.length>1||!before.length&&front.some(i=>to[i]>hv))err('red','second',{phrase:start,verb:v.raw});
      }
      const w=s.to-1;
      if(m[w].g==='W'&&w!==s.verb&&to[w]>=0&&s.kind!=='side'&&all.some(i=>i<w&&i!==s.verb&&/[NRA]/.test(m[i].g)&&to[i]>to[w]&&to[i]>hv))err('red','end',{want:v.raw+' … '+m[w].raw,verb:m[w].raw});
    }
    const order={target:0,red:1,glag:2,clen:3,pred:4,konc:5,bes:6};
    errors.sort((a,b)=>(a.how==='target'?0:order[a.t])-(b.how==='target'?0:order[b.t]));
    return {ok:!errors.length,target:!lost,errors,notes,heard:said,share:m.length?to.filter(j=>j>=0).length/m.length:0};
  }
  // `model` may carry *marks* around the word that is being learned. The best of several readings counts.
  function check(model,readings){
    const {tokens}=tag(model),target=new Set();
    // Positions of the marked words.
    let inside=false,at=0;
    for(const piece of model.split('*')){const n=words(piece).filter(t=>!/^[,.!?;:…]$/.test(t.raw)).length;if(inside)for(let k=0;k<n;k++)target.add(at+k);at+=n;inside=!inside;}
    if(at!==tokens.length)target.clear();
    const found=[];
    for(const text of readings){
      if(!text?.trim())continue;
      const r=compare(model,text,target);
      // A learner who starts again has corrected themselves. Only the last attempt counts.
      const list=words(text).map(t=>t.raw),first=tokens[0].w,from=list.map(w=>w.toLowerCase()).lastIndexOf(first);
      const again=from>0&&list.length-from>=tokens.length*.7?compare(model,list.slice(from).join(' '),target):null;
      found.push(again?.ok&&!r.ok?{...again,heard:text}:r);
    }
    if(!found.length)return {ok:false,target:false,errors:[{t:'bes',how:'other'}],notes:[],heard:'',share:0};
    // Recognition likes to repair grammar, so a lower reading must not excuse a mistake that the first one shows clearly.
    // It helps only where words were not understood. A second reading with the same words in a wrong order is a sign that
    // the first one was repaired.
    const top=found[0];
    if(top.ok)return found.slice(1).find(r=>r.share===1&&r.errors.length&&r.errors.every(e=>e.t==='red'))||top;
    if(top.errors.every(e=>e.t!=='bes'))return top;
    return found.find(r=>r.ok)||found.sort((a,b)=>a.errors.length-b.errors.length||b.share-a.share)[0];
  }
  const start=w=>w.slice(0,w.length>6?3:w.length>3?2:1)+'…';
  // What is wrong, without giving the answer away. The learner gets one try to correct it alone.
  function hint(e){
    const q=w=>'»'+w+'«';
    return {
      'clen missing':()=>'Manjka člen pred '+q(e.noun)+'.','clen wrong':()=>'Člen '+q(e.got)+' pred '+q(e.noun)+' ni pravi.','clen kein':()=>e.want.toLowerCase().startsWith('kein')?'Zanikaj s »kein«.':'Tu ni zanikanja.','clen pron':()=>'Zaimek '+q(e.got)+' ni pravi.',
      'konc form':()=>'Končnica pri '+q(e.got)+' ni prava.','pred wrong':()=>'Predlog '+q(e.got)+' ni pravi.','pred missing':()=>'Manjka predlog pred '+q(e.noun)+'.',
      'red second':()=>'Glagol ni na pravem mestu.','red ask':()=>'Glagol ni na pravem mestu. To je vprašanje.','red order':()=>'Glagol ni na pravem mestu.','red after':()=>'Glagol ni na pravem mestu. Kaj pride po vejici?',
      'red side':()=>'Glagol ni na pravem mestu. Pomisli na '+q(e.link)+'.','red end':()=>q(e.verb)+' ni na pravem mestu.','red prefix':()=>'Na koncu nekaj manjka. Glagol je ločljiv.','red split':()=>'Ta glagol se razdeli.',
      'glag form':()=>'Oblika '+q(e.got)+' ni prava.','bes missing':()=>'Manjka še beseda: '+start(e.want),'bes swap':()=>'Namesto '+q(e.got)+' gre druga beseda: '+start(e.want),'bes target':()=>'','bes other':()=>'Povej čim bližje slovenskemu stavku.'
    }[e.t+' '+e.how]?.()||'';
  }
  const genderName={m:'moškega',f:'ženskega',n:'srednjega'},base={m:'der, ein',f:'die, eine',n:'das, ein'};
  // The rule behind the mistake, with this sentence as the example.
  function why(e){
    const q=w=>'»'+w+'«';
    if(e.t==='clen'&&e.how==='pron')return 'Koga? mich, dich, ihn. Komu? mir, dir, ihm. Tu je '+q(e.want)+'.';
    if(e.t==='clen'&&e.how==='kein')return 'Samostalnik zanikaš s »kein«: '+q(e.phrase)+'.';
    if(e.t==='clen'){
      const lead=e.how==='missing'?'Samostalnik potrebuje člen: '+q(e.phrase)+'. ':'Prav je '+q(e.phrase)+'. ',c=e.cand[0]||'',g=c[1],both=cases[e.prep]==='ad',p=e.prep&&cases[e.prep]?q(e.prep):'';
      if(g==='p')return lead+(c[0]==='d'?'Množina v dajalniku: den.':'V množini je člen die.');
      if(c[0]==='g')return lead+(p?'Po '+p+' je rodilnik.':'To je rodilnik.');
      if(c[0]==='d')return lead+(both?'Kje? Dajalnik: dem, der.':p?'Po '+p+' je dajalnik: dem, der.':'Komu? Dajalnik: dem, der.');
      if(c[0]==='a'&&g==='m')return lead+(both?'Kam? Tožilnik: den.':p?'Po '+p+' je tožilnik: den, einen.':'Moški spol v tožilniku: den, einen.');
      if(c[0]==='a'&&both)return lead+'Kam? Tožilnik: den, die, das.';
      return lead+(genderOf(e.noun.toLowerCase())?q(e.noun)+' je '+genderName[g]+' spola: '+base[g]+'.':'');
    }
    if(e.t==='konc')return e.noun?'Prava oblika je '+q(e.want)+'.':'Pridevnik dobi končnico: '+q(e.phrase)+'.';
    if(e.t==='pred'){
      const n=(e.noun||'').toLowerCase(),w=e.want.toLowerCase();
      if(/(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|vormittag|nachmittag|abend|telefon)$/.test(n)&&w==='am'&&n!=='telefon')return 'Za dan in del dneva gre »am«: '+q(e.phrase)+'.';
      if(/^(?:jänner|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|sommer|winter|frühling|herbst)$/.test(n)&&w==='im')return 'Za mesec in letni čas gre »im«: '+q(e.phrase)+'.';
      if(w==='um')return 'Za uro gre »um«: '+q(e.phrase)+'.';
      return 'Tu gre predlog '+q(e.want)+': '+q(e.phrase)+'.';
    }
    if(e.t==='red')return {second:'V trdilnem stavku je glagol vedno na drugem mestu: '+q(e.phrase)+'.',ask:'V takem vprašanju je glagol prvi: '+q(e.phrase)+'.',order:'V velelniku je glagol prvi: '+q(e.phrase)+'.',after:'Po odvisnem stavku pride takoj glagol: '+q(e.phrase)+'.',
      side:'Po '+q(e.link)+' gre glagol na konec: '+q(e.phrase)+'.',end:'Drugi glagol gre na konec: '+q(e.want)+'.',prefix:'Ločljivi glagol, predpona gre na konec: '+q(e.want)+'.',split:'Ločljivi glagol se razdeli: '+q(e.want)+'.'}[e.how];
    if(e.t==='glag')return e.subject?'ich -e, du -st, er -t, wir in Sie -en. Tu: '+q(/^\p{Lu}/u.test(e.want)?e.want+' '+e.subject:e.subject+' '+e.want)+'.':'Prava oblika je '+q(e.want)+'.';
    return e.want?'Manjkalo je '+q(e.want)+'.':'';
  }
  // Kinds of mistakes in a fixed order, for counting.
  const kinds=['clen','konc','pred','red','glag','bes'],names={clen:'Členi',konc:'Končnice',pred:'Predlogi',red:'Besedni red',glag:'Oblika glagola',bes:'Besede'};
  return {tag,check,hint,why,words,same,genderOf,kinds,names};
})();
