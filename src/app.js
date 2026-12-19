import init, { ChessEngine } from "../pkg/big_bang_chess_engine.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// 🟩 BEGINNER MAP: scene is the 3D world; game is the Rust chess-rules engine.
// 🟪 TIP: Start with renderUI() for the sidebar and renderPieces() for 3D models.
const host=document.querySelector("#scene");
const ui={
 turn:document.querySelector("#turn-name"),status:document.querySelector("#game-status"),
 count:document.querySelector("#move-count"),moves:document.querySelector("#move-list"),
 hint:document.querySelector("#hint"),sun:document.querySelector("#sun-state"),
 moon:document.querySelector("#moon-state")
};
let game,scene,camera,renderer,controls,raycaster,pointer;
let boardGroup,pieceGroup,markerGroup;
// 🟩 TURN LIGHTS: these lights follow the Sun side / Moon side turn.
let sunTurnLight,moonTurnLight,sunBackdropGlow,moonBackdropGlow;
let lightingFrame=null,lastLightingSide=null;
let selected=null,targets=[],flipped=false,pointerStart=null;
// 🟪 TIP: startupStage helps us show the actual step that failed on a phone.
let startupStage="Loading the game";

const squareSize=1,boardY=.18;
const piecePrototypeCache=new Map();
function drawFrame(){if(renderer&&scene&&camera)renderer.render(scene,camera)}

// 🟦 MATERIALS & PIECES: reusable low-poly shapes keep the scene lightweight.
function makeMaterial(color,metalness=.35,roughness=.3,emissive=0x000000){
 return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:.12});
}
function lathe(points,material,segments=32){
 const geometry=new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),segments);
 geometry.computeVertexNormals();
 return new THREE.Mesh(geometry,material);
}
function pawn(material){
 const g=new THREE.Group();
 g.add(lathe([[0,.02],[.25,.02],[.28,.08],[.22,.15],[.13,.23],[.12,.42],[.2,.49],[.18,.54],[0,.54]],material));
 const head=new THREE.Mesh(new THREE.SphereGeometry(.145,24,16),material);head.position.y=.65;g.add(head);return g;
}
function rook(material){
 const g=new THREE.Group();
 g.add(lathe([[0,.02],[.3,.02],[.34,.1],[.25,.17],[.2,.25],[.2,.66],[.28,.72],[.28,.8],[.2,.83],[.2,.91],[0,.91]],material));
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.13,4),material);cap.position.y=.96;cap.rotation.y=Math.PI/4;g.add(cap);return g;
}
function bishop(material){
 const g=new THREE.Group();
 g.add(lathe([[0,.02],[.29,.02],[.32,.1],[.23,.18],[.16,.28],[.13,.58],[.2,.69],[.19,.76],[.12,.8],[0,.8]],material));
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.105,20,14),material);orb.position.y=.88;g.add(orb);
 const slash=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,8,24),makeMaterial(0xf4d99b,.5,.25));slash.position.y=.9;slash.rotation.x=Math.PI/2;g.add(slash);return g;
}
function queen(material){
 const g=lathe([[0,.02],[.31,.02],[.35,.1],[.24,.18],[.17,.3],[.14,.65],[.23,.75],[.24,.84],[.15,.89],[.12,.96],[0,.96]],material);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const orb=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),material);orb.position.set(Math.cos(a)*.2,1.02,Math.sin(a)*.2);g.add(orb)}
 const crown=new THREE.Mesh(new THREE.SphereGeometry(.1,16,12),material);crown.position.y=1.08;g.add(crown);return g;
}
function king(material){
 const g=lathe([[0,.02],[.31,.02],[.35,.1],[.24,.18],[.17,.3],[.15,.7],[.24,.8],[.23,.9],[.13,.95],[0,.95]],material);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.3,12),material);stem.position.y=1.08;g.add(stem);
 const crossH=new THREE.Mesh(new THREE.BoxGeometry(.28,.045,.06),material);crossH.position.y=1.16;g.add(crossH);
 const crossV=new THREE.Mesh(new THREE.BoxGeometry(.06,.25,.06),material);crossV.position.y=1.17;g.add(crossV);return g;
}
function knight(material){
 const g=new THREE.Group();
 g.add(lathe([[0,.02],[.3,.02],[.34,.1],[.24,.18],[.16,.27],[.14,.42],[.22,.48],[.18,.55],[0,.55]],material));
 const neck=new THREE.Mesh(new THREE.BoxGeometry(.22,.46,.24),material);neck.position.set(0,.72,-.04);neck.rotation.x=-.22;g.add(neck);
 const head=new THREE.Mesh(new THREE.BoxGeometry(.28,.34,.32),material);head.position.set(0,.99,-.08);head.rotation.x=-.15;g.add(head);
 const muzzle=new THREE.Mesh(new THREE.ConeGeometry(.13,.25,4),material);muzzle.position.set(0,.91,-.31);muzzle.rotation.x=-Math.PI/2;g.add(muzzle);
 const ear=new THREE.Mesh(new THREE.ConeGeometry(.07,.23,4),material);ear.position.set(-.09,1.22,-.03);ear.rotation.z=-.18;g.add(ear);
 const ear2=ear.clone();ear2.position.x=.09;g.add(ear2);return g;
}
function buildPiece(type,color){
 const cacheKey=type+":"+color;
 if(piecePrototypeCache.has(cacheKey))return piecePrototypeCache.get(cacheKey).clone(true);
 const mat=makeMaterial(color=== "w"?0xf2e7ce:0x424c72,color==="w"?.45:.65,color==="w"?.26:.3,color==="w"?0x47301a:0x151a3b);
 const p=type[1];let g;
 if(p==="p")g=pawn(mat);else if(p==="r")g=rook(mat);else if(p==="n")g=knight(mat);else if(p==="b")g=bishop(mat);else if(p==="q")g=queen(mat);else g=king(mat);
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.018,8,40),makeMaterial(color==="w"?0xf5c66f:0xaeb9fa,.6,.25,color==="w"?0x9b5e1b:0x424a9b));
 ring.rotation.x=Math.PI/2;ring.position.y=.025;g.add(ring);
 piecePrototypeCache.set(cacheKey,g);
 return g.clone(true);
}
function coord(square){const file=square.charCodeAt(0)-97,rank=Number(square[1])-1;return {x:(file-3.5)*squareSize,z:(3.5-rank)*squareSize};}
function makeBoard(){
 boardGroup=new THREE.Group();scene.add(boardGroup);
 const base=new THREE.Mesh(new THREE.BoxGeometry(8.45,.32,8.45),makeMaterial(0x151b2b,.65,.32));base.position.y=0;boardGroup.add(base);
 const edge=new THREE.Mesh(new THREE.BoxGeometry(8.55,.1,8.55),makeMaterial(0x9d744b,.72,.26,0x241407));edge.position.y=-.17;boardGroup.add(edge);
 const light=makeMaterial(0xc9bda6,.18,.45),dark=makeMaterial(0x454c70,.32,.38);
 const tileGeometry=new THREE.BoxGeometry(.995,.07,.995);
 for(const [material,parity] of [[light,0],[dark,1]]){
  const tiles=new THREE.InstancedMesh(tileGeometry,material,32),dummy=new THREE.Object3D(),squares=[];let index=0;
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){if((r+f)%2!==parity)continue;dummy.position.set(f-3.5,boardY,3.5-r);dummy.updateMatrix();tiles.setMatrixAt(index++,dummy.matrix);squares.push(String.fromCharCode(97+f)+(8-r))}
  tiles.userData.squares=squares;tiles.instanceMatrix.needsUpdate=true;boardGroup.add(tiles);
 }
 const rim=new THREE.Mesh(new THREE.BoxGeometry(8.65,.06,8.65),makeMaterial(0x8d6a4b,.8,.25));rim.position.y=-.22;boardGroup.add(rim);
}
function makeStars(){
 const count=850,positions=new Float32Array(count*3);
 for(let i=0;i<count;i++){const radius=THREE.MathUtils.randFloat(8,27),theta=Math.random()*Math.PI*2,phi=Math.acos(THREE.MathUtils.randFloat(-1,1));positions[i*3]=radius*Math.sin(phi)*Math.cos(theta);positions[i*3+1]=radius*Math.cos(phi);positions[i*3+2]=radius*Math.sin(phi)*Math.sin(theta)}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
 const starfield=new THREE.Points(geo,new THREE.PointsMaterial({color:0xc5d0ef,size:.035,transparent:true,opacity:.75}));scene.add(starfield);
}

// 🟩 TURN LIGHTING: fade between warm sunlight and cool moonlight.
// This runs only when the player changes, so phones do not need a constant animation loop.
function updateTurnLighting(whiteToMove){
 const side=whiteToMove?"white":"black";
 if(side===lastLightingSide)return;
 lastLightingSide=side;
 if(lightingFrame!==null)cancelAnimationFrame(lightingFrame);
 const sunTarget=whiteToMove?5.2:0.35;
 const moonTarget=whiteToMove?0.35:4.6;
 const sunGlowTarget=whiteToMove?22:3;
 const moonGlowTarget=whiteToMove?3:17;
 const from={
  sun:sunTurnLight.intensity,moon:moonTurnLight.intensity,
  sunGlow:sunBackdropGlow.intensity,moonGlow:moonBackdropGlow.intensity
 };
 const started=performance.now(),duration=520;
 function fade(now){
  const progress=Math.min(1,(now-started)/duration);
  const eased=progress*progress*(3-2*progress);
  sunTurnLight.intensity=THREE.MathUtils.lerp(from.sun,sunTarget,eased);
  moonTurnLight.intensity=THREE.MathUtils.lerp(from.moon,moonTarget,eased);
  sunBackdropGlow.intensity=THREE.MathUtils.lerp(from.sunGlow,sunGlowTarget,eased);
  moonBackdropGlow.intensity=THREE.MathUtils.lerp(from.moonGlow,moonGlowTarget,eased);
  drawFrame();
  if(progress<1)lightingFrame=requestAnimationFrame(fade);
  else lightingFrame=null;
 }
 lightingFrame=requestAnimationFrame(fade);
}

function makeBackdrop(){
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.62,32,24),new THREE.MeshBasicMaterial({color:0xffc66e}));sun.position.set(-6,4,-5);scene.add(sun);
 sunBackdropGlow=new THREE.PointLight(0xffbd69,0,24);sunBackdropGlow.position.copy(sun.position);scene.add(sunBackdropGlow);
 const moon=new THREE.Mesh(new THREE.SphereGeometry(.52,32,24),new THREE.MeshStandardMaterial({color:0xc1c8ed,emissive:0x454c8d,emissiveIntensity:.8,roughness:.7}));moon.position.set(6,3,-4);scene.add(moon);
 moonBackdropGlow=new THREE.PointLight(0x8797ef,0,18);moonBackdropGlow.position.copy(moon.position);scene.add(moonBackdropGlow);
 // 🟩 GREEN: Each spotlight is aimed at its side of the board, not at the camera.
 // 🟪 TIP: intensity 0 means the light starts off; updateTurnLighting() fades it in.
 sunTurnLight=new THREE.SpotLight(0xffd18a,0,25,Math.PI/3,0.72,1.4);
 sunTurnLight.position.set(-5,9,6);sunTurnLight.target.position.set(0,0.15,2.7);
 scene.add(sunTurnLight,sunTurnLight.target);
 moonTurnLight=new THREE.SpotLight(0xaabaff,0,25,Math.PI/3,0.72,1.4);
 moonTurnLight.position.set(5,9,-6);moonTurnLight.target.position.set(0,0.15,-2.7);
 scene.add(moonTurnLight,moonTurnLight.target);
}
// 🟦 SCENE SETUP: camera, lights, board, and touch-friendly controls.
function initScene(){
 startupStage="Preparing the 3D scene";
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0b1223,.018);
 camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(8,10,11);
 const compact=matchMedia("(max-width: 850px)").matches;
 // 🟩 GREEN: Three.js r180 requires WebGL 2. Create a low-power-friendly context first.
 // 🟪 PURPLE TIP: "default" lets the phone/browser choose the best GPU power mode.
 const canvas=document.createElement("canvas");
 const context=canvas.getContext("webgl2",{alpha:true,antialias:!compact,powerPreference:"default",failIfMajorPerformanceCaveat:false,depth:true,stencil:false,preserveDrawingBuffer:false});
 if(!context)throw new Error("This browser did not provide WebGL 2. Update Chrome, enable hardware acceleration, and make sure Android is not in battery-saving mode.");
 renderer=new THREE.WebGLRenderer({canvas,context,antialias:!compact,alpha:true,powerPreference:"default"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,compact?1.35:1.6));
 renderer.shadowMap.enabled=false;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 host.innerHTML="";host.append(renderer.domElement);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=7;controls.maxDistance=19;controls.maxPolarAngle=Math.PI*.48;controls.target.set(0,.1,0);controls.enablePan=false;
 scene.add(new THREE.HemisphereLight(0xc8d5ff,0x242033,2.1));
 const key=new THREE.DirectionalLight(0xffe0b1,2.4);key.position.set(-5,10,7);scene.add(key);
 const fill=new THREE.DirectionalLight(0x8799ff,2.3);fill.position.set(7,6,-6);scene.add(fill);
 makeStars();makeBackdrop();makeBoard();pieceGroup=new THREE.Group();scene.add(pieceGroup);markerGroup=new THREE.Group();scene.add(markerGroup);
 raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);drawFrame()};
 new ResizeObserver(resize).observe(host);resize();
 controls.addEventListener("change",drawFrame);
 renderer.domElement.addEventListener("pointerdown",event=>{pointerStart={x:event.clientX,y:event.clientY};});
 renderer.domElement.addEventListener("pointerup",event=>{
  if(!pointerStart)return;
  const moved=Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y);
  pointerStart=null;
  // 🟪 TIP: A short tap selects a square; a drag belongs to the orbit camera.
  if(moved<8)onBoardPointer(event);
 });
 renderer.domElement.addEventListener("dblclick",e=>{e.preventDefault();controls.reset()});
 controls.update();drawFrame();
}
function clearGroup(group){while(group.children.length)group.remove(group.children[0]);}
function clearMarkers(){while(markerGroup.children.length){const child=markerGroup.children[0];markerGroup.remove(child);child.geometry?.dispose();if(Array.isArray(child.material))child.material.forEach(m=>m.dispose());else child.material?.dispose()}}
function renderPieces(){
 clearGroup(pieceGroup);
 for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){
  const square=String.fromCharCode(97+file)+rank,piece=game.piece_at(square);if(!piece)continue;
  const model=buildPiece(piece,piece[0]),pos=coord(square);model.position.set(pos.x,boardY+.015,pos.z);
  model.userData={square,piece};pieceGroup.add(model);
 }
}
function renderMarkers(){
 clearMarkers();
 // 🟩 GREEN: A thin filled outline makes each tappable square easier to read.
 // 🟪 TIP: These highlights sit just above the board so they do not flicker.
 const addZone=(square,color,opacity)=>{
  const p=coord(square),shape=new THREE.Shape();
  shape.moveTo(-.47,-.47);shape.lineTo(.47,-.47);shape.lineTo(.47,.47);shape.lineTo(-.47,.47);shape.closePath();
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(p.x,boardY+.105,p.z);markerGroup.add(mesh);
  const edge=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
   new THREE.Vector3(p.x-.47,boardY+.11,p.z-.47),new THREE.Vector3(p.x+.47,boardY+.11,p.z-.47),
   new THREE.Vector3(p.x+.47,boardY+.11,p.z+.47),new THREE.Vector3(p.x-.47,boardY+.11,p.z+.47)
  ]),new THREE.LineBasicMaterial({color,transparent:true,opacity:.95}));
  markerGroup.add(edge);
 };
 if(selected)addZone(selected,0xffd36f,.3);
 for(const s of targets){const piece=game.piece_at(s);addZone(s,piece?0xff9869:0x55e6bd,piece?.22:.2)}
}
// 🟩 UI UPDATE: this connects chess state to readable text.
function renderUI(){
 const white=game.turn()==="w",status=game.status(),count=game.moveCount();
 updateTurnLighting(white);
 ui.turn.textContent=white?"SUN SIDE":"MOON SIDE";ui.turn.style.color=white?"#f4c56f":"#b6baf5";
 ui.status.textContent=status==="checkmate"?"Checkmate":status==="stalemate"?"Stalemate":game.isCheck()?"Check!":(white?"White":"Black")+" to move";
 ui.count.textContent="MOVE "+String(count).padStart(2,"0");
 ui.sun.textContent=white?"YOUR TURN":"WAITING";ui.sun.classList.toggle("active",white);
 ui.moon.textContent=white?"WAITING":"YOUR TURN";ui.moon.classList.toggle("active",!white);
 const history=game.moveHistory();ui.moves.innerHTML="";
 if(!history.length){const li=document.createElement("li");li.className="empty";li.textContent="The first move is yours.";ui.moves.append(li)}
 for(let i=0;i<history.length;i+=2){const li=document.createElement("li");li.textContent=(i/2+1)+". "+history[i].slice(0,2)+" → "+history[i].slice(2,4)+(history[i+1]?"     "+history[i+1].slice(0,2)+" → "+history[i+1].slice(2,4):"");ui.moves.append(li)}
 ui.moves.scrollTop=ui.moves.scrollHeight;
 if(status!=="ongoing")ui.hint.textContent=status==="checkmate"?"Checkmate. The "+(white?"Moon":"Sun")+" wins. Start a new game to play again.":"Stalemate. The game is a draw.";
}
function render(){renderPieces();renderMarkers();renderUI();drawFrame()}
// 🟩 INPUT: Rust supplies legal destinations; this function handles selection.
function onBoardPointer(event){
 if(event.button!==undefined&&event.button!==0)return;
 const rect=renderer.domElement.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
 pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
 raycaster.setFromCamera(pointer,camera);
 // 🟩 GREEN: Pick against one flat board plane, then calculate the square from x/z.
 // This is more reliable on touchscreens than asking the thumb to hit tiny 3D meshes.
 const boardPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-(boardY+.035));
 const point=raycaster.ray.intersectPlane(boardPlane,new THREE.Vector3());
 if(!point||point.x< -4||point.x>=4||point.z< -4||point.z>=4)return;
 const file=Math.floor(point.x+4),row=Math.floor(4-point.z);
 if(file<0||file>7||row<0||row>7)return;
 const square=String.fromCharCode(97+file)+(8-row);
 const piece=game.piece_at(square),side=game.turn();
 if(selected&&targets.includes(square)){
  const moving=game.piece_at(selected);
  const promotion=moving==="wp"&&square[1]==="8"||moving==="bp"&&square[1]==="1"?"q":"";
  if(game.makeMove(selected,square,promotion)){selected=null;targets=[];render();return}
 }
 if(piece&&piece[0]===side){selected=square;targets=Array.from(game.legalMovesFrom(square));ui.hint.textContent="Selected "+square.toUpperCase()+". Tap a highlighted square to move."}
 else{selected=null;targets=[];ui.hint.textContent="No friendly piece on "+square.toUpperCase()+". Tap one of your pieces."}
 renderMarkers();drawFrame();
}
function reset(){game.reset();selected=null;targets=[];ui.hint.textContent="A new cosmic match. Sun moves first.";render()}
document.querySelector("#reset-game").addEventListener("click",reset);

document.querySelector("#flip-board").addEventListener("click",()=>{flipped=!flipped;camera.position.set(flipped?-8:8,10,flipped?-11:11);controls.target.set(0,.1,0);controls.update();drawFrame()});
document.querySelector("#camera-home").addEventListener("click",()=>{controls.reset();drawFrame()});
document.querySelector("#flip-view").addEventListener("click",()=>{camera.position.set(-camera.position.x,camera.position.y,-camera.position.z);controls.update();drawFrame()});
async function start(){
 startupStage="Loading the Rust/WebAssembly chess engine";
 await init();game=new ChessEngine();
 startupStage="Starting the phone graphics (WebGL 2)";
 initScene();startupStage="Drawing the chessboard";render();
}
start().catch(error=>{
 console.error("Big Bang Chess startup failed during: "+startupStage,error);
 const detail=String(error?.message||error||"Unknown startup error");
 host.innerHTML='<div class="loading"><span>☄</span><b>Could not start the 3D board.</b><small>'+startupStage+': '+detail.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]))+'</small><small>Try the latest Chrome, turn off Battery Saver, and reload.</small></div>';
 ui.status.textContent="3D engine unavailable";ui.hint.textContent=startupStage+": "+detail;
});
