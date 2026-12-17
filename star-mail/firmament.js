/* B-1015 • painted skies, generated locally. Scene positions are shared by all four palettes. */
(() => {
  'use strict';
  function rng(seed) {
    return () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  }
  const dice = rng(1015);
  const field = Float32Array.from({length: 65536}, () => dice() - .5);
  function noise(x, y) {
    let i = Math.floor(x), j = Math.floor(y);
    x -= i; y -= j;
    x *= x * (3 - 2*x); y *= y * (3 - 2*y);
    const a = i & 255, b = i+1 & 255, c = (j&255)<<8, d = (j+1&255)<<8;
    return (field[c+a]*(1-x)+field[c+b]*x)*(1-y) + (field[d+a]*(1-x)+field[d+b]*x)*y;
  }
  function cloud(x, y) {
    let f = 0, amp = 1;
    for (let i=0; i<5; i++) {
      f += amp * noise(x,y);
      const t = x;
      x = x*1.72-y*1.14+45;
      y = y*1.72+t*1.14-13;
      amp *= .55;
    }
    return f;
  }
  const clamp = a => Math.max(0,Math.min(1,a));
  const bell = a => 1 / (1+a*a);
  const sunsets = [
    null,
    {apex:[15,24,58], dusk:[146,77,81], veil:[237,133,60], flare:[180,125,58], edge:[89,54,31], sx:.219, sy:.49},
    {apex:[26,20,60], dusk:[114,54,115], veil:[207,65,78], flare:[246,126,32], edge:[80,36,55], sx:.196, sy:.55},
    {apex:[6,28,44], dusk:[45,97,116], veil:[181,119,60], flare:[236,139,39], edge:[47,64,58], sx:.239, sy:.43}
  ];

  // A small pigment layer keeps the heavy turbulence calculations independent of display density.
  function paintWash(ctx, W, H, sun, X, Y, scale) {
    const k = Math.min(1, Math.sqrt(82000 / (W*H)));
    const c = document.createElement('canvas');
    const w = c.width = Math.ceil(k*W), h = c.height = Math.ceil(k*H);
    const cc = c.getContext('2d'), im = cc.createImageData(w,h), pixels = im.data;
    let n = 0;
    for (let j=0; j<h; j++) {
      const v = (j+.5)/h, y = v*H/scale;
      const line = (v-Y)*H/scale;
      const fade = clamp(1.55-1.68*v);
      const rise = clamp((v-.015) / Math.min(.31, Y*.86 || .31));
      const day = rise*rise*(3-2*rise);
      const top = clamp(1.04 - Math.abs(v-.49)*1.02);
      for (let i=0; i<w; i++) {
        const u = (i+.5)/w, x = u*W/scale;
        const wave = noise(3.8*x+8, 4.1*y);
        let r,g,b;
        if (!sun) {
          // Advect the fine dust and the two dark filaments through the same broad river of light.
          const arc = (v-.74+.56*u)*H/scale + wave*.09 + .05*Math.sin(x*6.1+y*2);
          const ink = cloud(x*4.5+wave, y*5.8 + wave);
          const mist = cloud(x*10.6+ink*1.22, y*10.3 + ink*1.2);
          const stream = arc + .065*ink + .04*mist;
          const far = bell(stream*3.3);
          const lane = bell(stream*9) * (1.3-bell(stream*48)*.91);
          const light = (lane*(.52+ink*.37+mist*.34) + .14*far) * top;
          const teal = (.61+.38*Math.cos(x*4.9+y))+wave*.29;
          const core = bell((u-.31)*5)*bell(stream*13)*clamp(mist+.38);
          const haze = far * Math.max(0, ink*.44+mist*.31+.2);
          const air = bell((u-.52)*3)*bell((v-.55)*3);
          r = 5 + 7*top + 8*air + 15*far + light*(36-24*teal) + 16*haze + 113*core;
          g = 9 + 12*top + 15*air + 17*far + light*(10+69*teal) + 20*haze + 57*core;
          b = 22 + 25*top + 24*air + 25*far + light*(38+19*teal) + 28*haze + 14*core;
        } else {
          const dx = (u-X)*W/scale;
          const dist = Math.sqrt(dx*dx + line*line);
          const depth = bell(line*3.7);
          const base = bell(line*2.65);
          const p = x*1.5 + .5*wave;
          const q = y*10.5 - x*.62 + wave*.46;
          const layer = cloud(p+17, q+4);
          const wisp = cloud(x*4.1+wave*1.15, y*48 - x*2.75 + wave*1.5+layer*1.32);
          const f = clamp(layer*.95+wisp*.42+wave*.17+.22);
          const turn = bell((f-.27)*12) * depth;
          const fog = depth * (1-f*.35) * (.3+bell(dx*2.62)*.68);
          const glow = bell(dist*6.3)*(1-.68*f);
          const edge = (turn*.38 - f*.85)*(.4+depth*.6);
          const color = m => sun.apex[m] + base*(sun.dusk[m]-sun.apex[m]) +
              fog*sun.veil[m] + glow*sun.flare[m] + edge*sun.edge[m];
          r=color(0)*(.32+.68*day); g=color(1)*(.46+.54*day); b=color(2)*(.78+.22*day);
        }
        const vignette = (1 - .56*(u-.5)**2 - .56*(v-.5)**2) *
          (sun ? .58+.42*fade : 1);
        pixels[n++]=r*vignette; pixels[n++]=g*vignette; pixels[n++]=b*vignette; pixels[n++]=255;
      }
    }
    cc.putImageData(im,0,0);
    ctx.drawImage(c,0,0,W,H);
  }
  function aura(ctx,x,y,r,pigment,stops) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [s,a] of stops) g.addColorStop(s,'rgba('+pigment+','+a+')');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function daylight(ctx, X, Y, scale, phase) {
    const radius = scale * [.0,.047,.041,.039][phase];
    ctx.save();ctx.translate(X,Y);
    ctx.globalCompositeOperation='screen';
    aura(ctx,0,0,radius*6,'255,175,76',[[0,.8],[.16,.46],[.4,.19],[1,0]]);
    aura(ctx,0,0,radius*1.8,'255,228,138',[[0,1],[.55,.82],[.61,.4],[.8,.1],[1,0]]);
    ctx.globalCompositeOperation='source-over';
    const g=ctx.createLinearGradient(0,-radius,0,radius);
    g.addColorStop(0,'#fffef0');g.addColorStop(.7,'#fffae6');g.addColorStop(1,'#fff6bd');
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.restore();
  }
  function gleam(ctx, x,y,d, opacity, gold) {
    ctx.save();ctx.translate(x,y);
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=opacity;
    aura(ctx,0,0,d*2.65,gold?'252,159,57':'122,197,255',[[0,1],[.12,.55],[.28,.21],[.63,.065],[1,0]]);
    ctx.scale(d*.76,d);
    ctx.fillStyle=gold?'#ffe1a1':'#c9e7ff';
    ctx.beginPath();
    ctx.moveTo(0,-1.18);
    ctx.quadraticCurveTo(.086,-.12,1,0);
    ctx.quadraticCurveTo(.086,.10,0,1.18);
    ctx.quadraticCurveTo(-.086,.10,-1,0);
    ctx.quadraticCurveTo(-.086,-.12,0,-1.18);
    ctx.fill();ctx.restore();
  }
  function stardust(ctx,W,H,scale,sun,Y) {
    const rand = rng(612);
    const density = Math.min(5800, W*H*.0032);
    const size = Math.min(1.43, Math.max(.84,scale/820));
    const shades = ['#ffdc98','#f7f5e6','#c1e4ff','#ffffff','#d8dbff'];
    const dim = v => sun ? clamp((Y*.75-v)*4)*.7 : 1;
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<density;i++){
      const u=rand(), v=rand(), brightness=rand(), radius=(.23+brightness**5*.68)*size;
      const color=shades[Math.floor(rand()*shades.length)];
      const a=(.14+.65*brightness**2)*dim(v);
      if(a<.05) continue;
      ctx.globalAlpha=a;ctx.fillStyle=color;
      const x=W*u, y=H*v;
      if(radius<.57) {
        const width = radius*1.8;
        ctx.fillRect(x,y,width,width);
      } else {
        ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
        if(brightness>.974) {
          ctx.globalAlpha=a*.18;ctx.beginPath();ctx.arc(x,y,radius*2.1,0,Math.PI*2);ctx.fill();
        }
      }
    }
    // Pinpoint dust concentrated in the brightest strands.
    if(!sun) {
      ctx.fillStyle='#fff1d0';
      for(let i=0;i<density*1.6;i++) {
        const u=rand(),x=W*u,base=H*(.74-.56*u);
        const offset = (rand()+rand()+rand()-1.5) * .151;
        const y=base+(offset - .05*Math.sin(x/scale*6.1+base/scale*2)
                     - noise(x/scale*3.8+8,base/scale*4.1)*.09)*scale;
        const width=(.25+rand()*.72)*size;
        ctx.globalAlpha=rand()*.39;
        ctx.fillRect(x,y,width,width);
      }
    }
    ctx.restore();
    const gems=[[.08,.29,5],[.149,.62,9],[.226,.39,4],[.33,.22,6],[.435,.111,4],[.58,.253,4],[.698,.694,5],[.917,.564,8],[.78,.119,4],[.851,.311,5],[.256,.845,4],[.538,.83,4],[.098,.787,4],[.745,.457,4],[.97,.227,4]];
    gems.forEach(([u,v,s],i) => {
      if(dim(v)>.11) gleam(ctx,W*u,H*v,s*size,dim(v),i%3!==2);
    });
    // A faint draughtsman's constellation, tucked into the margin.
    const q=Math.min(W*.19,H*.30), ox=W*.73, oy=H*(W<H?.62:.68);
    const nodes = [[0,.14],[.18,.26],[.37,.18],[.49,.37],[.75,.18],[.70,.01],[.37,.18]];
    if(sun) return;
    ctx.save();ctx.translate(ox,oy);ctx.strokeStyle='rgba(213,213,178,.28)';
    ctx.lineWidth=.7;ctx.beginPath();
    for(const [x,y] of nodes) ctx.lineTo(q*x,q*y);
    ctx.stroke();
    nodes.slice(0,-1).forEach(([x,y],i)=>gleam(ctx,q*x,q*y,(i===3?5:2.6)*size,.86,i===3));
    ctx.restore();
  }
  let grain;
  function paper(ctx,W,H) {
    if(!grain){
      grain=document.createElement('canvas');grain.width=grain.height=160;
      const gc=grain.getContext('2d'), d=gc.createImageData(160,160);
      for(let n=0;n<d.data.length;n+=4){
        d.data[n]=d.data[n+1]=d.data[n+2]=dice()*255;
        d.data[n+3]=255;
      }
      gc.putImageData(d,0,0);
    }
    ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.084;
    ctx.fillStyle=ctx.createPattern(grain,'repeat');
    ctx.fillRect(0,0,W,H);
  }
  window.paintWilliamSky = function (canvas, phase=0) {
    const W=canvas.width, H=canvas.height;
    if(!W||!H) return;
    const ctx = canvas.getContext('2d');
    const scale = Math.sqrt(W*H), sun = sunsets[phase];
    const small = W/H<.97;
    const X = sun ? small ? .167 : sun.sx : 0;
    const Y = sun ? small ? .28+(sun.sy-.49)*.46 : sun.sy : 0;
    ctx.save();ctx.resetTransform();
    paintWash(ctx,W,H,sun,X,Y,scale);
    if(sun) daylight(ctx,W*X,H*Y,scale,phase);
    stardust(ctx,W,H,scale,sun,Y);
    paper(ctx,W,H);ctx.restore();
  };
})();
