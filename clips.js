'use strict';
// Ready-made speech for every practice sentence: the same two Austrian voices on every device, without credits.
// A pack is one lesson of 25 words with five clips each. Every MP3 frame has 144 bytes and lasts 24 ms, so clips and
// silence can be joined byte by byte. The public page holds encrypted packs and the key comes from the private link.
window.Clips=(()=>{
  const FRAME=144,MS=24,shelf='falke-clips-1',size=25,kinds=5;
  let agent='',key=null,player=null,finish=()=>{};
  const packs=new Map();
  const silent=new Uint8Array(FRAME);silent.set([0xff,0xf3,0x64,0xc4]);
  const silence=ms=>{const n=Math.max(1,Math.round(ms/MS)),out=new Uint8Array(n*FRAME);for(let k=0;k<n;k++)out.set(silent,k*FRAME);return out;};
  const name=n=>String(n).padStart(2,'0'),text=s=>new TextEncoder().encode(s);
  // Without a key the files are taken from this computer.
  function open(id){agent=id||'';key=null;packs.clear();}
  // Packs stay on the phone after the first time. Storage may be refused or full, then they are fetched again.
  async function shelved(act){
    try{
      if(!agent)return undefined;
      for(const old of await window.caches.keys())if(old.startsWith('falke-clips-')&&old!==shelf)await window.caches.delete(old);
      return await act(await window.caches.open(shelf));
    }catch{return undefined;}
  }
  async function unseal(n,raw){
    key||=crypto.subtle.digest('SHA-256',text('falke-clips-v1:'+agent)).then(k=>crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']));
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.subarray(0,12),additionalData:text(name(n))},await key,raw.subarray(12)));
  }
  async function bytes(n){
    const url='clips/'+name(n)+(agent?'.bin':'.pack'),kept=await shelved(s=>s.match(url));
    if(kept)try{return await unseal(n,new Uint8Array(await kept.arrayBuffer()));}catch{await shelved(s=>s.delete(url));}
    const res=await fetch(url);
    if(!res.ok)throw Error('pack '+res.status);
    const copy=res.clone(),raw=new Uint8Array(await res.arrayBuffer());
    if(!agent)return raw;
    const open=await unseal(n,raw);
    await shelved(s=>s.put(url,copy));
    return open;
  }
  function read(raw){
    const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    if(String.fromCharCode(...raw.subarray(0,4))!=='FLK1')throw Error('pack');
    const count=view.getUint16(4,true),clips=[];
    let at=6+count*2;
    for(let k=0;k<count;k++){const length=view.getUint16(6+k*2,true)*FRAME;clips.push(raw.subarray(at,at+=length));}
    if(at!==raw.length)throw Error('pack');
    return clips;
  }
  function load(n){
    if(!packs.has(n))packs.set(n,bytes(n).then(read).catch(e=>{packs.delete(n);throw e;}));
    return packs.get(n);
  }
  const lesson=i=>Math.floor(i/size)+1;
  // Clip k of word i: 0 meaning, 1 word, 2 Slovenian sentence, 3 slow sentence, 4 sentence at normal speed.
  const clip=async(i,k)=>(await load(lesson(i)))[i%size*kinds+k];
  // Clip k of any pack, for the monthly test.
  const piece=async(n,k)=>sound(async()=>(await load(n))[k]);
  // One element for all short clips. Phones allow sound only from an element that was started by a tap.
  function unlock(){
    if(player)return;
    player=new Audio();
    const url=URL.createObjectURL(new Blob([silence(120)],{type:'audio/mpeg'}));
    player.src=url;player.play().catch(()=>{}).finally(()=>URL.revokeObjectURL(url));
  }
  // Resolves to false when there is no clip, so that the device's own voice can take over.
  const play=(i,k)=>sound(()=>clip(i,k));
  async function sound(take){
    let data;
    try{data=await take();}catch{return false;}
    if(!data)return false;
    stop();unlock();
    const url=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}));
    return new Promise(done=>{
      const limit=setTimeout(()=>finish(),data.length/FRAME*MS+2500);
      let ok=true;
      finish=()=>{clearTimeout(limit);finish=()=>{};player.onended=player.onerror=null;player.pause();URL.revokeObjectURL(url);done(ok);};
      player.onended=()=>finish();player.onerror=()=>{ok=false;finish();};
      player.src=url;player.play().catch(()=>{ok=false;finish();});
    });
  }
  function stop(){finish();}
  return {open,load,clip,play,piece,stop,unlock,silence,lesson,FRAME,MS};
})();
