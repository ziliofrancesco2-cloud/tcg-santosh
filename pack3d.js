// Buste 3D gonfie: Three.js
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const G = window.gsap;
const CUT = 0.925;            // dove si taglia (frazione dal basso)
let texF, texB;
function loadTex(){
  if(texF) return;
  const L = new THREE.TextureLoader();
  texF = L.load('pack_front.webp'); texB = L.load('pack_back.webp');
  for(const t of [texF, texB]){ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
}
// profilo "a cuscino": gonfio al centro, piatto e zigrinato sui bordi saldati
function puff(u, v){
  const ex = 1 - Math.pow(Math.abs(2*u - 1), 2.4);
  const top = .955, bot = .045;
  if(v >= top || v <= bot) return .004 * (Math.sin(u*Math.PI*80) + 1);
  const d = Math.min((v - bot)/.13, (top - v)/.13, 1);
  const ey = Math.sin(d*Math.PI/2);
  // piccole pieghe della pellicola vicino ai bordi saldati
  const wr = (1 - ey) * .006 * Math.sin(u*Math.PI*22);
  return .1 * ex * ey + wr * ex;
}
function geo(v0, v1, SX = 44, SY = 120){
  const sx = SX, sy = Math.max(3, Math.round(SY*(v1 - v0)));
  const g = new THREE.PlaneGeometry(1, 1, sx, sy);
  const p = g.attributes.position, uv = g.attributes.uv;
  for(let i = 0; i < p.count; i++){
    const u = uv.getX(i), v = v0 + uv.getY(i)*(v1 - v0);
    p.setXYZ(i, u - .5, (v - .5)*2, puff(u, v));
    uv.setXY(i, u, v);
  }
  g.computeVertexNormals();
  return g;
}
let GB, GC, DASH;
const yCut = (CUT - .5)*2;
let LITE;
function liteMats(){ if(!LITE){ const m = t => new THREE.MeshStandardMaterial({map:t, alphaTest:.45, roughness:.3, metalness:.45, envMapIntensity:1.25}); LITE = [m(texF), m(texB)]; } return LITE; }
let GBl, GCl;
function geoL(v0, v1){ return geo(v0, v1, 18, 46); }
function mat(t){
  return new THREE.MeshPhysicalMaterial({map:t, alphaTest:.45, roughness:.28, metalness:.4,
    clearcoat:1, clearcoatRoughness:.1, iridescence:.75, iridescenceIOR:1.3, iridescenceThicknessRange:[120,520], envMapIntensity:1.15});
}
function makePack(lite){
  loadTex();
  let gb, gc, mf, mb;
  if(lite){ if(!GBl){ GBl = geoL(0, CUT); GCl = geoL(CUT, 1); } gb = GBl; gc = GCl; [mf, mb] = liteMats(); }
  else { if(!GB){ GB = geo(0, CUT); GC = geo(CUT, 1); } gb = GB; gc = GC; mf = mat(texF); mb = mat(texB); }
  const g = new THREE.Group(), body = new THREE.Group(), cap = new THREE.Group(), capIn = new THREE.Group();
  const faces = [];
  for(const [gg, par] of [[gb, body], [gc, capIn]]){
    const f = new THREE.Mesh(gg, mf), b = new THREE.Mesh(gg, mb); b.rotation.y = Math.PI; par.add(f, b); faces.push(f, b);
  }
  cap.position.set(-.5, yCut, 0); capIn.position.set(.5, -yCut, 0); cap.add(capIn);
  // linee di taglio luminose, davanti e dietro
  const lg = new THREE.PlaneGeometry(1, .016); lg.translate(.5, 0, 0);
  if(!DASH){ const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d'); x.fillStyle = '#7d8796'; for(let i = 0; i < 256; i += 16) x.fillRect(i, 1, 9, 6); DASH = new THREE.CanvasTexture(c); }
  const gg2 = new THREE.PlaneGeometry(1, .09); gg2.translate(.5, 0, 0);
  const sides = [];
  for(const back of [false, true]){
    const guide = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({map:DASH, transparent:true, opacity:.75, depthWrite:false}));
    const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({color:0xffc21a, transparent:true, opacity:1, depthWrite:false, toneMapped:false}));
    const glow = new THREE.Mesh(gg2, new THREE.MeshBasicMaterial({color:0xffb020, transparent:true, opacity:.28, blending:THREE.AdditiveBlending, depthWrite:false}));
    for(const m of [guide, line, glow]){ if(back){ m.position.set(.5, yCut, -.06); m.rotation.y = Math.PI; } else m.position.set(-.5, yCut, .06); m.visible = false; g.add(m); }
    line.scale.x = glow.scale.x = .0001; sides.push({guide, line, glow});
  }
  g.add(body, cap);
  g.userData = {body, cap, sides, faces};
  return g;
}
function Stage(host){
  const r = new THREE.WebGLRenderer({antialias:true, alpha:true});
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  host.appendChild(r.domElement);
  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(new RoomEnvironment(), .04).texture; sc.environment = env;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100); cam.position.set(0, .5, 8); cam.lookAt(0, 0, 0);
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(2, 3, 5); sc.add(dl, new THREE.AmbientLight(0xffffff, .35));
  const size = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; r.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); };
  size(); const ro = new ResizeObserver(size); ro.observe(host);
  const fns = [], ptr = {x:0, y:0};
  r.domElement.addEventListener('pointermove', e => { const b = r.domElement.getBoundingClientRect(); ptr.x = (e.clientX - b.left)/b.width*2 - 1; ptr.y = (e.clientY - b.top)/b.height*2 - 1; });
  const tick = () => { const t = performance.now()/1000; for(const f of fns) f(t); r.render(sc, cam); };
  G.ticker.add(tick);
  return {r, sc, cam, el:r.domElement, ptr, onTick:f => fns.push(f),
    dispose(){ G.ticker.remove(tick); ro.disconnect(); sc.traverse(o => { if(o.material && o.material !== LITE?.[0] && o.material !== LITE?.[1]) o.material.dispose(); }); env.dispose(); pm.dispose(); r.dispose(); r.domElement.remove(); }};
}
function upgrade(p){ if(!GB){ GB = geo(0, CUT); GC = geo(CUT, 1); } const mf = mat(texF), mb = mat(texB);
  p.userData.faces.forEach((m, i) => { m.geometry = (i < 2) ? GB : GC; m.material = (i % 2) ? mb : mf; }); }
// sprite luminoso per la punta del taglio
let tipTex;
function glowTex(){ if(tipTex) return tipTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,240,190,.9)'); r.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); tipTex = new THREE.CanvasTexture(c); return tipTex; }
function spark(parent, x, y, z, s = .32){ const m = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(), blending:THREE.AdditiveBlending, depthWrite:false, transparent:true}));
  m.position.set(x, y, z); m.scale.setScalar(s); parent.add(m); return m; }
const squish = p => G.fromTo(p.scale, {x:1.035, y:.975, z:1.45}, {x:1, y:1, z:1, duration:.75, ease:'elastic.out(1,.33)'});
function showGuide(p){ for(const sd of p.userData.sides){ for(const m of [sd.guide, sd.line, sd.glow]) m.visible = true; G.fromTo(sd.guide.material, {opacity:0}, {opacity:.75, duration:.4}); } }
function setLine(p, f){ for(const sd of p.userData.sides){ sd.line.scale.x = sd.glow.scale.x = Math.max(.0001, f); } }
function flyCap(p, d = 0){
  const c = p.userData.cap;
  G.to(c.rotation, {z:.9, y:-.6, x:-.4, duration:.75, delay:d, ease:'power2.out'});
  G.to(c.position, {x:.2, y:yCut + 1.3, z:.6, duration:.75, delay:d, ease:'power2.out', onComplete:() => { c.visible = false; }});
  for(const sd of p.userData.sides) G.to([sd.line.material, sd.glow.material, sd.guide.material], {opacity:0, duration:.4, delay:d + .15});
}

// ---- carosello 3D: tante buste che fluttuano su una piattaforma bianca riflettente ----
export function chooser(host, onPick){
  const S = Stage(host), N = 50, SC = .8, R = N*SC*1.2/(Math.PI*2), Z0 = 2.1 - R, PY = -.76;
  const look = new THREE.Vector3(0, -.1, 0), cam = S.cam; cam.position.set(0, .8, 7.7); cam.fov = 34; cam.updateProjectionMatrix();
  S.onTick(() => cam.lookAt(look));
  const world = new THREE.Group(); world.position.z = Z0; S.sc.add(world);
  const ring = new THREE.Group(), mirror = new THREE.Group(); mirror.scale.y = -1; mirror.position.y = 2*PY; world.add(ring, mirror);
  // piattaforma bianca lucida con bordo sfumato
  const pc = document.createElement('canvas'); pc.width = pc.height = 512; const pg = pc.getContext('2d');
  const rg = pg.createRadialGradient(256, 256, 0, 256, 256, 256);
  rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(.6, 'rgba(252,253,255,.8)'); rg.addColorStop(.9, 'rgba(246,249,253,.86)'); rg.addColorStop(1, 'rgba(240,245,251,.9)');
  pg.fillStyle = rg; pg.fillRect(0, 0, 512, 512);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
  const plat = new THREE.Mesh(new THREE.CircleGeometry(R + 6, 96), new THREE.MeshBasicMaterial({map:pt, transparent:true, depthWrite:false, toneMapped:false}));
  plat.rotation.x = -Math.PI/2; plat.position.y = PY; world.add(plat);
  const shine = new THREE.Mesh(new THREE.RingGeometry(R - .35, R + .35, 128), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:.12, depthWrite:false, blending:THREE.AdditiveBlending}));
  shine.rotation.x = -Math.PI/2; shine.position.y = PY + .004; world.add(shine);
  const packs = [], ghosts = [];
  for(let i = 0; i < N; i++){
    const p = makePack(true), a = i/N*Math.PI*2;
    p.scale.setScalar(SC); p.position.set(Math.sin(a)*R, 0, Math.cos(a)*R); p.rotation.y = a; ring.add(p); packs.push(p);
    const gh = new THREE.Group(); p.userData.faces.forEach(f => { const m = f.clone(); m.position.copy(f.position); gh.add(m); });
    // le facce sono figlie di body/capIn: ricostruisco le stesse trasformazioni
    gh.clear(); const b2 = p.userData.body.clone(true), c2 = p.userData.cap.clone(true); gh.add(b2, c2);
    gh.scale.setScalar(SC); gh.position.copy(p.position); gh.rotation.copy(p.rotation); mirror.add(gh); ghosts.push(gh);
  }
  let rot = 0, vel = 0, drag = null, locked = false;
  G.from(world.position, {y:-4, duration:.9, ease:'back.out(1.2)'});
  S.onTick(t => {
    if(!locked && !drag){ rot += vel; vel *= .93; const st = Math.PI*2/N, tgt = Math.round(rot/st)*st; if(Math.abs(vel) < .004) rot += (tgt - rot)*.12; }
    ring.rotation.y = mirror.rotation.y = rot;
    packs.forEach((p, i) => { if(p.parent !== ring) return; p.position.y = .08 + Math.sin(t*1.5 + i*.9)*.05; p.rotation.z = Math.sin(t*1.1 + i)*.025; const g = ghosts[i]; g.position.y = p.position.y; g.rotation.z = p.rotation.z; });
  });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), el = S.el;
  el.onpointerdown = e => { if(locked) return; drag = {x:e.clientX, r:rot, m:0, lx:e.clientX, lt:performance.now()}; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if(!drag) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx)); rot = drag.r + dx*.0035; vel = (e.clientX - drag.lx)*.0035; drag.lx = e.clientX; };
  el.onpointerup = e => {
    if(!drag) return; const tap = drag.m < 8; drag = null; if(!tap) return;
    const b = el.getBoundingClientRect(); v2.set((e.clientX - b.left)/b.width*2 - 1, -(e.clientY - b.top)/b.height*2 + 1);
    ray.setFromCamera(v2, S.cam);
    const hit = ray.intersectObjects(packs, true)[0];
    let idx = -1;
    if(hit){ let o = hit.object; while(o.parent && o.parent !== ring) o = o.parent; idx = packs.indexOf(o); }
    if(idx < 0) idx = frontIdx();
    squish(packs[idx]); pick(idx);
  };
  const ang = i => { const a = (i/N*Math.PI*2 + rot) % (Math.PI*2); return ((a + Math.PI*3) % (Math.PI*2)) - Math.PI; };
  function frontIdx(){ let b = 0, bd = 9; packs.forEach((p, i) => { const a = Math.abs(ang(i)); if(a < bd){ bd = a; b = i; } }); return b; }
  function pick(i){
    locked = true; const d = -ang(i), o = {r:rot};
    G.to(o, {r:rot + d, duration:.55, ease:'power2.out', onUpdate:() => { rot = o.r; }, onComplete:() => {
      const p = packs[i]; upgrade(p); ghosts[i].visible = false; S.sc.attach(p); p.rotation.y = Math.atan2(Math.sin(p.rotation.y), Math.cos(p.rotation.y));
      G.to(world.position, {y:-6.5, duration:.8, ease:'power2.in'});
      G.to(plat.material, {opacity:0, duration:.6, delay:.2}); G.to(shine.material, {opacity:0, duration:.4});
      G.to(cam.position, {x:0, y:.5, z:8, duration:.75, ease:'power2.inOut'});
      G.to(look, {x:0, y:0, z:0, duration:.75, ease:'power2.inOut'});
      G.to(p.position, {x:0, y:.15, z:2.6, duration:.75, ease:'back.out(1.4)'});
      G.to(p.scale, {x:1, y:1, z:1, duration:.75, ease:'power2.out'});
      G.to(p.rotation, {x:0, y:0, z:0, duration:.75, ease:'power2.out'});
      G.delayedCall(.8, () => { world.visible = false; onPick(tearCtl(S, p)); });
    }});
  }
  return S;
}

// ---- taglio di una busta: il taglio segue il dito, si può girare per aprirla da dietro ----
function edges(S, p){ const v = new THREE.Vector3(), el = S.el, w = el.clientWidth, h = el.clientHeight;
  const pr = (x) => { v.set(x, yCut, 0); p.localToWorld(v); v.project(S.cam); return [(v.x*.5 + .5)*w, (-v.y*.5 + .5)*h]; };
  const A = pr(-.5), B = pr(.5); return {l:Math.min(A[0], B[0]), r:Math.max(A[0], B[0]), y:(A[1] + B[1])/2}; }
function emerge(S, p, back, url, onDone){
  const tex = new THREE.TextureLoader().load(url); tex.colorSpace = THREE.SRGBColorSpace;
  const st = new THREE.Group(), w = .84, h = w/.716;
  for(let k = 0; k < 4; k++){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), k ? new THREE.MeshStandardMaterial({color:0xf2f2f2, roughness:.5}) : new THREE.MeshBasicMaterial({map:tex, toneMapped:false}));
    m.position.z = -k*.006; m.position.y = -k*.004; st.add(m);
  }
  if(back) st.rotation.y = Math.PI;
  st.position.set(0, yCut - .62, 0); p.userData.body.add(st);
  G.to(st.position, {y:yCut + .5, duration:.6, delay:.45, ease:'power2.out'});
  G.delayedCall(1.05, () => {
    S.sc.attach(st);
    G.to(p.position, {y:-5.5, duration:.6, ease:'power2.in'});
    G.to(st.position, {x:0, y:.05, z:3.25, duration:.55, ease:'power3.out'});
    G.to(st.rotation, {x:0, y:back ? Math.PI : 0, z:0, duration:.55});
    G.delayedCall(.6, onDone);
  });
}
function tearCtl(S, p){
  let armed = null, done = false, base = 0, drag = null, flipping = false, prog = 0, tip = null, lastSp = 0;
  S.onTick(t => {
    if(done || !armed || drag || flipping) return;
    p.rotation.y += ((base + Math.sin(t*.9)*.08 + S.ptr.x*.2) - p.rotation.y)*.08;
    p.rotation.x += ((Math.sin(t*.7)*.04 + S.ptr.y*.12) - p.rotation.x)*.08;
  });
  const el = S.el;
  const isBack = () => Math.cos(base) < 0;
  const tipAt = f => { const bk = isBack(); tip.position.set(bk ? .5 - f : -.5 + f, yCut, bk ? -.08 : .08); };
  function setProg(f){
    prog = f; setLine(p, f); if(!tip) return; tipAt(f); tip.visible = f > .001;
    const now = performance.now();
    if(f > .01 && now - lastSp > 28){ lastSp = now;
      const sp = spark(p, tip.position.x, yCut, tip.position.z, .07 + Math.random()*.08);
      G.to(sp.position, {x:sp.position.x + (Math.random() - .5)*.25, y:yCut + .1 + Math.random()*.35, duration:.6, ease:'power1.out'});
      G.to(sp.material, {opacity:0, duration:.6, onComplete:() => { p.remove(sp); sp.material.dispose(); }});
    }
  }
  function cut(){
    if(done) return; done = true; drag = null; const back = isBack();
    setProg(1); G.to(tip.scale, {x:1.2, y:1.2, duration:.15, yoyo:true, repeat:1, onComplete:() => { tip.visible = false; }});
    G.to(p.rotation, {x:0, y:base, duration:.3});
    G.fromTo(p.position, {x:-.03}, {x:0, duration:.35, ease:'elastic.out(1,.3)'});
    flyCap(p); armed.onCut && armed.onCut(back);
    const go = () => emerge(S, p, back, back ? 'back.webp' : (armed.first || 'back.webp'), () => armed.onDone(back));
    if(armed.god) G.delayedCall(1, go); else go();
  }
  return {arm(o){
    armed = o; showGuide(p); tip = spark(p, -.5, yCut, .08, .2); tip.visible = false;
    el.onpointerdown = e => {
      if(done || flipping) return;
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, E = edges(S, p);
      const f0 = (x - E.l)/(E.r - E.l);
      const onLine = Math.abs(y - E.y) < 70 && f0 < .4;
      drag = {x:e.clientX, m:0, mode: onLine ? 'cut' : 'flip', r:p.rotation.y};
      el.setPointerCapture(e.pointerId);
      if(onLine){ G.killTweensOf(p.rotation); setProg(Math.max(0, Math.min(.05, f0))); } else squish(p);
    };
    el.onpointermove = e => {
      if(!drag || done) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx));
      if(drag.mode === 'cut'){
        const b = el.getBoundingClientRect(), E = edges(S, p), x = e.clientX - b.left, y = e.clientY - b.top;
        if(Math.abs(y - E.y) > 150){ retract(); return; }
        const f = Math.min(1, (x - E.l)/(E.r - E.l));
        if(f > prog && f - prog < .35) setProg(f);
        if(prog >= .97) cut();
      } else { p.rotation.y = drag.r + dx*.011; p.rotation.x *= .9; }
    };
    const retract = () => { drag = null; const o = {f:prog}; G.to(o, {f:0, duration:.3, ease:'power2.in', onUpdate:() => { prog = o.f; setLine(p, o.f); if(tip){ tipAt(o.f); tip.visible = o.f > .02; } }}); };
    el.onpointerup = () => {
      if(!drag || done){ drag = null; return; }
      const d = drag;
      if(d.mode === 'cut'){ retract(); return; }
      drag = null;
      base = Math.round(p.rotation.y/Math.PI)*Math.PI; flipping = true;
      G.to(p.rotation, {y:base, x:0, duration:.7, ease:'elastic.out(1,.55)', onComplete:() => { flipping = false; }});
    };
  }};
}

// ---- 10 buste in fila, un taglio solo ----
export function ten(host, o){
  const S = Stage(host); S.cam.position.set(0, .2, 12.5); S.cam.lookAt(0, 0, 0);
  const n = o.n, cols = 5, packs = [], sc = .56;
  for(let i = 0; i < n; i++){
    const p = makePack(), c = i % cols, row = Math.floor(i/cols);
    p.scale.setScalar(sc); p.position.set((c - (cols - 1)/2)*.64, row ? -.72 : .72, 0); p.userData.col = c; p.userData.base = p.position.clone();
    S.sc.add(p); packs.push(p); showGuide(p);
    G.from(p.position, {y:-7, duration:.7, delay:i*.05, ease:'back.out(1.4)'});
    G.from(p.rotation, {z:(Math.random() - .5)*.6, duration:.7, delay:i*.05});
  }
  let done = false, sx = null;
  S.onTick(t => { if(done) return; packs.forEach((p, i) => { p.rotation.y = Math.sin(t*1.2 + i*.7)*.08 + S.ptr.x*.15; }); });
  const el = S.el;
  const setF = f => packs.forEach(p => setLine(p, Math.min(1, f*cols - p.userData.col)));
  function cut(){
    if(done) return; done = true; setF(1);
    packs.forEach(p => G.to(p.rotation, {y:0, duration:.3}));
    packs.forEach((p, i) => flyCap(p, p.userData.col*.06 + (i >= cols ? .03 : 0)));
    o.onCut && o.onCut();
    const d0 = o.god ? 1.6 : .8;
    packs.forEach((p, i) => G.to(p.position, {y:-7, duration:.55, delay:d0 + i*.04, ease:'power2.in'}));
    G.delayedCall(d0 + n*.04 + .6, () => o.onDone());
  }
  let prog = 0;
  const span = () => { const a = edges(S, packs[0]), b = edges(S, packs[Math.min(cols, n) - 1]); return {l:a.l, r:b.r}; };
  el.onpointerdown = e => { if(done) return; const b = el.getBoundingClientRect(), E = span(), f0 = (e.clientX - b.left - E.l)/(E.r - E.l);
    if(f0 > .3) return; sx = 1; prog = Math.max(0, f0); el.setPointerCapture(e.pointerId); packs.forEach(squish); };
  el.onpointermove = e => { if(sx == null || done) return; const b = el.getBoundingClientRect(), E = span(), f = Math.min(1, (e.clientX - b.left - E.l)/(E.r - E.l));
    if(f > prog && f - prog < .35){ prog = f; setF(f); } if(prog >= .93) cut(); };
  el.onpointerup = () => { if(!done){ const o = {f:prog}; G.to(o, {f:0, duration:.3, onUpdate:() => setF(o.f)}); prog = 0; } sx = null; };
  return S;
}
window.P3 = {chooser, ten};
window.dispatchEvent(new Event('p3ready'));
