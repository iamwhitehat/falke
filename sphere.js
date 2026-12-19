/* Falke artwork adapted from the local player. */
(function(){
  const artwork=document.getElementById('sphere');
  function sphere(){
    // Domain-warped, layered colour field on a sphere with a fine dithered surface.
    if(artwork.width===448)return;
    const size=448;
    artwork.width=artwork.height=size;
    const pen=artwork.getContext('2d'),image=pen.createImageData(size,size);
    let seed=327;
    const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const grid=Float32Array.from({length:65536},()=>rng()*2-1);
    const mix=(a,b,t)=>a+(b-a)*t, ease=x=>x*x*(3-2*x);
    function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);
      const n=(b&255)*256+(a&255),m=(n+256)&65535;
      return mix(mix(grid[n],grid[(n+1)&65535],u),mix(grid[m],grid[(m+1)&65535],u),v);
    }
    function fb(x,y){
      let sum=0;
      for(let f=.64;f>.012;f*=.5){
        sum+=noise(x,y)*f;
        const nx=1.69*x-1.11*y+3.1;
        y=1.11*x+1.69*y+7.13;x=nx;
      }
      return sum;
    }
    const ramp=[[3,19,45],[8,37,85],[16,71,125],[16,124,159],[38,183,181],[98,221,186],[186,247,205],[245,254,217]];
    for(let i=0;i<size*size;i++){
      const x=(i%size+.5)/224-1,y=(Math.floor(i/size)+.5)/224-1,r=x*x+y*y;
      if(r>1)continue;
      const z=Math.sqrt(1-r);
      const u=x*1.17+.28*z,v=y*1.12-.3*z;
      const a=fb(u+9,v+11),b=fb(4-u*.9,2+v);
      const h=fb(11+u+1.4*a,17+v+1.6*b);
      const f=fb(u*.86+1.5*h+1.2*b,4+v*.78+a+.6*h);
      const ridge=.5+.5*Math.sin(6*(u*.55+v+.85*h+.65*a));
      const field=.5-.11*x-.14*y+.46*h+.29*f+.13*a+.1*ridge;
      const q=Math.min(6.999,Math.max(0,field*7.65-1.4)),c=Math.floor(q);
      const light=.5+.5*Math.cos(Math.atan2(y,x)+2.25);
      const rim=Math.exp(-z*5),glow=Math.exp(-z*2.7),dither=(rng()+rng()-1)*22;
      for(let k=0;k<3;k++){
        const color=mix(ramp[c][k],ramp[c+1][k],q-c);
        image.data[i*4+k]=color*(1-.33*glow)+glow*[30,78,95][k]+rim*(.25+.75*light)*180+dither;
      }
      image.data[i*4+3]=255;
    }
    pen.putImageData(image,0,0);
  }
  requestAnimationFrame(sphere);
})();
