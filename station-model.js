/* Four orbital laboratories and their shared rotating observation ring. */
window.createStation = function createStation() {
  const T = window.THREE;
  const root = new T.Group();
  const ring = new T.Group();
  root.add(ring);
  const tau = 2 * Math.PI;
  const hull = paint(0xdce2e1, .43, .37);
  const ceramic = paint(0xf0e8d2, .23, .46);
  const titanium = paint(0x697c8b, .58, .36);
  const graphite = paint(0x263440, .53, .52);
  const rubber = paint(0x101b25, .15, .65);
  const gold = paint(0xd5a04c, .48, .36);
  const amber = new T.MeshBasicMaterial({color: 0xffc26b});
  const cold = new T.MeshBasicMaterial({color: 0xb2f8ff});
  const ink = paint(0x132738, .1, .8);
  const signal = Array.from({length: 4}, () => new T.MeshBasicMaterial({color: 0x8ca9ad}));
  const cube = new T.BoxGeometry();
  const cylinder = new T.CylinderGeometry(.5,.5,1,32);
  const octagon = new T.CylinderGeometry(.5,.5,1,8);
  const sphere = new T.SphereGeometry(.5,32,20);
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const pose = new T.Object3D();
  const buckets = new Map();
  const geometryIds = new Map();
  function paint(color, metalness, roughness) {
    return new T.MeshStandardMaterial({color, metalness, roughness});
  }
  // Store static instances by owning group. Course meshes remain independently pickable.
  function part(owner, geometry, material, position, size, rotation = [0,0,0]) {
    let batches = buckets.get(owner);
    if (!batches) buckets.set(owner, batches = new Map());
    if (!geometryIds.has(geometry)) geometryIds.set(geometry, geometryIds.size);
    const key = geometryIds.get(geometry) + '/' + material.uuid;
    let batch = batches.get(key);
    if (!batch) batches.set(key, batch = {geometry,material,matrices:[]});
    pose.position.set(...position);
    pose.scale.set(...size);
    if (rotation.isQuaternion) pose.quaternion.copy(rotation);
    else pose.rotation.set(...rotation);
    pose.updateMatrix();
    batch.matrices.push(pose.matrix.clone());
  }
  function box(owner, mat, x,y,z, w,h,d, yaw=0) {
    part(owner,cube,mat,[x,y,z],[w,h,d],[0,yaw,0]);
  }
  function drum(owner, mat, x,y,z, diameter, height, geom=cylinder) {
    part(owner,geom,mat,[x,y,z],[diameter,height,diameter]);
  }
  function barrel(owner, mat, x,y,z, w,h,length, geom=octagon) {
    part(owner,geom,mat,[x,y,z],[w,length,h],[Math.PI/2,0,0]);
  }
  function rod(owner, mat, a,b, diameter) {
    const offset=b.clone().sub(a);
    part(owner,cylinder,mat,a.clone().lerp(b,.5).toArray(),[diameter,offset.length(),diameter],
      new T.Quaternion().setFromUnitVectors(v(0,1,0),offset.normalize()));
  }
  function beam(owner, a,b, width, height, mat=titanium) {
    const dir=b.clone().sub(a).normalize(), side=v(dir.z,0,-dir.x);
    const chord=(t,s,h)=>a.clone().lerp(b,t).addScaledVector(side,s*width/2).add(v(0,h*height/2,0));
    for (const s of [-1,1]) {
      for(const h of [-1,1]) rod(owner,mat,chord(0,s,h),chord(1,s,h),.063);
      const n=Math.ceil(a.distanceTo(b)/.47);
      for(let i=0;i<n;i++){
        const sign=i%2?1:-1;
        rod(owner,mat,chord(i/n,s,sign),chord((i+1)/n,s,-sign),.046);
        if(s===1) rod(owner,graphite,chord(i/n,-1,1),chord(i/n,1,1),.052);
      }
    }
  }
  function texture(width,height,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    draw(canvas.getContext('2d'),width,height);
    const result = new T.CanvasTexture(canvas);
    result.colorSpace=T.SRGBColorSpace;
    result.anisotropy=4;
    return result;
  }
  const plane=new T.PlaneGeometry();
  function badge(owner, caption, x,y,z, w, height, rot=[0,0,0]) {
    const map=texture(512,160,(c)=>{
      c.fillStyle='#d4d9d7'; c.fillRect(0,0,512,160);
      c.fillStyle='#172e41'; c.font='bold 106px Arial'; c.textAlign='center';
      c.fillText(caption,256,117,474);
      c.fillStyle='#d49a38'; c.fillRect(18,134,112,9);
    });
    part(owner,plane,new T.MeshStandardMaterial({map,roughness:.58}),[x,y,z],[w,height,1],rot);
  }
  // Habitation annulus: armored segments with recessed glazing and external service rails.
  const radialProfile=[[2.91,-.32],[3.35,-.32],[3.52,-.18],[3.52,.18],
    [3.34,.38],[2.95,.38],[2.78,.18],[2.78,-.17],[2.91,-.32]].map(([r,h])=>new T.Vector2(r,h));
  const segment=new T.LatheGeometry(radialProfile,5,0,tau/36*.965);
  const radiusPoint=(r,angle,y)=>[Math.sin(angle)*r,y,Math.cos(angle)*r];
  for(let i=0;i<36;i++){
    const angle=i*tau/36, middle=angle+tau/72;
    part(ring,segment,i%6===0?titanium:hull,[0,0,0],[1,1,1],[0,angle,0]);
    part(ring,cube,graphite,radiusPoint(3.522,middle,.015),[.46,.20,.047],[0,middle,0]);
    for(const s of [-1,1]){
      const a=middle+s*.031;
      part(ring,cube,i%4===0?cold:amber,radiusPoint(3.554,a,.015),[.147,.087,.016],[0,a,0]);
    }
    part(ring,cube,ceramic,radiusPoint(3.12,middle,.397),[.39,.036,.24],[0,middle,0]);
    if(i%3===0) part(ring,cube,gold,radiusPoint(3.26,middle,.42),[.11,.035,.13],[0,middle,0]);
  }
  for(const y of [-.34,.34]){
    const rail=new T.TorusGeometry(3.44,.032,6,96);
    part(ring,rail,titanium,[0,y,0],[1,1,1],[Math.PI/2,0,0]);
  }
  // Stepped, pressure-sealed central hub and its communications mast.
  for(const [diam,height,y,mat] of [[2.22,.38,-.42,graphite],[2.38,.60,-.05,hull],
    [2.46,.12,.15,titanium],[2.06,.52,.47,graphite],[2.2,.18,.70,ceramic],
    [1.68,.34,.92,hull],[1.52,.10,1.12,gold],[.97,.18,1.24,titanium]]){
    drum(root,mat,0,y,0,diam,height);
  }
  for (let i=0;i<18;i++) {
    const a=tau*i/18;
    part(root,cube,i%5===0?cold:amber,radiusPoint(1.034,a,.49),[.224,.155,.04],[0,a,0]);
    part(root,cube,graphite,radiusPoint(1.195,a,-.12),[.19,.16,.055],[0,a,0]);
  }
  rod(root,titanium,v(0,1.1,0),v(0,2.55,0),.075);
  drum(root,amber,0,2.56,0,.085,.065);
  for(const a of [0,2.1,4.2]) {
    rod(root,titanium,v(...radiusPoint(.47,a,1.23)),v(0,2.0,0),.039);
  }
  // Photovoltaic arrays: tiled crystalline cells, printed bus bars and gold edge frames.
  const solarMap=texture(512,256,(c,w,h)=>{
    c.fillStyle='#b69765'; c.fillRect(0,0,w,h);
    for(let j=0;j<4;j++) for(let i=0;i<8;i++){
      const x=i*64+2,y=j*64+2;
      const g=c.createLinearGradient(x,y,x+60,y+60);
      g.addColorStop(0,['#213b69','#25385d','#244a78'][(i+j)%3]);g.addColorStop(1,'#112746');
      c.fillStyle=g; c.fillRect(x,y,61,61);
      c.fillStyle='#50678b';
      for(let k=4;k<61;k+=6) c.fillRect(x+k,y,1,61);
      c.fillStyle='#98a9bc';c.fillRect(x,y+20,61,1);c.fillRect(x,y+41,61,1);
    }
  });
  const solar=new T.MeshStandardMaterial({map:solarMap,metalness:.28,roughness:.42,emissive:0x101e36,emissiveIntensity:.45});
  const wingSlab=new T.BoxGeometry(1,1,1);
  // The solar crossarm is carried on an aft service boom, beyond the optical aperture.
  beam(root,v(0,-.12,-.90),v(0,-.12,-5.2),.56,.37);
  drum(root,titanium,0,-.10,-5.2,.78,.42);
  drum(root,ceramic,0,.15,-5.2,.66,.10);
  for(const side of [-1,1]) {
    const array=new T.Group(); root.add(array);
    array.position.set(0,-.1,-5.2);
    array.rotation.y=side===1?.165:Math.PI-.165;
    beam(array,v(.21,0,0),v(7.95,0,0),.22,.26,titanium);
    barrel(array,gold,2.25,0,0,.30,.30,.58,cylinder);
    for(let i=0;i<3;i++) for(const z of [-.60,.60]){
      const x=4.15+i*1.63;
      box(array,gold,x,.05,z,1.60,.09,1.13);
      part(array,wingSlab,solar,[x,.109,z],[1.545,.045,1.075]);
    }
  }
  // Four fixed radial berths. Identity lights run from the core to each pressure module.
  const positions=[[-3.77,-2.65],[3.70,2.80],[3.82,-2.74],[-3.70,2.80]];
  const modules=positions.map(([x,z],i)=>{
    const end=v(x,0,z), direction=end.clone().normalize();
    beam(root,direction.clone().multiplyScalar(.95),end,.47,.36);
    for(let j=0;j<10;j++){
      const p=direction.clone().multiplyScalar(1.23+j*.34); p.y=.216;
      part(root,cube,signal[i],p.toArray(),[.12,.043,.19],[0,Math.atan2(x,z),0]);
    }
    const g=new T.Group(); g.position.copy(end); root.add(g); g.userData.courseIndex=i;
    return g;
  });
  function pressureHull(g, w,h,length,mat=hull) {
    barrel(g,graphite,0,0,0,w*1.02,h*1.02,length);
    const section=length/3;
    for(let i=-1;i<=1;i++) {
      barrel(g,mat,0,0,i*section,w*1.07,h*1.07,section*.95);
    }
    for(const z of [-length*.49,length*.49]) barrel(g,titanium,0,0,z,w*1.075,h*1.075,.13);
  }
  const ai=modules[0]; ai.rotation.y=-.24;
  pressureHull(ai,2.46,1.75,2.40);
  const faceRear=[0,Math.PI,0];
  badge(ai,'AI概論',0,0,-1.25,1.70,.53,faceRear);
  // Raised service placards and access hatches break up broad armor panels.
  for(const x of [-.60,.60]){
    box(ai,graphite,x,.895,-.73,.36,.039,.37);
    box(ai,hull,x,.924,-.73,.31,.027,.33);
    box(ai,gold,x,.942,-.83,.21,.015,.045);
  }
  barrel(ai,rubber,0,0,1.28,2.27,1.59,.13);
  for(const x of [-.65,0,.65]) {
    box(ai,titanium,x,.02,1.38,.53,1.13,.10);
    for(let j=0;j<5;j++){
      box(ai,graphite,x,.44-j*.21,1.445,.45,.14,.05);
      box(ai,cold,x+.115,.44-j*.21,1.48,.085,.042,.023);
    }
  }
  box(ai,graphite,0,.91,0,1.36,.18,1.35);
  for(let i=0;i<9;i++) box(ai,titanium,-.61+i*.15,1.04,0,.045,.18,1.15);
  badge(ai,'AI',-.80,.86,.68,.63,.38,[-Math.PI/2,0,0]);
  for(const s of [-1,1]) {
    box(ai,gold,s*1.18,.14,0,.075,.20,1.73);
    barrel(ai,titanium,s*.82,-.58,0,.37,.37,2.53,cylinder);
  }
  const studio=modules[1]; studio.rotation.y=-.48;
  barrel(studio,hull,0,-.23,0,2.39,.82,2.57);
  badge(studio,'TM',0,-.23,-1.29,1.12,.36,faceRear);
  box(studio,graphite,0,.125,0,2.00,.12,2.44);
  const glass=new T.MeshStandardMaterial({color:0x83c4cd,metalness:.23,roughness:.18,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide});
  const frame=[[-1.0,.13],[-1.0,.65],[-.65,1.10],[.65,1.10],[1.0,.65],[1.0,.13]];
  for(const z of [-1.19,-.62,0,.62,1.19]){
    for(let i=1;i<frame.length;i++) {
      const [a,b]=frame[i-1], [c,d]=frame[i];
      rod(studio,ceramic,v(a,b,z),v(c,d,z),.055);
    }
  }
  for(let j=0;j<frame.length;j++){
    const [a,b]=frame[j];
    rod(studio,titanium,v(a,b,-1.22),v(a,b,1.22),.063);
    if(j===frame.length-1) continue;
    const [c,d]=frame[j+1];
    part(studio,cube,glass,[(a+c)/2,(b+d)/2,0],[Math.hypot(c-a,d-b),.016,2.36],[0,0,Math.atan2(d-b,c-a)]);
  }
  box(studio,glass,0,.58,1.19,1.64,.84,.018);
  for(const z of [-.65,.46]){
    box(studio,gold,0,.49,z,.98,.085,.46);
    box(studio,ceramic,0,.33,z,.15,.30,.15);
    box(studio,ink,.12,.67,z-.12,.48,.29,.05);
    box(studio,cold,.12,.67,z-.085,.43,.22,.01);
  }
  const leaf=paint(0x83a449,.12,.69);
  for (let i=0;i<6;i++){
    const x=i%2?.70:-.7,z=-.81+Math.floor(i/2)*.76;
    box(studio,ceramic,x,.29,z,.29,.23,.29);
    part(studio,sphere,leaf,[x,.55,z],[.29,.39,.29]);
  }
  badge(studio,'TM',0,-.20,1.30,.83,.32);
  const optical=modules[2]; optical.rotation.y=.51;
  pressureHull(optical,2.23,1.99,2.17);
  badge(optical,'OpenCV',0,0,-1.14,1.78,.56,faceRear);
  box(optical,graphite,0,1.035,-.18,.88,.06,.95);
  box(optical,ceramic,0,1.076,-.18,.80,.032,.88);
  badge(optical,'CV-03',0,1.098,-.17,.70,.25,[-Math.PI/2,0,0]);
  for(const z of [-.80,-.66]){
    barrel(optical,z<-.7?gold:titanium,0,0,z,2.414,2.151,.085);
  }
  for(const [z,w,d,mat] of [[1.08,2.16,.31,graphite],[1.30,2.13,.24,titanium],[1.44,2.08,.13,signal[2]],[1.53,2.12,.17,rubber],[1.64,1.91,.11,titanium],[1.72,1.74,.11,rubber]]){
    barrel(optical,mat,0,.0,z,w,w,d,cylinder);
  }
  const lensTex=texture(256,256,(c)=>{
    const g=c.createRadialGradient(94,75,6,127,128,126);
    g.addColorStop(0,'#899bcc');g.addColorStop(.22,'#493d77');g.addColorStop(.52,'#152943');
    g.addColorStop(.7,'#102032');g.addColorStop(.9,'#195274');g.addColorStop(1,'#17283c');
    c.fillStyle=g;c.fillRect(0,0,256,256);
    c.strokeStyle='rgba(166,215,255,.42)';c.lineWidth=3;
    for(const r of [86,98,109]){c.beginPath();c.arc(128,128,r,3.45,5.21);c.stroke();}
    c.fillStyle='rgba(186,222,253,.75)';c.beginPath();c.ellipse(82,69,19,5,-.6,0,tau);c.fill();
  });
  const lens=new T.MeshBasicMaterial({map:lensTex});
  part(optical,new T.CircleGeometry(.5,64),lens,[0,0,1.786],[1.60,1.60,1]);
  for(const s of [-1,1]) {
    box(optical,gold,s*.89,.31,-.30,.13,.12,.98);
    box(optical,graphite,s*.64,.90,-.30,.32,.12,1.20);
  }
  const tracking=modules[3]; tracking.rotation.y=-.19;
  pressureHull(tracking,2.04,1.40,1.97);
  badge(tracking,'YOLO',0,0,-1.04,1.46,.46,faceRear);
  barrel(tracking,ceramic,0,0,1.00,1.83,1.25,.11);
  badge(tracking,'YOLO',0,.04,1.07,1.18,.39);
  drum(tracking,titanium,.13,.72,-.15,1.23,.18);
  drum(tracking,gold,.13,.86,-.15,.94,.12);
  for(const x of [-.25,.51])box(tracking,graphite,x,1.10,-.15,.15,.56,.35);
  part(tracking,sphere,ceramic,[.13,1.40,-.15],[.98,.92,.94]);
  barrel(tracking,rubber,.13,1.42,.24,.58,.58,.22,cylinder);
  barrel(tracking,signal[3],.13,1.42,.36,.34,.34,.045,cylinder);
  const dish=new T.Group(); tracking.add(dish);dish.position.set(-.57,.93,.44);dish.rotation.set(-.62,-.59,0);
  const bowlGeometry=new T.LatheGeometry([new T.Vector2(.01,0),new T.Vector2(.22,.037),new T.Vector2(.43,.14),new T.Vector2(.58,.26)],32);
  const dishMat=paint(0xe6e1d3,.36,.38);dishMat.side=T.DoubleSide;
  part(dish,bowlGeometry,dishMat,[0,0,0],[1,1,1],[Math.PI/2,0,0]);
  for(const a of [0,2.1,4.2]) rod(dish,titanium,v(.52*Math.cos(a),.52*Math.sin(a),.23),v(0,0,.57),.025);
  part(dish,sphere,gold,[0,0,.59],[.13,.13,.17]);
  // Unoccupied front docking port for the next laboratory.
  beam(root,v(0,-.25,.92),v(0,-.25,3.70),.40,.34);
  for(const [z,d,l,m] of [[3.65,1.14,.72,hull],[4.03,1.21,.14,titanium],[4.12,.98,.07,rubber],[4.17,.74,.04,graphite]]){
    barrel(root,m,0,-.22,z,d,d,l);
  }
  for(const [owner,batches] of buckets){
    for(const {geometry,material,matrices} of batches.values()){
      const mesh=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.computeBoundingSphere();
      owner.add(mesh);
    }
  }
  function setActive(index) {
    signal.forEach((mat,i)=>mat.color.setHex(i===index?0x31f7ff:0x839ca5));
  }
  setActive(2);
  return {root,modules,ring,setActive};
};
