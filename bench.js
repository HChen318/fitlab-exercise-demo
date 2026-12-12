// All dimensions are in metres. X points towards the feet, Y is up, Z follows the bar.
function startBench(viewer) {
  const T = THREE;
  const canvas = viewer.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,15);
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const pi = Math.PI;
  const group = (parent=scene) => {
    const g = new T.Group();
    parent.add(g);
    return g;
  };
  const paint = (color, roughness=.55, metalness=.08) =>
    new T.MeshStandardMaterial({color, roughness, metalness});
  const rubber = paint(0x17191d);
  const trim = paint(0x484e57);
  const metal = paint(0x9fa9b5,.33,.58);
  const steel = paint(0xe4eaf0,.27,.55);
  const lime = paint(0xb4ef36,.48);
  lime.emissive.setHex(0x253500);
  const cube = new T.BoxGeometry();
  function mesh(parent, geometry, material, x=0,y=0,z=0) {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function box(p,m,x,y,z,a,b,c){
    const o=mesh(p,cube,m,x,y,z);
    o.scale.set(a,b,c);
    return o;
  }
  function disc(p,m,z,r,d,x=0,y=0){
    const o=mesh(p,new T.CylinderGeometry(r,r,d,64),m,x,y,z);
    o.rotation.x=pi/2;
    return o;
  }
  function ring(p,m,z,r,t) {
    return mesh(p,new T.TorusGeometry(r,t,10,64),m,0,0,z);
  }
  // Smooth elliptical cross-sections along a local bone. Each ring specifies
  // distance, two radii, and optional offsets to sculpt the silhouette.
  function form(parent, mat, sections) {
    const knots = sections.map(([d,a,b,x=0,z=0]) => [d,a,b,x,z]);
    const samples = [];
    for(let i=0;i<knots.length-1;i++){
      const a=knots[Math.max(i-1,0)], b=knots[i], c=knots[i+1], d=knots[Math.min(i+2,knots.length-1)];
      for(let s=0;s<4;s++){
        const t=s/4;
        samples.push(b.map((v,k)=>k===0 ? v+(c[0]-v)*t : .5*(2*v+(c[k]-a[k])*t+
          (2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
      }
    }
    samples.push(knots.at(-1));
    const position=[], indices=[], n=36;
    samples.forEach(([y,rx,rz,dx,dz],j)=>{
      for(let i=0;i<n;i++) {
        const t=i*2*pi/n;
        position.push(dx+rx*Math.cos(t),y,dz+rz*Math.sin(t));
        if(j){
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
          indices.push(a,a+n,b,b,a+n,b+n);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(parent,geo,mat);
  }
  const light=(color,intensity,x,y,z)=>{
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);
    scene.add(l);
    return l;
  };
  scene.add(new T.HemisphereLight(0xe2edff,0x6d7585,.97));
  const key=light(0xfff5e2,2.45,-1,4,2);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.32,right:1.32,bottom:-1.4,top:1.4,near:1,far:7});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00025;
  key.shadow.normalBias=.005;
  light(0xbfd6ff,3.35,2,1,-3);
  light(0xffffff,.55,1,0,3);

  // Soft contact shadows and a fading floor grid.
  function texture(draw) {
    const map=document.createElement('canvas');
    map.width=map.height=512;
    draw(map.getContext('2d'));
    return new T.CanvasTexture(map);
  }
  const shade=texture(ctx=>{
    const g=ctx.createRadialGradient(256,256,0,256,256,256);
    g.addColorStop(0,'#000e');g.addColorStop(.53,'#0007');g.addColorStop(1,'#0000');
    ctx.fillStyle=g;ctx.fillRect(0,0,512,512);
  });
  function floor(map,w,h,x,z,opacity) {
    const surface=mesh(scene,new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}),x,0,z);
    surface.rotation.x=-pi/2;
  }
  floor(texture(ctx=>{
    ctx.strokeStyle='#bcd5e3';ctx.lineWidth=.65;
    for(let i=0;i<=512;i+=32) {
      ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.moveTo(i,0);ctx.lineTo(i,512);
    }
    ctx.stroke();
    ctx.globalCompositeOperation='destination-in';
    const g=ctx.createRadialGradient(256,256,48,256,256,248);
    g.addColorStop(0,'white');g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(0,0,512,512);
  }),4.8,4.8,0,0,.19);
  floor(shade,2.55,1.28,-.06,0,.83);

  // Flat bench with a piped cushion, cross feet and bolted braces.
  box(scene,trim,-.21,.31,0,1.04,.067,.076);
  for(const x of [-.65,.23]){
    floor(shade,.4,.93,x,0,.88);
    box(scene,rubber,x,.035,0,.075,.066,.55);
    box(scene,trim,x,.21,0,.072,.32,.072);
    box(scene,rubber,x,.365,0,.16,.035,.25);
    for(const s of [-1,1]){
      box(scene,rubber,x,.034,s*.26,.086,.068,.061);
      disc(scene,metal,s*.038,.012,.006,x,.29);
    }
  }
  const cushion=group();
  cushion.position.set(-.225,.403,0);
  cushion.rotation.z=-pi/2;
  form(cushion,rubber,[[-.603,0,0],[-.601,.029,.111],[-.593,.039,.139],[-.565,.04,.143],[.565,.04,.143],[.593,.039,.139],[.601,.029,.111],[.603,0,0]]);
  for(const s of [-1,1]) box(scene,trim,-.225,.40,s*.144,1.14,.004,.002);

  for(const s of [-1,1])floor(shade,.53,.24,.56,s*.31,.91);
  const bar=group();
  disc(bar,steel,0,.015,1.94);
  for(const s of [-1,1]) {
    for(const z of [.32,.47]) disc(bar,trim,s*z,.0153,.008);
    disc(bar,metal,s*.8,.026,.34);
    disc(bar,steel,s*.637,.042,.03);
    disc(bar,rubber,s*.701,.199,.088);
    disc(bar,trim,s*.701,.181,.092);
    disc(bar,rubber,s*.701,.154,.094);
    disc(bar,metal,s*.701,.062,.104);
    disc(bar,rubber,s*.701,.042,.108);
    for(const z of [.655,.747]){
      ring(bar,trim,s*z,.192,.006);
      ring(bar,lime,s*z,.165,.0038);
      ring(bar,trim,s*z,.133,.004);
    }
    disc(bar,metal,s*.777,.045,.037);
    disc(bar,lime,s*.783,.046,.009);
    disc(bar,trim,s*.971,.019,.003);
    for(let i=0;i<13;i++)disc(bar,trim,s*(.817+i*.011),.0263,.0015);

  }
  // Baked IK mesh: indexed triangles, UVs, seam groups and sparse poses.
  // Fixed topology keeps the face, clothes and bent joints continuous.
  const bytes=Uint8Array.from(atob(athleteData),v=>v.charCodeAt(0)).buffer;
  const [count,indices,moving,frames]=new Uint32Array(bytes,0,4);
  let offset=16;
  function read(size,Type=Uint16Array){
    const values=new Type(bytes,offset,size);
    offset+=values.byteLength;
    return values;
  }
  const body=new T.BufferGeometry();
  body.setIndex(new T.BufferAttribute(read(indices),1));
  body.setAttribute('uv',new T.BufferAttribute(read(count*2),2,true));
  const welded=read(count);
  const changed=read(moving);
  const rest=read(count*3,Int16Array);
  const positions=Float32Array.from(rest,n=>n/16000);
  body.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  const keys=[new Int16Array(moving*3)];
  for(let i=0;i<moving;i++)for(let j=0;j<3;j++) keys[0][i*3+j]=rest[changed[i]*3+j];
  for(let i=1;i<frames;i++) keys.push(read(moving*3,Int16Array));
  body.setAttribute('color',new T.BufferAttribute(read(count*3,Uint8Array),3,true));
  const textureMap=new T.TextureLoader().load(athleteTexture,()=>{dirty=true;});
  textureMap.colorSpace=T.SRGBColorSpace;
  textureMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const skin=new T.MeshStandardMaterial({map:textureMap,roughness:.66,vertexColors:true});
  const athlete=mesh(scene,body,skin);
  athlete.frustumCulled=false;
  scene.traverse(obj=>{
    if(obj.isMesh && !obj.material.transparent) obj.castShadow=obj.receiveShadow=true;
  });
  mesh(scene,new T.PlaneGeometry(4,4),new T.ShadowMaterial({opacity:.31})).rotation.x=-pi/2;
  scene.children.at(-1).receiveShadow=true;
  const sums=new Float32Array(count*3);
  function pose(t) {
    const u = Math.min(1,Math.max(0,t<.55?t/.51:(.95-t)/.40));
    const depth = (1-Math.cos(pi*u))/2;
    bar.position.set(-.424+.143*depth**1.35,1.134-.386*depth,0);
    const sample=depth*(frames-1), lo=Math.min(frames-2,Math.floor(sample)), blend=sample-lo;
    const a=keys[lo],b=keys[lo+1];
    for(let i=0;i<moving;i++){
      for(let j=0;j<3;j++){
        const k=i*3+j;
        positions[changed[i]*3+j]=(a[k]+blend*(b[k]-a[k]))/16000;
      }
    }
    body.attributes.position.needsUpdate=true;
    body.computeVertexNormals();
    // Average across UV seams, otherwise specular light reveals the texture islands.
    sums.fill(0);
    const normals=body.attributes.normal.array;
    for(let i=0;i<count;i++){
      const k=welded[i]*3;
      for(let j=0;j<3;j++) sums[k+j]+=normals[i*3+j];
    }
    for(let i=0;i<count;i++){
      const k=welded[i]*3;
      for(let j=0;j<3;j++) normals[i*3+j]=sums[k+j];
    }
    body.normalizeNormals();
  }
  const play=viewer.querySelector('#play');
  const timeline=viewer.querySelector('#progress');
  const phase=viewer.querySelector('#phase');
  const speed=viewer.querySelector('#speed');
  const reset=viewer.querySelector('#resetView');
  const initial={yaw:-1.04,pitch:.49};
  let {yaw,pitch}=initial;
  let time=0,rate=1,playing=true;
  let frame=0,previous=0,dirty=true;
  const focus=V(-.11,.621,0);
  function aim() {
    const ratio=canvas.clientWidth/canvas.clientHeight;
    const extent=.31*Math.sin(yaw)+.97*Math.abs(Math.cos(yaw));
    const height=Math.max(1.86,2*Math.sin(pitch)*1.16,2*(.56*Math.cos(pitch)+extent*Math.sin(pitch)+.17));
    const width=Math.max(2.32,ratio*height);
    camera.left=-width/2;
    camera.right=width/2;
    camera.top=width/ratio/2;
    camera.bottom=-camera.top;
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      .multiplyScalar(4).add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    dirty=true;
  }
  function resize() {
    if(!canvas.clientWidth || !canvas.clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    aim();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  let drag;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    yaw=drag.yaw-(e.clientX-drag.x)*.012;
    pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.009,.05,1.5);
    aim();
  };
  canvas.onlostpointercapture=()=>drag=null;
  reset.onclick=()=>{ yaw=initial.yaw;pitch=initial.pitch;aim(); };
  function toggle(active){
    playing=active;
    play.innerHTML=icon(active?'pause':'play');
    play.setAttribute('aria-label',active?'暂停':'播放');
    previous=0;
  }
  play.onclick=()=>toggle(!playing);
  speed.onclick=()=>{
    rate=rate===1 ? .5 : 1;
    speed.textContent=rate+'×';
  };
  timeline.oninput=()=>{
    toggle(false);
    time=Number(timeline.value)/1000;
    dirty=true;
  };
  function draw(now){
    if(playing && previous) time=(time+Math.min(100,now-previous)*rate/4400)%1;
    previous=now;
    if(playing||dirty){
      pose(time);
      const label=time<.51?'下放':time<.55?'停顿':time<.95?'推起':'停顿';
      if(phase.textContent!==label)phase.textContent=label;
      timeline.value=Math.round(time*1000);
      timeline.style.setProperty('--played',time*100+'%');
      renderer.render(scene,camera);
      dirty=false;
    }
    frame=requestAnimationFrame(draw);
  }
  toggle(true);
  draw(performance.now());
  return ()=>{
    cancelAnimationFrame(frame);
    observer.disconnect();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.isMesh){
        resources.add(o.geometry);
        resources.add(o.material);
        if(o.material.map) resources.add(o.material.map);
      }
    });
    resources.forEach(resource=>resource.dispose());
    key.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
