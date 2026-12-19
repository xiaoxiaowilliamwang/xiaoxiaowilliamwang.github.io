/* Load the 3D engine only upon opening Star Mail or B-1015. */
(()=>{
 let pending;
 window.ensureStarMail=()=>pending ||= new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='star-mail/game.js?v=2';
   script.onload=()=>{
     if(typeof window.runCosmos!=='function'){
       pending=null;script.remove();reject(new Error('3D startup failed'));return;
     }
     // Bind exhibits by stable ids so new stories don't change their destinations.
     for(const key of ['projects','contact']){
       const stories=Array.from(document.querySelectorAll('#'+key+' .copy[lang="en"] article'));
       for(const exhibit of window.artifacts?.[key]||[]){
         const index=stories.findIndex(item=>item.dataset.exhibits?.split(' ').includes(exhibit.id));
         if(index>=0)exhibit.articleIndex=index;
       }
     }
     resolve();
   };
   script.onerror=()=>{pending=null;script.remove();reject(new Error('3D engine unavailable'))};
   document.head.append(script);
 });
})();
;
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

;
// B-1015 is a local, on-demand supplement to The William Post.
(() => {
  'use strict';
  const trigger = document.getElementById('orbit-entry');
  const orbit = document.createElement('dialog');
  orbit.id = 'orbit';
  orbit.setAttribute('aria-labelledby','orbit-title');
  const zh = () => document.documentElement.lang.startsWith('zh');
  const say = (cn,en) => zh() ? cn : en;
  function labelStar() {
    trigger.title = say('去往王籽阳的星球 B-1015','Visit William’s planet · B-1015');
    trigger.setAttribute('aria-label',trigger.title);
  }
  labelStar();
  new MutationObserver(labelStar).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  orbit.innerHTML =
    '<canvas class="sky" aria-hidden="true"></canvas><canvas class="sky" style="opacity:0" aria-hidden="true"></canvas>'+
    '<canvas class="world" role="img"></canvas><img class="still" hidden alt="">'+
    '<div class="glass"></div><div class="cap"><div><div class="eyebrow">The William Post　/　✧</div>'+
    '<h2 class="planet-title" id="orbit-title">B-1015<span></span></h2></div>'+
    '<button class="home" autofocus><span aria-hidden="true">←</span><span></span></button></div>'+
    '<div class="foot"><div class="status"></div><div class="actions">'+
    '<button data-orbit="bench"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 16h20M5 20h14M12 2v3M3 7l2 2m16-2-2 2M2 12h2m16 0h2M6 16a6 6 0 1 1 12 0"/></svg><span></span></button>'+
    '<button data-orbit="rose"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="1.6"/><path d="m3 6 9 7 9-7M3 18l6-7m12 7-6-7"/></svg><span></span></button>'+
    '<button data-orbit="lens"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3" transform="rotate(-28 12 12)"/></svg><span></span></button></div>'+
    '<div class="lens"><button data-orbit="out">−</button><button data-orbit="reset">↺</button><button data-orbit="in">+</button></div></div>'+
    '<div class="scope" hidden><div><div class="eyebrow">SATURN　 /　 04′22″</div><h3></h3></div><div><a href="https://www.bilibili.com/video/BV1bmCxzEEyE/" target="_blank" rel="noopener noreferrer"></a><button></button></div></div>'+
    '<div class="notice" role="status"></div><div class="note" role="status"></div><div class="tip" hidden></div>'+
    '<dialog class="leaf" aria-labelledby="letter-title"><div class="edition">The William Post</div><div class="place"><span>B-1015</span><span>Shanghai · Minhang</span></div><h3 id="letter-title"></h3><div class="body"></div><div class="signoff">William Wang</div><button autofocus></button></dialog>';
  document.body.append(orbit);
  const send=document.createElement('button');
  send.className='launch-mail';
  send.onclick=()=>{exit();window.openAirMail()};
  orbit.querySelector('.cap').append(send);
  const $ = s => orbit.querySelector(s);
  const world = $('.world'),still = $('.still'),letter = $('.leaf'), tip = $('.tip'), notice = $('.notice');
  const skies = [...orbit.querySelectorAll('.sky')], scope = $('.scope');
  const status = $('.status');
  const hints = {
    bench:['坐下来，看日落','Sit and watch the sunset'],rose:['玫瑰里的信','Open the letter'],
    paper:['返回头版','Back to the front page'],lens:['透过望远镜看土星','Look through the telescope'],
    visitor:['小王子','The Little Prince'],saturn:['你见过土星环吗？','Have you seen Saturn’s rings?'],
    out:['缩小','Zoom out'],reset:['回到初始视角','Reset view'],in:['放大','Zoom in']
  };
  function localize(){
    send.textContent=say('出发投递 ↗','Star Mail ↗');
    $('.planet-title span').textContent=say('王籽阳的星球','William’s Planet');
    $('.home span:last-child').textContent=say(...hints.paper);
    world.setAttribute('aria-label',still.alt=say('小王子和玻璃罩下的玫瑰，身旁有长椅和望远镜。','The Little Prince, a rose under glass, a bench and a telescope on B-1015.'));
    const names = {bench:['看日落','Sunset'],rose:['读信','Letter'],lens:['望远镜','Telescope']};
    orbit.querySelectorAll('[data-orbit]').forEach(b=>{
      const key=b.dataset.orbit;
      b.title=say(...hints[key]);
      if(names[key]) b.querySelector('span').textContent=say(...names[key]);
      else b.setAttribute('aria-label',b.title);
    });
    $('.scope h3').textContent=say(...hints.saturn);
    $('.scope a').textContent=say('看我的短片　↗','Watch my short film　↗');
    $('.scope button').textContent=say('← 放下望远镜','← Return to the planet');
    $('#letter-title').textContent=say('写给未来的我','To my future self');
    $('.leaf .body').replaceChildren();
    for (const pair of [
      ['今天在闵行，我又为「中午吃什么」写了几行代码。','Today in Minhang, I wrote a few more lines of code to answer the question “What’s for lunch?”'],
      ['不知道你现在在做什么。机器人学会走路了吗？你还会为了拍一场日落，骑车横穿整个校园吗？','What are you working on now? Has the robot learned to walk? Would you still cycle across campus just to photograph a sunset?'],
      ['如果有一天，你能算出所有的最短路，记得给自己留一条绕远的。','If you ever work out every shortest path, save yourself one long way home.']
    ]) {
      const p=document.createElement('p');p.textContent=say(...pair);$('.leaf .body').append(p);
    }
    $('.leaf button').textContent=say('把信放回玫瑰旁','Leave the letter by the rose');
  }
  let phase=0, sunsets=0, skyIndex=0, scene, loading, lastFocus, resizeTimer, noteTimer, frozen=false;
  const scriptCache = new Map();
  function script(path){
    if (!scriptCache.has(path)) scriptCache.set(path,new Promise((res,rej)=>{
      const s=document.createElement('script');
      s.onload=res;
      s.onerror=()=>{scriptCache.delete(path);s.remove();rej(new Error('Could not load '+path))};
      s.src=path; document.head.append(s);
    }));
    return scriptCache.get(path);
  }
  function paint(change=false){
    if(!orbit.open || !window.paintWilliamSky)return;
    if(change) skyIndex=1-skyIndex;
    const bg=skies[skyIndex], w=orbit.clientWidth,h=orbit.clientHeight;
    const d=Math.min(1.6,1750/Math.max(w,h),devicePixelRatio||1);
    bg.width=Math.round(w*d);bg.height=Math.round(h*d);
    window.paintWilliamSky(bg,phase);
    bg.style.opacity=1;skies[1-skyIndex].style.opacity=0;
  }
  function inform(msg,ms=4000){
    clearTimeout(noteTimer);$('.note').textContent=msg;
    if(msg)noteTimer=setTimeout(()=>{$('.note').textContent=''},ms);
  }
  function setTip(key,x,y){
    tip.hidden=!key;
    if(!key || !hints[key])return;
    tip.textContent=say(...hints[key]);
    const pad=tip.offsetWidth/2+6;
    tip.style.left=Math.min(orbit.clientWidth-pad,Math.max(pad,x))+'px';
    tip.style.top=Math.max(tip.offsetHeight+6,y-18)+'px';
  }
  function setScope(on){
    scope.hidden=!on;orbit.dataset.mode=on?'scope':'planet';
    $('.cap').inert=$('.foot').inert=on;
    inform('');scene?.scope(on);
    if(on) $('.scope button').focus({preventScroll:true});
    else $('[data-orbit=lens]').focus({preventScroll:true});
  }
  function use(key){
    if(!orbit.open || letter.open || !scope.hidden)return;
    setTip(null);
    switch(key){
      case 'bench':
        sunsets++;phase=phase%3+1;paint(true);scene?.light(phase);
        inform(say('第 '+sunsets+' 次日落','Sunset No. '+sunsets),3600);break;
      case 'visitor':
        inform(say('“明天，也坐在这里吗？”','“Shall we sit here again tomorrow?”'));break;
      case 'rose': inform('');letter.showModal();letter.scrollTop=0;break;
      case 'lens': case 'saturn':setScope(true);break;
      case 'paper':exit();break;
      case 'reset':
        if(phase){phase=0;paint(true);scene?.light(0)}
        inform('');scene?.reset();break;
      case 'in': case 'out':scene?.zoom(key==='in'?1.2:1/1.2);break;
    }
  }
  function fallback(){
    frozen=true;scene?.pause();scene=null;
    notice.hidden=true; world.hidden=true;
    still.src='assets/star-mail/planet-poster.webp';still.hidden=false;
    $('.lens').hidden=true;$('[data-orbit=lens]').hidden=true;
    status.textContent=say('当前为静态星球，可看日落、读信。','Still view · Sunsets and letter available');
    if(!scope.hidden)setScope(false);
  }
  async function init(){
    const data=fetch('assets/star-mail/visitor.bin').then(r=>{if(!r.ok)throw new Error('Model unavailable');return r.arrayBuffer()});
    await Promise.all([(window.paintWilliamSky?Promise.resolve():script('star-mail/firmament.js')).then(()=>paint()),window.ensureStarMail().then(()=>{window.WilliamThree=window.FlightThree}),
      script('star-mail/world.js'),script('star-mail/visitor.js'),data,document.fonts.ready]);
    scene=window.buildWilliamWorld({T:window.WilliamThree,canvas:world,model:await data,use,setTip});
    scene.light(phase);scene.scope(!scope.hidden);
  }
  async function open(){
    if(orbit.open || document.getElementById('reader').open)return;
    lastFocus=document.activeElement;localize();
    document.documentElement.classList.add('orbit-open');
    orbit.showModal();orbit.dataset.mode='planet';
    if(frozen){fallback();paint();return}
    status.textContent=say('拖动旋转 · 点击星球上的物件','Drag to rotate · Select an object');
    notice.textContent=say('正在抵达 B-1015 …','Approaching B-1015 …');
    notice.hidden=!!scene;paint();
    try{
      loading ||= init();
      await loading;
      if(!orbit.open)return;
      notice.hidden=true;
      scene.resume();
    }catch(err){console.warn('B-1015',err);fallback()}
  }
  function exit(){
    if(letter.open)letter.close();
    if(!scope.hidden)setScope(false);
    scene?.pause();inform('');setTip(null);orbit.close();
    document.documentElement.classList.remove('orbit-open');
    (lastFocus?.closest('#front') ? lastFocus : trigger).focus({preventScroll:true});
  }
  function closePart(){
    if(letter.open){letter.close();return}
    if(!scope.hidden){setScope(false);return}
    exit();
  }
  window.openWilliamPlanet=open;
  trigger.onclick=open;$('.home').onclick=exit;
  orbit.querySelectorAll('[data-orbit]').forEach(b=>b.onclick=()=>use(b.dataset.orbit));
  $('.scope button').onclick=()=>setScope(false);
  $('.leaf button').onclick=()=>letter.close();
  letter.addEventListener('click',e=>{
    const r=letter.getBoundingClientRect();
    if(e.target===letter&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))letter.close();
  });
  orbit.addEventListener('cancel',e=>{if(e.target===orbit){e.preventDefault();closePart()}});
  orbit.addEventListener('keydown',e=>{
    if(letter.open||!scope.hidden||!scene||e.altKey||e.ctrlKey||e.metaKey)return;
    const arrows={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
    if(arrows[e.key]){scene.rotate(...arrows[e.key]);e.preventDefault()}
    if(['+','=','-','0'].includes(e.key)){use(e.key==='0'?'reset':e.key==='-'?'out':'in');e.preventDefault()}
  });
  window.addEventListener('resize',()=>{
    if(!orbit.open)return;
    scene?.resize();clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>paint(),160);
  });
  world.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  document.addEventListener('visibilitychange',()=>{
    if(orbit.open && scene)document.hidden ? scene.pause() : scene.resume();
  });
})();

;
(() => {
  'use strict';

  const portrait = document.querySelector('#front .box.portrait');
  const photo = portrait?.querySelector('.photo');
  if (!photo || !window.HTMLDialogElement?.prototype.showModal) return;

  const labels = {
    zh: {
      missed: '未接来电', log: '通话记录', close: '关闭并返回头版',
      edition: '上海 · 闵行', supplement: '星球副刊', caption: '电话那头的王籽阳',
      ring: '听听铃声', pickup: '接听电话', next: '继续听', prev: '上一句',
      hang: '挂断电话', again: '再听一次', travel: '去 B-1015 星球',
      prince: '小王子', william: '王籽阳', subject: '给《The William Post》编辑部的信',
      pages: [
        ['读者来电', '一通来自 B-612 的电话', '新订户给编辑部留了言，问下一期能不能印小一点。他一摊开报纸，玫瑰就晒不到太阳了。'],
        ['交我吃', '“你能从 779 道菜里选出我想吃的那一道。那你知道，我想和谁一起吃吗？”', '这可难住我了。有时候我问一个人「中午吃什么」，其实是想问「要不要一起？」'],
        ['最短路', '“你明明会算最短的路，为什么吃完饭还要绕着湖走一圈？”', '因为走到宿舍楼下，就该说再见了。'],
        ['你见过土星环吗？', '“你给土星拍了四分二十二秒的电影。我的星球那么小，能拍多久呢？”', '看你想看多少次日落。我带相机，你搬椅子。'],
        ['读者来信', '下一通，换你来问。', '如果只能问我一个问题，你会问什么？']
      ]
    },
    en: {
      missed: 'Missed call', log: 'Call log', close: 'Close and return to the front page',
      edition: 'Minhang, Shanghai', supplement: 'Planetary Supplement', caption: 'William Wang on the Line',
      ring: 'Hear the ring', pickup: 'Pick up', next: 'Listen on', prev: 'Previous',
      hang: 'Hang up', again: 'Listen again', travel: 'Visit B-1015',
      prince: 'The Little Prince', william: 'William', subject: 'A letter to The William Post',
      pages: [
        ['Reader on the line', 'A call from B-612', 'Our newest subscriber left a message. Could we print the next issue a little smaller? Every time he unfolds the paper, it shades his rose.'],
        ['Campus dining', '“You can pick the one dish I’d like out of 779. Can you tell who I’d like to eat it with?”', 'That’s a tough one. Sometimes when I ask, “What’s for lunch?” I really mean, “Shall we go together?”'],
        ['The shortest path', '“If you can find the shortest path, why do you walk all the way around the lake after lunch?”', 'Because when we get to the dorm, we’ll have to say goodbye.'],
        ['Have You Seen Saturn’s Rings?', '“Your film about Saturn lasts four minutes and twenty-two seconds. My planet is so small. How long could you film it?”', 'How many sunsets would you like to see? I’ll bring my camera. You bring your chair.'],
        ['Letters to the editor', 'Your turn to call.', 'If you could ask me just one question, what would it be?']
      ]
    }
  };

  const handset = `<svg class="b612-handset" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 2.7 6.5 2q1-.1 1.4.9l1.5 4.2q.3.8-.3 1.4l-2 1.8q2.3 4.4 6.6 6.6l1.8-2q.6-.6 1.4-.3l4.2 1.5q1 .4.9 1.4l-.7 3.5q-.2 1.1-1.4 1C11 21 3 13 2 4.1q-.1-1.2 1-1.4Z"/>
    <path d="M14 2q7 1 8 8M14 6q3.3.7 4 4"/>
  </svg>`;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'b612-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'b612-call');
  trigger.innerHTML = `<span class="b612-stamp">${handset}<span class="b612-state"></span><b>B-612</b></span>`;
  portrait.after(trigger);

  const dialog = document.createElement('dialog');
  dialog.id = 'b612-call';
  dialog.setAttribute('aria-labelledby', 'b612-title');
  dialog.setAttribute('aria-describedby', 'b612-body');
  dialog.innerHTML = `
    <div class="b612-sheet">
      <div class="b612-mast">
        <span class="b612-logo" lang="en">The William Post</span>
        <button id="b612-close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4 20 20M20 4 4 20"/></svg></button>
      </div>
      <div class="b612-strap">
        <span id="b612-edition"></span><em lang="fr">Ligne interplanétaire</em><span id="b612-supplement"></span>
      </div>
      <div class="b612-spread">
        <figure class="b612-portrait">
          <img alt="" width="1254" height="1254">
          <figcaption><span id="b612-caption"></span><i>Fig. 01</i></figcaption>
        </figure>
        <div class="b612-column">
          <div class="b612-issue"><span id="b612-topic"></span><span id="b612-count"></span></div>
          <div class="b612-text" aria-live="polite" aria-atomic="true">
            <div id="b612-caller"></div>
            <h2 id="b612-title"></h2>
            <p id="b612-body"></p>
            <a id="b612-mail"></a>
          </div>
          <div class="b612-controls">
            <button type="button" id="b612-ring"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9h4l6-5v16l-6-5H2ZM16 8q3 4 0 8M19 5q6 7 0 14"/></svg><span></span></button>
            <button type="button" id="b612-back"></button>
            <button type="button" id="b612-next" autofocus>${handset}<span></span></button>
          </div>
        </div>
      </div>
      <div class="b612-foot"><em lang="fr">Le Petit Prince</em>
        <svg width="42" height="24" viewBox="0 0 42 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
          <path d="M1 19c10-1 16 2 25-6M9 19c5 0 8-9 12-8-1 4-5 7-12 8ZM17 18c5-1 8 0 12 4-6 0-9-1-12-4ZM25 14l-1-5 3 3 5 2-7 0Z"/>
          <path d="M27 12c-2-4 0-9 5-10l1 3c1-3 5-3 6-3l-1 4 3 1c-2 5-8 8-14 5Zm0 0c3-5 7-7 11-6m-7 3c4 0 5-1 6-3"/>
        </svg>
        <span>W. WANG &nbsp; · &nbsp; B-612</span>
      </div>
    </div>`;
  document.body.append(dialog);
  const el = id => dialog.querySelector('#b612-' + id);
  const copy = () => document.documentElement.lang.startsWith('zh') ? labels.zh : labels.en;
  const mail = el('mail');
  const address = document.querySelector('.paperfoot a[href^="mailto:"]')?.href || 'mailto:wllw07@sjtu.edu.cn';
  mail.textContent = address.slice(7).split('?')[0];
  dialog.querySelector('img').src = photo.querySelector('img').src;

  // The stamp and profile are sibling buttons. Neither intercepts clicks on the other.
  const layout = portrait.parentElement;
  function placeStamp() {
    const inset = photo.offsetWidth < 260 ? 6 : 12;
    trigger.style.left = (portrait.offsetLeft + photo.offsetLeft + inset) + 'px';
    trigger.style.top = (portrait.offsetTop + photo.offsetTop + photo.offsetHeight - inset) + 'px';
    trigger.classList.toggle('b612-small', photo.offsetWidth < 345);
  }
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(placeStamp);
    [layout, portrait, photo].forEach(node => observer.observe(node));
  }
  window.addEventListener('resize', placeStamp);
  placeStamp();

  let page = 0, answered = false;
  function labelStamp() {
    const l = copy(), state = answered ? l.log : l.missed;
    trigger.setAttribute('aria-label', state + ' · B-612');
    trigger.querySelector('.b612-state').textContent = state;
  }
  new MutationObserver(labelStamp).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  labelStamp();

  // Two short strikes of a brass bell. Only the explicit sound preview creates audio.
  let bell;
  function silence() {
    if (bell) {
      bell.close().catch(() => {});
      bell = null;
    }
    el('ring').classList.remove('b612-ringing');
  }
  function ring() {
    if (bell) { silence(); return; }
    try {
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      bell = audio;
      el('ring').classList.add('b612-ringing');
      const now = audio.currentTime;
      for (const offset of [0, .105, .21, .315, .59, .695, .8, .905]) {
        const start = now + offset;
        for (const [hz, level] of [[846, .044], [1088, .031], [1864, .012]]) {
          const osc = audio.createOscillator(), gain = audio.createGain();
          osc.frequency.value = hz * (offset > .5 ? .97 : 1);
          gain.gain.setValueAtTime(.0001, start);
          gain.gain.exponentialRampToValueAtTime(level, start + .005);
          gain.gain.exponentialRampToValueAtTime(.0001, start + .27);
          osc.connect(gain).connect(audio.destination);
          osc.start(start);
          osc.stop(start + .28);
        }
      }
      setTimeout(() => { if (bell === audio) silence(); }, 1250);
    } catch { silence(); el('ring').hidden = true; }
  }

  function render(i) {
    silence();
    page = i;
    const l = copy(), [topic, title, body] = l.pages[i];
    const talking = i > 0 && i < 4;
    if (talking && !answered) { answered = true; labelStamp(); }
    dialog.classList.toggle('b612-talking', talking);
    el('topic').textContent = topic;
    el('count').textContent = talking ? '0' + i + ' / 03' : i ? 'SHANGHAI' : 'B-612 → SH';
    el('caller').hidden = !talking;
    el('caller').textContent = talking ? 'B-612   /   ' + l.prince : '';
    if (i === 0) {
      const name = document.createElement('span');
      name.className = 'keep';
      name.textContent = 'B-612';
      const [before, after] = title.split(name.textContent);
      el('title').replaceChildren(before, name, after);
    } else {
      el('title').textContent = title;
    }
    const reply = el('body');
    reply.replaceChildren();
    if (talking) {
      const speaker = document.createElement('b');
      speaker.textContent = l.william + '  ';
      reply.append(speaker);
    }
    reply.append(body);
    mail.hidden = i !== 4;
    el('ring').hidden = i !== 0 || !(window.AudioContext || window.webkitAudioContext);
    const back = el('back'), next = el('next');
    back.hidden = i === 0;
    back.textContent = i === 4 ? '↺  ' + l.again : i === 1 ? l.hang : '←  ' + l.prev;
    next.querySelector('svg').toggleAttribute('hidden', i !== 0);
    next.querySelector('span').textContent = [l.pickup, l.next + '  →', l.next + '  →', l.hang, l.travel + '  →'][i];
    next.hidden = i === 4 && typeof window.openAirMailPortrait !== 'function';
    if (dialog.open) {
      if (next.hidden || document.activeElement === el('ring') && i !== 0) {
        (next.hidden ? back : next).focus({ preventScroll: true });
      }
      dialog.scrollTop = 0;
    }
  }
  function open() {
    const l = copy();
    el('edition').textContent = l.edition;
    el('supplement').textContent = l.supplement;
    el('caption').textContent = l.caption;
    el('close').setAttribute('aria-label', l.close);
    el('ring').querySelector('span').textContent = l.ring;
    mail.href = address + '?subject=' + encodeURIComponent(l.subject);
    render(0);
    dialog.showModal();
    document.documentElement.classList.add('b612-open');
    dialog.scrollTop = 0;
  }
  function finish() {
    silence();
    document.documentElement.classList.remove('b612-open');
  }
  function close() {
    finish();
    dialog.close();
  }
  trigger.onclick = open;
  el('close').onclick = close;
  el('ring').onclick = ring;
  el('next').onclick = () => {
    if (page < 4) render(page + 1);
    else {
      close();
      window.openAirMailPortrait?.();
    }
  };
  el('back').onclick = () => render(page === 4 ? 1 : page === 1 ? 4 : page - 1);
  dialog.addEventListener('close', () => { if (!dialog.open) finish(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' && page < 4 || event.key === 'ArrowLeft' && page > 0) {
      event.preventDefault();
      if (event.repeat) return;
      render(page + (event.key === 'ArrowRight' ? 1 : -1));
      if (el('back').hidden || !dialog.contains(document.activeElement)) el('next').focus();
    }
  });
})();

;
/* Star Mail — an optional navigation game for The William Post. */
(()=>{
  'use strict';
  const ui=document.createElement('dialog'), reader=document.getElementById('reader'), start=document.getElementById('airmail');
  ui.id='routes';ui.setAttribute('aria-labelledby','air-title');
  const $=s=>ui.querySelector(s), cn=()=>document.documentElement.lang.startsWith('zh'), t=(a,b)=>cn()?a:b;
  const smallMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const storage='william-flight-2026-v1';
  const keyMap={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]};
  const icon = paths=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths+'</svg>';
  const arrow=icon('<path d="M21 12H3m7-7-7 7 7 7"/>');
  const cross=icon('<path d="M5 5l14 14M5 19 19 5"/>');
  const watch=icon('<circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 0v4m0 8 3-4m3-2 2-2"/>');
  const book=icon('<rect x="4" y="2" rx="2" width="16" height="20"/><path d="M8 2v20M12 7h5m-5 4h3"/>');
  const check=icon('<path d="M4 12l5 5L20 6"/>');
  const question=icon('<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.3-1 1.8m0 3h.01"/>');
  const star=icon('<path d="M12 1q1 10 11 11-10 1-11 11Q11 13 1 12 11 11 12 1Z"/><path d="M20 2v4m-2-2h4"/>');
  const definitions=[
    ['about','关于我','About me','A3','#bfed99',1.04],
    ['projects','项目作品','Projects','A4','#7deccb',1.13],
    ['research','科研探索','Research','A5','#c9a7f9',1.01],
    ['competitions','竞赛获奖','Awards','A2','#ff9d59',.97],
    ['experience','实习与创业','Experience','A6','#e9a474',1.02],
    ['blog','算法博客','Algorithms','A7','#70cef9',1],
    ['life','生活随笔','Life','A8','#ffd67b',1.035],
    ['contact','联系我','Contact','A9','#ff9eab',.92]
  ];
  const planets=definitions.map(([id,zh,en,folio,color,scale],i)=>({
    id,i,zh,en,folio,color,scale,url:'assets/star-mail/planets/'+id+'.webp',
    get name(){return t(this.zh,this.en)}
  }));
  const byId=k=>planets.find(p=>p.id===k);
  const label=(node,str)=>{node.setAttribute('aria-label',str);node.title=str};
  let visited=[],best=0;
  try{
    const saved=JSON.parse(localStorage.getItem(storage)||'{}');
    if(Array.isArray(saved.route))visited=[...new Set(saved.route.filter(byId))];
    if(Number.isFinite(saved.best)&&saved.best>0&&saved.best<=60)best=saved.best;
  }catch{}
  function save(){try{localStorage.setItem(storage,JSON.stringify({route:visited,best}))}catch{}}
  ui.innerHTML=
    '<canvas class="stars" aria-hidden="true"></canvas><div class="atmosphere"></div>'+
    '<div class="map"><canvas class="streaks" aria-hidden="true"></canvas>'+
    '<div class="plane-anchor" aria-hidden="true"><span class="home-label">B-1015</span><svg class="plane" viewBox="0 0 80 62">'+
    '<path d="M4 3 78 30 1 58 16 33Z" fill="#fff4d7"/><path d="M78 30 16 33 4 3Z" fill="#fff9ee"/>'+
    '<path d="M78 30 21 43 16 33Z" fill="#8e6a52"/><path d="M78 30 1 58l20-23Z" fill="#f0dcb2"/>'+
    '<path d="M10 15 7 9l51 17ZM9 50l5-6 46-9Z" fill="#af4935"/><path d="m16 33 5 10 1-8L78 30Z" fill="#b39476"/></svg></div></div>'+
    '<div class="mail-head"><div class="ident"><svg class="seal" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" stroke-dasharray="2 3"/>'+
    '<circle cx="32" cy="32" r="24"/><path d="m16 29 32-12-12 31-5-14zM31 34l17-17M21 39l-6 6m12-4-3 3"/></svg>'+
    '<div><h2 class="titleline" id="air-title"></h2><div class="subtitle">The William Post　/　B-1015</div></div></div>'+
    '<div class="actions"><button class="play">'+watch+'<span class="words"></span></button><button class="book">'+book+'<span class="words"></span><strong></strong></button>'+
    '<button class="home">'+arrow+'<span class="words"></span></button></div>'+
    '<div class="racebar" hidden><span class="next-target"></span><span class="timer"></span><button class="pause">'+icon('<path d="M8 5v14M16 5v14" stroke-width="3"/>')+'</button></div></div>'+
    '<div class="mail-foot"><button class="return-star">'+star+'<i>B-1015</i></button>'+
    '<div class="hint kb-tip"><kbd>W A S D</kbd><span class="move"></span><i class="dot"></i><span class="click"></span></div>'+
    '<div class="hint touch-tip"></div><div class="small-set"><button class="lang"></button><button class="help">'+question+'<span></span></button></div>'+
    '<button class="abort" hidden></button></div>'+
    '<div class="inbox" role="status" hidden></div><div class="offscreen" aria-live="polite"></div>'+
    '<dialog class="letterpress" aria-labelledby="ticket-title"><div class="ticket-mast"><span class="ticket-logo">The William Post</span><button class="dismiss">'+cross+'</button></div>'+
    '<div class="slugline"><span>B-1015　/　AIR MAIL</span><span class="issue"></span></div><h3 id="ticket-title"></h3><div class="copytext"></div><div class="publish"></div></dialog>';
  document.body.append(ui);
  const map=$('.map'), sky=$('.stars'), track=$('.streaks'), ctx=track.getContext('2d'), plane=$('.plane-anchor'), planeArt=$('.plane'), panel=$('.letterpress');
  for(const p of planets){
    const b=document.createElement('button');b.type='button';b.dataset.stop=p.id;b.className='planet';b.style.setProperty('--color',p.color);
    b.innerHTML='<span class="fog"></span><img class="miniature" draggable="false" alt=""><span class="destination"><span class="air-folio">'+p.folio+'</span><span class="caption"></span></span><span class="checkmark">'+check+'</span>';
    b.addEventListener('click',()=>{if(!race && performance.now()>skipClick) flyTo(p)});
    map.appendChild(b);p.el=b;
  }
  const tau=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const ship={x:0,y:0,vx:0,vy:0,a:-.55};
  let w=0,h=0,travel=0,dpr=1,flight=null,race=null,landed=null,departure=true,near=null;
  let tick=0,prior=0,paused=false,skipClick=0,held=null,toastTimer,popupMode='',wanted=null,lastStop=null;
  const trail=[],keys=new Set(),sparks=[];
  let voyage=null,failed=false,loading=false,portraitWanted=false;
  const loadingPanel=document.createElement('div');loadingPanel.className='startup';
  loadingPanel.innerHTML='<div>✦</div><strong></strong><span>B-1015　 /　 THE WILLIAM POST</span>';
  loadingPanel.hidden=true;ui.append(loadingPanel);
  const flying=()=>ui.classList.contains('pilot');
  const view3d=document.createElement('button');
  view3d.className='back-flight';view3d.innerHTML='✧　3D';$('.actions').prepend(view3d);
  view3d.onclick=()=>showFlight();
  function toMap(){
    voyage?.pause();ui.classList.remove('pilot');resize();sync();map.focus({preventScroll:true});
    if(!failed)toast(t('点选星球，规划三维航线','Choose a world to fly there'),1600);
  }
  function fail(err){
    console.warn('3D unavailable',err);failed=true;view3d.hidden=true;toMap();
    toast(t('三维画面不可用，已切换到平面星图。','3D is unavailable. Showing the 2D map.'),5500);
  }
  function showFlight(p){
    if(!voyage&&!loading&&!failed&&!race&&!reader.open){
      loading=true;stop();ui.classList.add('pilot');loadingPanel.hidden=false;
      loadingPanel.querySelector('strong').textContent=t('正在展开星图','Charting the skies');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{window.ensureStarMail().then(()=>{
        if(!ui.open){loading=false;loadingPanel.hidden=true;return}
        launch(p);loading=false;
        if(voyage){
          voyage.castReady.then(()=>requestAnimationFrame(()=>{loadingPanel.hidden=true})).catch(err=>{loadingPanel.hidden=true;fail(err)});
        }else loadingPanel.hidden=true;
      }).catch(err=>{loading=false;loadingPanel.hidden=true;if(ui.open)fail(err)})}));return;
    }
    if(!loading)launch(p);
  }
  function launch(p){
    if(failed||race||reader.open)return;
    stop();toast('');ui.classList.add('pilot');
    try{
      if(!voyage)voyage=window.runCosmos({
        ui,planets,t,visited,close,toMap,album,fail,
        blocked:()=>!flying()||!ui.open||reader.open||panel.open,
        article:(p,index,mode)=>{
          voyage.pause();dock(p);
          if(!reader.open||!Number.isInteger(index))return;
          const item=document.querySelector('#'+p.id+' .copy[lang="'+t('zh-CN','en')+'"]')?.querySelectorAll('article')[index];
          if(!item)return;
          item.classList.add('from-collection');
          item.scrollIntoView({block:'start',behavior:'instant'});
          reader.addEventListener('close',()=>item.classList.remove('from-collection'),{once:true});
          if(mode==='pitch')item.querySelector('.pitch')?.click();
        },
        language(){document.getElementById('lang').click();localize()},
        note(title,lines){
          sheet('note',title);$('.issue').textContent=t('星球来信','PLANET POST');
          lines.forEach(paragraph);action(t('收好信','Keep the letter'),unsheet,true)
        }
      });
      voyage.resume();
      const portrait=portraitWanted;portraitWanted=false;
      if(p)voyage.go(p);else if(portrait)voyage.showPortrait();
    }catch(e){fail(e)}
  }
  function localize(){
    $('#air-title').textContent=t('航行星图','Star chart');view3d.textContent=t('3D 驾驶','3D flight');
    $('.book .words').textContent=t('邮戳册','Passport');
    $('.home .words').textContent=t('返回头版','Front page');
    $('.play .words').textContent=t('60 秒挑战','60s challenge');
    $('.help span').textContent=t('玩法','Help');
    $('.lang').textContent=t('EN','中文');
    $('.move').textContent=t('自由飞行','Fly');
    $('.click').textContent=t('点击星球，投递并阅读','Select a planet to deliver and read');
    $('.touch-tip').textContent=t('拖动飞行 · 点星球阅读','Drag to fly · Tap to read');
    $('.abort').textContent=t('退出挑战','End challenge');
    for(const [selector,cn,en] of [['.home','返回头版','Back to the front page'],['.help','玩法','Guide'],['.lang','切换到英文','Switch to Chinese'],['.play','60 秒投递挑战','60-second challenge'],['.pause','暂停挑战','Pause challenge'],['.return-star','前往三维星球 B-1015','Visit B-1015 in 3D'],['.dismiss','关闭','Close']])label($(selector),t(cn,en));
    for(const p of planets){
      p.el.querySelector('.caption').textContent=p.name;
      if(!p.el.querySelector('img').hasAttribute('src'))p.el.querySelector('img').src=p.url;
    }
    sync();
  }
  function sync(){
    const n=visited.length;
    $('.book strong').textContent=n+' / 8';
    label($('.book'),t('邮戳册','Passport')+' · '+n+'/8');
    ui.classList.toggle('racing',!!race);
    $('.actions').hidden=!!race;
    $('.racebar').hidden=!race;
    for(const el of ui.querySelectorAll('.mail-foot > *'))el.hidden=race?!el.classList.contains('abort'):el.classList.contains('abort');
    for(const p of planets){
      const done=race?race.order.slice(0,race.i).includes(p):visited.includes(p.id);
      p.el.classList.toggle('delivered',done);p.el.classList.toggle('target',race?.order[race.i]===p);
      p.el.classList.toggle('selected',flight?.to===p||near===p);
      p.el.tabIndex=race?-1:0;
      p.el.setAttribute('aria-label',p.name+' · '+p.folio+(done?t(' · 已投递',' · Delivered'):''));
    }
    if(race && race.i<8)$('.next-target').textContent=(race.i+1)+'/8　'+race.order[race.i].name;
    $('.home-label').hidden=!departure||!!race;
  }
  function toast(text,ms=1650){
    clearTimeout(toastTimer);$('.inbox').hidden=!text;$('.inbox').textContent=text;
    if(text)toastTimer=setTimeout(()=>$('.inbox').hidden=true,ms);
  }
  function tell(text){$('.offscreen').textContent=text}
  function setHome(){
    Object.assign(ship,{x:w*.5,y:h*.504,vx:0,vy:0,a:-.48});
    departure=true;flight=null;landed=null;near=null;trail.length=sparks.length=0;
  }
  function resize(){
    if(!ui.open||flying())return;
    const ow=w,oh=h;w=map.clientWidth;h=map.clientHeight;if(!w||!h)return;
    dpr=Math.min(devicePixelRatio||1,2,2160/Math.max(w,h));
    for(const c of [sky,track]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    window.paintWilliamSky(sky,0);
    const tall=w/h<.84, flat=h<=520&&!tall,compact=w<670&&!tall;
    const top=Math.max($('.mail-head').getBoundingClientRect().bottom+1,flat?45:61);
    const bottom=$('.mail-foot').getBoundingClientRect().top-2;
    const avail=bottom-top;
    const big=[[.212,.23],[.464,.18],[.731,.23],[.868,.516],[.772,.806],[.51,.833],[.25,.79],[.112,.526]];
    const thin=[[.238,.135],[.727,.139],[.788,.386],[.73,.629],[.762,.877],[.25,.87],[.226,.629],[.264,.377]];
    const wide=[[.122,.255],[.367,.235],[.63,.26],[.874,.235],[.863,.733],[.633,.715],[.371,.744],[.13,.717]];
    const useRows=tall||flat||compact;
    const coords=tall?thin:useRows?wide:big;
    const scale=tall?Math.min(w*.192,avail*(h<680 ? .114 : .126)):useRows?Math.min(w*.14,avail*.201):Math.min(w*.102,avail*.169,158);
    travel=Math.max(220,Math.min(630,Math.hypot(w,h)*.336));
    for(const p of planets){
      const [u,v]=coords[p.i];
      p.d=scale*p.scale;p.x=w*u;p.y=top+v*avail;
      p.el.style.left=p.x+'px';p.el.style.top=p.y+'px';p.el.style.setProperty('--d',p.d+'px');
    }
    if(!ow||!oh||departure){setHome()}else{
      ship.x*=w/ow;ship.y*=h/oh;
      if(flight)flyTo(flight.to);
      trail.length=sparks.length=0;
    }
    draw(performance.now());
  }
  function glitter(p){
    if(smallMotion.matches)return;
    for(let i=0;i<25;i++){
      const angle=i*tau/25,r=p.d*.5,v=Math.random()*90+50;
      sparks.push({x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r,dx:Math.cos(angle)*v,dy:Math.sin(angle)*v,life:.55+Math.random()*.48,color:[p.color,'#ffdc93','#fff9df'][i%3]});
    }
  }
  function draw(now){
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.lineWidth=1;
    ctx.setLineDash([2,6]);
    ctx.strokeStyle='rgba(233,209,161,.29)';
    for(const p of planets){
      const q=planets[(p.i+1)%8],mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
      const a=Math.atan2(q.y-p.y,q.x-p.x);
      const rr=Math.min(52,dist(p,q)*.17);
      const x=mx+Math.sin(a)*rr,y=my-Math.cos(a)*rr;
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(x,y,q.x,q.y);ctx.stroke();
      ctx.fillStyle='#d9bf85aa';ctx.beginPath();ctx.arc((mx+x)/2,(my+y)/2,1.65,0,tau);ctx.fill();
    }
    ctx.restore();
    const target=race?.order[race.i]||flight?.to;
    if(target){
      const angle=Math.atan2(target.y-ship.y,target.x-ship.x);
      ctx.save();ctx.lineWidth=1.6;ctx.setLineDash([4,7]);ctx.lineDashOffset=smallMotion.matches?0:-now*.038;
      ctx.strokeStyle='#ffda82ac';ctx.beginPath();ctx.moveTo(ship.x,ship.y);ctx.lineTo(target.x,target.y);ctx.stroke();
      if(race && dist(ship,target)>90){
        ctx.translate(ship.x+Math.cos(angle)*48,ship.y+Math.sin(angle)*48);ctx.rotate(angle);ctx.fillStyle='#ffe2a2';
        ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-4,-6);ctx.lineTo(-1,0);ctx.lineTo(-4,6);ctx.fill();
      }
      ctx.restore();
    }
    if(departure&&!race){
      ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(-.42);
      ctx.strokeStyle='#f4da9e77';ctx.lineWidth=1;ctx.setLineDash([3,6]);ctx.beginPath();
      const length=Math.min(w*.142,h*.18);
      ctx.moveTo(-length,-8);ctx.bezierCurveTo(-length*.6,-55,-length*.35,21,-length*.62,7);
      ctx.bezierCurveTo(-length*.82,-6,-length*.58,-20,-16,0);ctx.stroke();ctx.restore();
    }
    for(const a of trail){
      ctx.fillStyle='rgba(255,214,138,'+(.77*a.life)+')';ctx.beginPath();ctx.arc(a.x,a.y,.5+a.life*1.7,0,tau);ctx.fill();
    }
    for(const s of sparks){
      ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.life*.4);
      ctx.fillStyle=s.color;ctx.globalAlpha=Math.min(1,s.life*2.5);
      const r=s.life*3+1;
      ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(0,-r*.46);ctx.lineTo(r,0);ctx.lineTo(0,r*.46);ctx.fill();ctx.restore();
    }
    plane.style.left=ship.x+'px';plane.style.top=ship.y+'px';
    planeArt.style.transform='rotate('+ship.a+'rad)';
  }
  // Free flight has assisted landing. A timed route always uses manual steering.
  function release(){
    keys.clear();held=null;ship.vx=ship.vy=0;
  }
  function wake(){
    if(flying()){if(ui.open&&!panel.open&&!reader.open)voyage?.resume();return}
    if(!tick&&ui.open&&!panel.open&&!reader.open&&!document.hidden){
      prior=performance.now();tick=requestAnimationFrame(step);
    }
  }
  function stop(){cancelAnimationFrame(tick);tick=0;release()}
  function steer(){
    if(flight||departure||near){flight=null;near=null;departure=false;sync()}
    wake();
  }
  function flyTo(p){
    if(!ui.open||race||reader.open)return;
    if(!failed){showFlight(p);return}
    release();near=null;landed=null;departure=false;
    const shift=dist(ship,p);
    const length=clamp(shift/travel*.76,.36,1.25);
    flight={to:p,x:ship.x,y:ship.y,elapsed:0,duration:smallMotion.matches ? .04 : length,curve:Math.min(80,shift*.2)};
    sync();toast('');wake();
  }
  function dock(p){
    flight=null;release();landed=p;near=null;departure=false;
    const a=Math.atan2(h*.5-p.y,w*.5-p.x);
    const r=p.d*.63+20;
    ship.x=p.x+Math.cos(a)*r;ship.y=p.y+Math.sin(a)*r;
    if(Math.abs(ship.x-p.x)<p.d*.72 && ship.y>p.y){ship.x=p.x+(p.x<w*.5?1:-1)*r;ship.y=p.y-p.d*.14}
    ship.a=Math.atan2(ship.y-p.y,ship.x-p.x);
    if(!visited.includes(p.id)){
      visited.push(p.id);save();
      wanted=visited.length===8?'letter':'stamp';
    }else wanted='return';
    lastStop=p;trail.length=0;glitter(p);sync();draw(performance.now());toast('');
    const source=document.querySelector('#front [data-open="'+p.id+'"]');
    if(source)source.click();
    if(reader.open)stop();
  }
  function collect(p){
    glitter(p);race.i++;
    if(race.i===8){finishRace(true);return}
    const next=race.order[race.i];
    tell(p.name+t('已送达，下一站',' delivered. Next stop ')+next.name);sync();
  }
  function step(now){
    tick=0;
    if(!ui.open||panel.open||reader.open||document.hidden)return;
    const dt=Math.min(.22,Math.max(0,(now-prior)/1000));prior=now;
    const ox=ship.x,oy=ship.y;
    if(race){
      const left=Math.max(0,race.deadline-now);
      const second=(left/1000).toFixed(1);
      if($('.timer').textContent!==second)$('.timer').textContent=second;
      $('.timer').classList.toggle('urgent',left<=10000);
      if(left<=0){finishRace(false);return}
    }
    if(flight){
      const f=flight,p=f.to;
      f.elapsed+=dt;
      const a=Math.min(1,f.elapsed/f.duration),u=a*a*(3-2*a);
      const phi=Math.atan2(p.y-f.y,p.x-f.x);
      const bend=4*u*(1-u)*f.curve*(p.y>h*.5?-1:1);
      ship.x=f.x+(p.x-f.x)*u+Math.sin(phi)*bend;
      ship.y=f.y+(p.y-f.y)*u-Math.cos(phi)*bend;
      if(a>=1){dock(p);return}
    }else{
      // Keep steering and small target collisions consistent on slow devices.
      const steps=Math.max(1,Math.ceil(dt*75)),delta=dt/steps;
      for(let k=0;k<steps;k++){
        let dx=0,dy=0;
        for(const key of keys)if(keyMap[key]){dx+=keyMap[key][0];dy+=keyMap[key][1]}
        const mag=Math.hypot(dx,dy);
        let pace=travel*(keys.has('shift')?1.55:1);
        if(mag){dx/=mag;dy/=mag}
        else if(held){
          const gap=dist(held,ship);
          dx=(held.x-ship.x)/Math.max(1,gap);dy=(held.y-ship.y)/Math.max(1,gap);
          pace=Math.min(pace*1.13,gap*9);
        }
        const accel=1-Math.exp(-delta*(mag||held?12:17));
        ship.vx+=(dx*pace-ship.vx)*accel;ship.vy+=(dy*pace-ship.vy)*accel;
        ship.x=clamp(ship.x+ship.vx*delta,20,w-20);
        ship.y=clamp(ship.y+ship.vy*delta,22,h-22);
        if(landed&&dist(landed,ship)>landed.d*.68+25)landed=null;
        if(race){
          const goal=race.order[race.i];
          if(dist(goal,ship)<Math.max(28,goal.d*.59)){
            collect(goal);if(!race)return;
          }
        }else if(!departure){
          let hover=null;
          for(const p of planets){
            if(dist(p,ship)<p.d*.68+22)hover=p;
            if(p!==landed&&dist(p,ship)<Math.max(21,p.d*.43)){dock(p);return}
          }
          if(hover!==near){near=hover;sync()}
        }
      }
    }
    if(Math.hypot(ox-ship.x,oy-ship.y)>.15){
      ship.a=Math.atan2(ship.y-oy,ship.x-ox);
      const prev=trail[trail.length-1];
      if(!smallMotion.matches&&(!prev||dist(prev,ship)>6))trail.push({x:ship.x,y:ship.y,life:1});
    }
    for(const a of trail)a.life-=dt*1.47;
    while(trail.length&&trail[0].life<=0)trail.shift();
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];s.life-=dt*1.4;s.x+=s.dx*dt;s.y+=s.dy*dt;
      if(s.life<=0)sparks.splice(i,1);
    }
    draw(now);
    if(flight||race||keys.size||held||trail.length||sparks.length||Math.abs(ship.vx)+Math.abs(ship.vy)>1)tick=requestAnimationFrame(step);
  }
  function setInput(x,y){held.x=x;held.y=y}
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0||held||(!race&&e.target.closest('.planet')))return;
    held={x:e.clientX,y:e.clientY,id:e.pointerId};
    map.setPointerCapture(e.pointerId);steer();
    if(race)e.preventDefault();
  });
  map.addEventListener('pointermove',e=>{if(e.pointerId===held?.id)setInput(e.clientX,e.clientY)});
  for(const event of ['lostpointercapture','pointerup','pointercancel'])map.addEventListener(event,e=>{
    if(e.pointerId===held?.id){held=null;skipClick=performance.now()+70}
  });
  ui.addEventListener('keydown',e=>{
    if(flying()&&!panel.open&&!reader.open){voyage?.key(e);return}
    if(!panel.open&&!reader.open&&!race&&e.key.toLowerCase()==='m'){showFlight();return}
    if(panel.open||reader.open||e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(keyMap[key]||key==='shift'){keys.add(key);if(keyMap[key]){steer();e.preventDefault()}}
    if(key==='e'&&near&&!race){e.preventDefault();dock(near)}
    if(key==='p'&&race&&!e.repeat){e.preventDefault();pauseRace()}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  function sheet(mode,title){
    voyage?.pause();stop();toast('');popupMode=mode;
    $('.issue').textContent=mode==='album'?visited.length+' / 8':mode==='letter'?'Nº 08　✦':mode==='help'?'VOL. 01':'60 SEC.';
    $('#ticket-title').textContent=title;
    $('.copytext').replaceChildren();$('.publish').replaceChildren();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function paragraph(content){const p=document.createElement('p');p.textContent=content;$('.copytext').append(p)}
  function action(text,fn,primary=false){
    const node=document.createElement('button');node.type='button';node.textContent=text;
    if(primary)node.className='primary';node.onclick=fn;$('.publish').append(node);
  }
  function unsheet(){
    if(!panel.open)return;
    if(popupMode==='pause'&&race){
      race.deadline=performance.now()+race.left;paused=false;
    }
    panel.close();popupMode='';wake();
  }
  function help(){
    sheet('help',t('第一趟星际邮路','Your first delivery'));
    paragraph(failed?t('点击星球直接阅读对应版面。','Choose a planet to open its section.'):t('点击星球启动三维导航。抵达后，走到红色邮筒旁投递并阅读。','Choose a planet to navigate in 3D. Deliver at the red mailbox on arrival.'));
    paragraph(t('在这张星图上，你也可以按住空白处拖动，或用 WASD 操控纸飞机。','On this chart you can also drag on empty space or use WASD to fly the paper plane.'));
    paragraph(t('集齐八枚邮戳，会有一封信等着你。想比速度，可以试试 60 秒挑战。','Collect all eight stamps for a letter. For a race against the clock, try the 60-second challenge.'));
    action(t('查看邮戳册','View passport'),album);
    action(t('继续飞行','Keep flying'),unsheet,true);
  }
  function album(){
    sheet('album',t('我的星球邮戳册','My stamp collection'));
    const shelf=document.createElement('div');shelf.className='passport';
    for(const p of planets){
      const b=document.createElement('button');b.type='button';
      b.innerHTML='<span class="stamp"><img alt=""></span><span></span>';
      b.querySelector('img').src=p.url;b.lastChild.textContent=p.name;
      const yes=visited.includes(p.id);
      b.classList.toggle('stamped',yes);
      b.setAttribute('aria-label',p.name+t(yes?'，已投递':'，待投递',yes?', delivered':', not delivered'));
      b.onclick=()=>{unsheet();flyTo(p)};
      shelf.appendChild(b);
    }
    $('.copytext').append(shelf);
    paragraph(visited.length===8?t('八份报纸都送到了。最后一封信，寄给你。','All eight papers delivered. The last letter is yours.'):
      t('还差 '+(8-visited.length)+' 枚邮戳。点一枚灰色邮戳，飞往下一站。',(8-visited.length)+' more stamps to go. Pick a faded stamp to fly there.'));
    if(best)paragraph(t('最快投递纪录　','Personal best　')+best.toFixed(1)+' s');
    action(t('回到星图','Back to map'),unsheet);
    if(visited.length===8)action(t('拆信','Read letter'),letter,true);
    else action(t('下一站 →','Next stop →'),()=>{unsheet();flyTo(planets.find(p=>!visited.includes(p.id)))},true);
  }
  function letter(){
    sheet('letter',t('寄给送报纸的人','To the person who delivered my paper'));
    const first=byId(visited[0]),last=byId(visited[7]);
    paragraph(t('你从「'+first.zh+'」出发，最后停在了「'+last.zh+'」。很高兴你把每一站都走了一遍。','You started with '+first.en+' and finished at '+last.en+'. I’m glad you made every stop.'));
    paragraph(t('写算法时，我总想找出一条最短路。做这张星图的时候，我却希望你偶尔飞偏一点，去看看本来没打算看的那颗星球。','When I write algorithms, I look for the shortest path. When I drew this map, I hoped you might drift a little and find a planet you never meant to visit.'));
    paragraph(t('谢谢你，愿意花时间认识我。回程的报纸上，给你留了一个空白版面。','Thank you for taking the time to get to know me. I left a page blank for you on the flight home.'));
    paragraph('— William Wang　·　B-1015');
    action(t('邮戳册','Passport'),album);action(t('下载航行明信片','Save postcard'),postcard,true);
  }
  async function postcard(){
    const card=document.createElement('canvas');card.width=1500;card.height=1000;
    const g=card.getContext('2d');
    window.paintWilliamSky(card,0);g.fillStyle='rgba(4,10,29,.33)';g.fillRect(0,0,1500,1000);
    g.strokeStyle='#eccb8c';g.lineWidth=2;g.strokeRect(34,34,1432,932);g.strokeRect(42,42,1416,916);
    g.textAlign='center';g.fillStyle='#f5d89e';g.font='24px Georgia';g.fillText('B - 1 0 1 5     /     A I R    M A I L',750,109);
    g.fillStyle='#fff5da';g.font='88px Nameplate, Georgia';g.fillText('The William Post',750,205);
    await Promise.all(planets.map(p=>p.el.querySelector('img').decode().catch(()=>{})));
    visited.forEach((id,i)=>{
      const p=byId(id),x=268+i%4*322,y=378+Math.floor(i/4)*270;
      g.beginPath();g.arc(x,y,106,0,tau);g.strokeStyle='#e8cc9299';g.setLineDash([3,7]);g.stroke();g.setLineDash([]);
      g.drawImage(p.el.querySelector('img'),x-112,y-112,224,224);
      g.fillStyle='#fff7e6';g.font='25px Georgia,serif';g.fillText('0'+(i+1)+'   '+p.name,x,y+137);
    });
    g.fillStyle='#ffdc9a';g.font='italic 34px Gazette,Georgia,serif';
    g.fillText(t('愿你偶尔绕远，遇见一颗计划外的星球。','May the long way home lead to an unexpected planet.'),750,880);
    g.font='21px Georgia';g.fillText('William Wang     ·     Minhang, Shanghai     ·     8 / 8',750,928);
    const a=document.createElement('a');a.download='B1015-Postcard.png';a.href=card.toDataURL();a.click();
  }
  function briefing(){
    sheet('briefing',t('60 秒，送完八份报纸','Eight deliveries in 60 seconds'));
    paragraph(t('顺着金色虚线，飞进亮着金环的星球。每送达一站，下一颗就会亮起。途中不会打开文章。','Follow the gold line into the marked planet. Each delivery lights up your next stop. Articles stay closed during the race.'));
    paragraph(t('按住地图朝目标拖动，或使用 WASD 和方向键。按住 Shift 可以加速，按 P 暂停。挑战成绩单独记录。','Hold and drag toward a target, or use WASD and the arrow keys. Hold Shift to boost, press P to pause. Race times and reading stamps are tracked separately.'));
    if(best)paragraph(t('个人最佳　','Personal best　')+best.toFixed(1)+' s');
    action(t('返回星图','Back to map'),unsheet);
    action(t('开始计时','Start race'),startRace,true);
  }
  function startRace(){
    unsheet();release();setHome();paused=false;
    // Same eight-stop course for comparable times.
    race={i:0,deadline:performance.now()+60000,order:[1,4,6,0,3,7,5,2].map(i=>planets[i])};
    $('.timer').textContent='60.0';sync();$('.pause').focus({preventScroll:true});wake();
  }
  function pauseRace(){
    if(!race||paused||panel.open)return;
    paused=true;race.left=Math.max(0,race.deadline-performance.now());
    sheet('pause',t('航程暂停','Flight paused'));
    paragraph(t('已送达 '+race.i+' / 8　·　剩余 '+(race.left/1000).toFixed(1)+' 秒',race.i+' / 8 delivered · '+(race.left/1000).toFixed(1)+'s left'));
    action(t('退出挑战','End challenge'),()=>{race=null;paused=false;unsheet();setHome();sync();wake()});
    action(t('继续飞行','Resume'),unsheet,true);
  }
  function finishRace(win){
    const total=Math.max(0.1,Math.min(60,60-(race.deadline-performance.now())/1000));
    const count=race.i,record=win&&(!best||total<best);
    if(record){best=total;save()}
    race=null;paused=false;setHome();sync();draw(performance.now());
    sheet('score',win?t('投递完成！','All papers delivered!'):t('时间到','Time’s up'));
    if(win){
      paragraph(t('八份报纸全部送达，用时 '+total.toFixed(1)+' 秒。','All eight delivered in '+total.toFixed(1)+' seconds.'));
      paragraph(record?t('刷新了你的最快纪录。','A new personal best!'):t('最快纪录　','Personal best　')+best.toFixed(1)+' s');
    }else paragraph(t('这一趟完成了 '+count+' / 8 站。下次试着提前一点转向。',count+' of 8 deliveries made. Try turning a little earlier next time.'));
    action(t('自由飞行','Free flight'),unsheet);action(t('再飞一次','Race again'),startRace,true);
  }
  function open(showPrince=false){
    if(ui.open||reader.open||document.querySelector('dialog[open]'))return;
    portraitWanted=showPrince===true||location.hash==='#prince';
    localize();ui.showModal();document.documentElement.classList.add('in-flight');
    release();setHome();resize();setHome();sync();draw(performance.now());
    map.setAttribute('tabindex','-1');map.focus({preventScroll:true});if(!failed)showFlight()
  }
  function close(){
    portraitWanted=false;
    if(panel.open)panel.close();
    voyage?.pause();ui.classList.remove('pilot');stop();race=null;paused=false;near=null;flight=null;landed=null;wanted=null;lastStop=null;toast('');
    ui.close();document.documentElement.classList.remove('in-flight');
    start.focus({preventScroll:true});
  }
  function returned(){
    if(!ui.open||reader.open)return;
    release();if(!flying())map.focus({preventScroll:true});
    const next=wanted;wanted=null;
    if(next==='letter'){letter();return}
    if(next==='stamp')toast(t('已盖章 · '+lastStop.name+'　'+visited.length+'/8',lastStop.name+'　·　Stamp '+visited.length+'/8'));
    wake();
  }
  reader.addEventListener('close',returned);
  reader.addEventListener('cancel',()=>{if(ui.open)release()});
  ui.addEventListener('cancel',e=>{
    if(e.target!==ui)return;e.preventDefault();
    if(flying()){if(voyage)voyage.escape();else close();return}
    if(race)pauseRace();else if(!failed)showFlight();else close();
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();unsheet()});
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)unsheet();
  });
  $('.dismiss').onclick=unsheet;$('.play').onclick=briefing;$('.pause').onclick=$('.abort').onclick=pauseRace;
  $('.help').onclick=help;$('.home').onclick=close;$('.book').onclick=album;
  $('.lang').onclick=()=>{document.getElementById('lang').click();localize();resize()};
  $('.return-star').onclick=()=>{close();window.openWilliamPlanet()};
  start.onclick=()=>open();window.openAirMail=()=>open();
  window.openAirMailPortrait=()=>open(true);
  window.addEventListener('blur',()=>{release();voyage?.release();if(race)pauseRace()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){voyage?.pause();stop();if(race)pauseRace()}else wake()});
  let pending=0;
  if(document.fonts)document.fonts.ready.then(()=>{if(ui.open&&departure&&!race&&!flying())resize()});
  window.addEventListener('resize',()=>{
    if(!ui.open)return;if(flying()){voyage?.resize();return}cancelAnimationFrame(pending);pending=requestAnimationFrame(resize);
  });
  if(location.hash==='#star-mail'||location.hash==='#prince'||(!location.hash&&document.documentElement.hasAttribute('data-launch-mail')))open();
})();

