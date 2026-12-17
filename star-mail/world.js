'use strict';
// B-1015. All objects live in 3D, with a separate camera layer for the sky.
window.buildWilliamWorld = function({T,canvas,model,use,setTip}){
  const PI=Math.PI, tau=2*PI, sin=Math.sin,cos=Math.cos;
  const V=(x,y,z)=>new T.Vector3(x,y,z), C=col=>new T.Color(col);
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  let seed=1015;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,3,-3,.01,80);
  camera.position.z=14;
  const materials=new Map();
  function paint(c,props={}){
    if(typeof c!=='string')return c;
    const id=c+JSON.stringify(props);
    if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color:c,roughness:.78,...props}));
    return materials.get(id);
  }
  const flat=(c,props={})=>new T.MeshBasicMaterial({color:c,...props});
  const metal=c=>paint(c,{metalness:.44,roughness:.38});
  const brass=metal('#e4ab57'),gilt=metal('#ffd189'),iron=metal('#39404b'),mahogany=paint('#80432c');
  function group(parent,x=0,y=0,z=0,key){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);if(key)g.userData.action=key;return g;
  }
  function mesh(parent,geometry,material,x=0,y=0,z=0,shadow=true){
    const o=new T.Mesh(geometry,paint(material));parent.add(o);o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=shadow;return o;
  }
  const unitSphere=new T.SphereGeometry(1,24,16), cube=new T.BoxGeometry(1,1,1);
  function oval(p,x,y,z,a,b,c,col,shadow=true){
    const o=mesh(p,unitSphere,col,x,y,z,shadow);o.scale.set(a,b,c);return o;
  }
  function box(p,x,y,z,a,b,c,col){
    const o=mesh(p,cube,col,x,y,z);o.scale.set(a,b,c);return o;
  }
  const up=V(0,1,0);
  function rod(p,start,end,r,col,rt=r,n=12){
    const a=V(...start),b=V(...end),v=b.clone().sub(a);
    const o=mesh(p,new T.CylinderGeometry(rt,r,v.length(),n),col);
    o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(up,v.normalize());return o;
  }
  function wire(p,pts,r,col){
    return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),18,r,7,false),col,0,0,0,false);
  }
  const hub=group(scene), earth=group(hub), R=1.52;
  function radius(x,y,z){
    const strength=clamp((.94-y)*2.4,0,1);
    return R+strength*(.055*sin(7*x+2*z)*cos(9*z-5*y)+.027*sin(17*y+3*x)*sin(9*x+17*z)+.014*cos(36*x+21*z-6*y));
  }
  const ground=new T.IcosahedronGeometry(1,21), pos=ground.getAttribute('position'), colors=[];
  const landPalette=['#143352','#22556b','#307979','#499282','#819f61','#b5b86b','#d5c281'].map(C);
  function region(x,y,z){
    return y+.088*sin(7*x+3*z)+.069*sin(15*z+9*y)+.044*cos(17*x-3*z);
  }
  for(let i=0;i<pos.count;i+=3){
    const center=V(0,0,0);
    for(let j=0;j<3;j++){
      const v=V().fromBufferAttribute(pos,i+j);center.add(v);
      v.multiplyScalar(radius(v.x,v.y,v.z));pos.setXYZ(i+j,v.x,v.y,v.z);
    }
    const {x,y,z}=center.multiplyScalar(1/3);
    const f=clamp((region(x,y,z)+.57)*3.76+(rnd()-.5)*.55,.01,5.98);
    const k=Math.floor(f);
    const col=landPalette[k].clone().lerp(landPalette[k+1],f-k).multiplyScalar(.82+.29*rnd());
    for(let j=0;j<3;j++)colors.push(col.r,col.g,col.b);
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
  const core=mesh(earth,ground,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  core.userData.block=true;
  // Instanced rock outcrops, tufts, flowers and tiny mineral flecks.
  const scatter=[],daisies=[],grass=[],specs=[];
  const scratch=new T.Object3D();
  function add(batch,point,normal,a,b,c,col,roll=0){
    scratch.position.copy(point);scratch.quaternion.setFromUnitVectors(up,normal);
    scratch.rotateY(roll);scratch.scale.set(a,b,c);scratch.updateMatrix();
    batch.push([scratch.matrix.clone(),C(col)]);
  }
  function batch(parts,shape,material,shadow=false){
    const o=new T.InstancedMesh(shape,material,parts.length);
    parts.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});
    o.castShadow=shadow;o.receiveShadow=true;earth.add(o);
  }
  const pick=arr=>arr[Math.floor(rnd()*arr.length)];
  function randomNormal(y){
    const a=tau*rnd(),r=Math.sqrt(1-y*y);return V(cos(a)*r,y,sin(a)*r);
  }
  for(let i=0;i<530;i++){
    const n=randomNormal(-1+1.9*rnd()),{x,y,z}=n,h=region(x,y,z);
    const size=(.018+Math.pow(rnd(),3)*.11)*(y>.48?.66:1);
    const color=pick(h>.55?['#dbb874','#9d864e','#898e52','#e5d2a0']:h>.09?
      ['#497f62','#488d80','#346c66','#216464']:['#1e434f','#253650','#2c5471','#376275']);
    const p=n.clone().multiplyScalar(radius(x,y,z)-.009);
    add(scatter,p,n,size,size*(.46+rnd()*.66),size*1.23,color,tau*rnd());
  }
  for(let i=0;i<560;i++){
    const n=randomNormal(.42+.575*rnd()),{x,y,z}=n;
    if(region(x,y,z)<.5 || (Math.abs(x)<.4&&Math.abs(z)<.28))continue;
    const point=n.clone().multiplyScalar(radius(x,y,z)-.03);
    for(let j=0;j<4;j++){
      const p=point.clone().add(V((rnd()-.5)*.075,0,(rnd()-.5)*.075));
      const v=n.clone().add(V((rnd()-.5)*.72,.04,(rnd()-.5)*.72)).normalize();
      const len=.05+.09*rnd();
      add(grass,p.clone().addScaledVector(v,len/2),v,.012,len,.009,
        pick(['#7b993e','#90ac50','#bebd51','#dacf70','#557e43']),rnd()*tau);
    }
    if(rnd()<.36){
      const top=point.clone().addScaledVector(n,.108);
      const color=pick(['#fff7df','#ffbe43','#ffedcd','#faf3c7','#f78655','#ffd750']);
      const a=.009+.013*rnd();
      add(daisies,top,n,a,a*.91,a,color);
      for(let k=0;k<4;k++){
        const dir=V(Math.sin(k*PI/2),0,Math.cos(k*PI/2)).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,n));
        add(daisies,top.clone().addScaledVector(dir,a*.97),n,a*.78,a*.5,a*.78,color);
      }
    }
  }
  for(let i=0;i<220;i++){
    const n=randomNormal(-1+1.36*rnd()),p=n.clone().multiplyScalar(radius(n.x,n.y,n.z)+.012);
    const r=.002+rnd()**4*.011;
    add(specs,p,n,r,r*.9,r,pick(['#bbf2db','#ffcf77','#d78d52','#5eb5c1']));
  }
  const gem=new T.IcosahedronGeometry(1,0);
  batch(scatter,gem,paint('#ffffff',{flatShading:true}),true);
  batch(grass,new T.ConeGeometry(1,1,4),paint('#ffffff',{side:T.DoubleSide}));
  batch(daisies,gem,paint('#ffffff'));
  batch(specs,new T.OctahedronGeometry(1),flat('#ffffff'));
  // Set the existing PAPIER sculpture on the north cap.
  const visitor=window.createVisitor(T,model);
  visitor.scale.setScalar(1.57);visitor.position.set(-.22,1.485,.13);
  visitor.rotation.y=.12;visitor.rotation.x=-.07;
  visitor.receiveShadow=false;visitor.material.color.setRGB(1.22,1.19,1.13);
  visitor.userData.action='visitor';earth.add(visitor);
  function place(x,z,id,lean=1){
    const y=Math.sqrt(R*R-x*x-z*z),n=V(x,y,z).normalize();
    const g=group(earth,0,0,0,id);g.position.copy(n).multiplyScalar(radius(n.x,n.y,n.z)-.03);
    g.quaternion.setFromUnitVectors(up,n.clone().lerp(up,1-lean).normalize());return g;
  }
  // A copper-footed cloche and a rose with individually curved, layered petals.
  const rose=place(.415,.275,'rose',.36);
  const base=(y,r,h,m)=>rod(rose,[0,y,0],[0,y+h,0],r,m,r,48);
  base(-.044,.229,.09,mahogany);base(.042,.246,.031,brass);base(.071,.219,.025,'#5d4531');
  base(.095,.232,.019,gilt);
  wire(rose,[[0,.106,0],[.022,.26,.015],[-.018,.445,.012],[0,.606,0]],.012,'#355921');
  for(let i=0;i<5;i++){
    const sign=i%2===0?1:-1;
    const leaf=oval(rose,sign*(i<3?.069:.041),.245+i*.061,.012,.086,.029,.021,i%2?'#538f39':'#70a03f');
    leaf.rotation.z=sign*(.43+.15*i);leaf.rotation.x=.46;
  }
  const bloom=group(rose,0,.635,.006);bloom.rotation.x=.35;bloom.rotation.z=.15;
  const petalMat=['#ae0b22','#ed1636','#fd2840','#e20b2d','#f85358'];
  for(let layer=0;layer<4;layer++){
    const n=[8,7,5,4][layer];
    for(let i=0;i<n;i++){
      const a=(i/n+.064*layer)*tau;
      const vertices=[],ind=[];
      for(let j=0;j<=9;j++)for(let k=0;k<=10;k++){
        const t=j/9,s=k/5-1;
        const b=a+s*(.23+.39*Math.sin(t*2.15))+.19*t;
        const rr=.014+t*(.116-layer*.027)+.017*sin(PI*t)+.018*t**6;
        const yy=t*(.186+layer*.013)-.08-.044*s*s*t+.009*sin(3*s+i)*t;
        vertices.push(rr*sin(b),yy,rr*cos(b));
        if(k&&j){const p=j*11+k;ind.push(p-12,p-11,p,p,p-1,p-12)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(ind);geo.computeVertexNormals();
      mesh(bloom,geo,paint(petalMat[(i+layer)%5],{side:T.DoubleSide,emissive:'#560611'}));
    }
  }
  oval(bloom,0,.05,0,.047,.088,.046,'#ed1c39');
  const glassPts=[new T.Vector2(.218,.104),new T.Vector2(.218,.665)];
  for(let j=1;j<=18;j++)glassPts.push(new T.Vector2(.218*cos(j*PI/36),.665+.218*sin(j*PI/36)));
  const glaze=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec3 N;void main(){N=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 N;void main(){float a=.036+.61*pow(1.-abs(normalize(N).z),2.5);gl_FragColor=vec4(.77,.94,1.,a);}'
  });
  const glass=mesh(rose,new T.LatheGeometry(glassPts,48),glaze,0,0,0,false);glass.renderOrder=5;
  const glimmer=flat('#fffcdf',{transparent:true,opacity:.88,depthWrite:false});
  wire(rose,[[-.081,.862,.052],[-.147,.799,.09],[-.182,.689,.12],[-.185,.466,.119]],.007,glimmer);
  wire(rose,[[.198,.161,.102],[.198,.244,.102],[.198,.358,.102]],.004,glimmer);
  oval(rose,0,.905,0,.044,.046,.044,gilt);
  const haloLight=new T.PointLight('#ff8642',.115,1.4);haloLight.position.set(.1,.64,.22);rose.add(haloLight);
  // Slatted reading bench.
  const bench=place(-1.045,.285,'bench',.82);bench.rotateY(.27);
  for(const dx of [-.31,.31]){
    for(const dz of [-.12,.12])rod(bench,[dx,-.115,dz*1.12],[dx,.24,dz],.026,iron);
    box(bench,dx,.206,0,.052,.043,.35,iron);
    rod(bench,[dx,.21,-.13],[dx,.575,-.176],.021,iron);
    wire(bench,[[dx,.21,.13],[dx,.343,.124],[dx,.362,0],[dx,.364,-.15]],.019,brass);
  }
  for(let j=0;j<4;j++)box(bench,0,.244,j*.085-.127,.78,.046,.076,j%2?'#b95c2e':'#c97537');
  for(let j=0;j<3;j++){
    box(bench,0,.345+j*.098,-.128-.012*j,.79,.084,.044,j%2?'#d58947':'#b85b30').rotation.x=-.12;
    for(const dx of [-.312,.312])oval(bench,dx,.345+j*.098,-.104-.012*j,.012,.012,.008,gilt);
  }
  const scope=place(1.12,-.015,'lens',.78);scope.rotateY(-.16);
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    rod(scope,[.238*cos(a),-.09,.238*sin(a)],[0,.503,0],.021,mahogany,.033);
    rod(scope,[.215*cos(a),.012,.215*sin(a)],[.186*cos(a),.086,.186*sin(a)],.024,brass);
  }
  oval(scope,0,.513,0,.078,.078,.078,iron);
  const tube=group(scope,0,.6,0);tube.rotation.z=-.61;
  const lens=(a,b,r,c,r2=r)=>rod(tube,[0,a,0],[0,b,0],r,c,r2,32);
  lens(-.34,.32,.065,'#24374c',.097);lens(-.36,-.267,.073,brass);
  lens(-.42,-.357,.039,iron);lens(-.448,-.42,.051,brass);
  lens(.22,.321,.104,gilt);lens(.321,.34,.11,iron);lens(.34,.35,.092,metal('#6dc6d6'));
  for(let i of [-.17,.06,.166])lens(i,i+.018,.088+i*.05,brass);
  // The return ticket is an actual bent, double-sided miniature of the front page.
  const paper=group(scene,0,0,0,'paper');
  const print=document.createElement('canvas'); print.width=640;print.height=500;
  const ctx=print.getContext('2d');
  ctx.fillStyle='#fff6db';ctx.fillRect(0,0,640,500);
  ctx.fillStyle='#291f18';ctx.font='76px Nameplate, Georgia';ctx.textAlign='center';
  ctx.fillText('The William Post',320,89,600);
  ctx.fillRect(19,110,602,6);ctx.fillRect(19,122,602,3);
  for(let i=0;i<3;i++){
    for(let j=0;j<24;j++){
      ctx.fillStyle=j<2&&i===0?'#962b20':'#332a24';
      ctx.fillRect(24+i*204,144+j*14,180*(.73+.27*rnd()),j<2?10:5);
    }
  }
  ctx.save();ctx.beginPath();ctx.rect(226,144,182,237);ctx.clip();
  const picture=document.querySelector('.photo img');
  if(picture.naturalWidth)ctx.drawImage(picture,197,144,240,240);
  ctx.restore();
  const newsTexture=new T.CanvasTexture(print);newsTexture.colorSpace=T.SRGBColorSpace;
  const news=new T.PlaneGeometry(1,.78,32,12),uvp=news.getAttribute('position');
  for(let i=0;i<uvp.count;i++){
    const x=uvp.getX(i),y=uvp.getY(i);
    uvp.setZ(i,-Math.abs(x)*.39+.07*cos(y*4)+.03*sin(9*x));
    uvp.setY(i,y+.045*sin(7*x));
  }
  news.computeVertexNormals();
  mesh(paper,news,flat('#fffffa',{map:newsTexture,side:T.DoubleSide}),0,0,0,false);
  paper.rotation.set(-.22,-.42,.22);
  // Ring bands are separated in space so Saturn occults the far side naturally.
  const saturn=group(scene,0,0,0,'saturn');
  saturn.rotation.z=.33;saturn.rotation.x=.27;
  const stripes=document.createElement('canvas');stripes.width=4;stripes.height=512;
  const pen=stripes.getContext('2d');
  for(let i=0;i<512;i++){
    const y=i/512;
    const hue=32+7*sin(y*47);
    const k=57+20*sin(PI*y)+5*sin(y*62)+2*sin(y*203)+4*rnd();
    pen.fillStyle='hsl('+hue+', 58%, '+k+'%)';pen.fillRect(0,i,4,1);
  }
  const atlas=new T.CanvasTexture(stripes);atlas.colorSpace=T.SRGBColorSpace;
  const globe=mesh(saturn,new T.SphereGeometry(1,64,42),new T.MeshLambertMaterial({map:atlas,color:'#d8bb98'}),0,0,0,false);
  globe.scale.y=.917;
  const rings=[[1.16,1.42,.25],[1.43,1.535,.58],[1.545,1.835,.88],[1.84,1.914,.69],[1.927,1.957,.7],[2.02,2.17,.58],[2.175,2.25,.37],[2.27,2.293,.76]];
  for(let [a,b,o] of rings){
    const ring=mesh(saturn,new T.RingGeometry(a,b,168),flat('#ffe4ba',{side:T.DoubleSide,transparent:true,opacity:o}),0,0,0,false);
    ring.rotation.x=PI/2;
  }
  const fill=new T.HemisphereLight('#ffedcd','#618dde',1.46);scene.add(fill);
  const sun=new T.DirectionalLight('#ffdfaf',2.32);sun.position.set(-4,6,4.5);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-3.6,right:3.6,bottom:-3.6,top:3.6,near:.3,far:18});
  sun.shadow.normalBias=.009;sun.shadow.bias=-.00018;scene.add(sun);
  const rim=new T.DirectionalLight('#a0caff',3.35);rim.position.set(1,2,-5);scene.add(rim);
  const right=new T.DirectionalLight('#ffefe6',1.02);right.position.set(3,.55,6);scene.add(right);
  let pitch=.202,yaw=0,zoom=1,observing=false,active=false,w=1,h=1,frame=0;
  const ray=new T.Raycaster(),point=new T.Vector2();
  function render(){
    frame=0;
    if(!active)return;
    earth.rotation.set(pitch,yaw,0,'XYZ');
    renderer.shadowMap.needsUpdate=!observing;
    renderer.render(scene,camera);
  }
  function refresh(){if(active&&!frame)frame=requestAnimationFrame(render)}
  function layout(){
    const tall=w/h<.83,short=h<520;
    const size=Math.max(short?6.35:w<=900?6.34:5.94, (tall?4.25:4.96)*h/w);
    const span=size*w/h;
    Object.assign(camera,{left:-span/2,right:span/2,top:size/2,bottom:-size/2});
    camera.updateProjectionMatrix();
    // Zoom towards the north cap, keeping the pair in view even at maximum zoom.
    const offset=tall?-size*.006:(w<=900?.22:.1);
    const focus=Math.max(0,zoom-1)*Math.max(0,Math.cos(pitch))*2.77;
    hub.position.y=offset-.66-focus;hub.scale.setScalar(zoom);
    hub.visible=paper.visible=!observing;
    if(observing){
      saturn.position.set(0,0,0);saturn.scale.setScalar(Math.min(size*.215,span*.215));
    }else{
      saturn.position.set(span*(tall?.305:.321),size*(tall?.29:.263),-4);
      saturn.scale.setScalar(Math.min(.285,span*.052));
      paper.position.set(span*(tall?-.36:-.317),size*(tall?-.24:-.14),4.85);
      paper.scale.setScalar(Math.min(.69,span*.135));
    }
    refresh();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(2700000/(w*h))));
    renderer.setSize(w,h,false);layout();
  }
  function light(i){
    sun.color.set(['#ffdfaf','#ffbc77','#ffa37b','#ffcd99'][i]);
    rim.color.set(['#a0caff','#ffc175','#ff8d9e','#a0dfcb'][i]);
    fill.color.set(['#ffedcd','#fff0e3','#ffebfb','#fff2cc'][i]);
    refresh();
  }
  function hit(x,y){
    const r=canvas.getBoundingClientRect();
    point.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
    ray.setFromCamera(point,camera);
    // Ignore foliage and other decorative instances when picking.
    const objects=[visitor,core,rose,bench,scope,paper,saturn];
    const intersections=ray.intersectObjects(objects,true);
    for(const {object} of intersections){
      if(object.userData.block)return;
      let p=object;while(p){if(p.userData.action)return p.userData.action;p=p.parent}
    }
  }
  function touchTarget(x,y){
    // Small props like the brass telescope are thinner than a fingertip.
    // Probe outward in screen space while respecting the opaque planet.
    for(const r of [0,8,16,22]){
      for(let i=0;i<(r?8:1);i++){
        const id=hit(x+r*cos(i*PI/4),y+r*sin(i*PI/4));
        if(id)return id;
      }
    }
  }
  const pointers=new Map();let moved=false,start=[0,0],hoverFrame=0;
  const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  const rotate=(dx,dy)=>{yaw=(yaw+dx)%tau;pitch=clamp(pitch+dy,-1.04,1.55);layout()};
  function magnify(f){zoom=clamp(zoom*f,.68,1.86);layout()}
  function cancelHover(){cancelAnimationFrame(hoverFrame);setTip(null);canvas.style.cursor=''}
  canvas.addEventListener('pointerdown',e=>{
    if(!active||observing||e.button!==0)return;
    cancelHover();pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);
    start=[e.clientX,e.clientY];moved=pointers.size>1;
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||observing)return;
    if(!pointers.has(e.pointerId)){
      if(e.pointerType!=='mouse'||pointers.size)return;
      cancelAnimationFrame(hoverFrame);
      hoverFrame=requestAnimationFrame(()=>{
        const key=hit(e.clientX,e.clientY);
        canvas.style.cursor=key?'pointer':'grab';setTip(key,e.clientX,e.clientY);
      });
      return;
    }
    const prev=pointers.get(e.pointerId),p=[e.clientX,e.clientY],gap=pointers.size===2?distance():0;
    pointers.set(e.pointerId,p);
    if(pointers.size>1){if(gap>3)magnify(distance()/gap);return}
    if(Math.hypot(start[0]-p[0],start[1]-p[1])>5)moved=true;
    if(moved){const f=4.6/Math.min(w,h);rotate((p[0]-prev[0])*f,(p[1]-prev[1])*f)}
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointers.delete(e.pointerId)||observing)return;
    if(!pointers.size&&!moved){
      const pick=e.pointerType==='mouse'?hit:touchTarget;
      const id=pick(e.clientX,e.clientY);if(id)use(id);
    }
  });
  for(const key of ['lostpointercapture','pointercancel'])canvas.addEventListener(key,e=>pointers.delete(e.pointerId));
  canvas.addEventListener('pointerleave',cancelHover);
  canvas.addEventListener('wheel',e=>{
    if(!active||observing||e.ctrlKey)return;
    e.preventDefault();cancelHover();magnify(Math.exp(-.0013*clamp(e.deltaY,-200,200)));
  },{passive:false});
  return {
    light,resize,rotate,zoom:magnify,
    reset(){yaw=0;pitch=.202;zoom=1;layout()},
    scope(on){observing=on;cancelHover();layout()},
    resume(){active=true;resize()},
    pause(){active=false;cancelHover();pointers.clear();cancelAnimationFrame(frame);frame=0}
  };
};
