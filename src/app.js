// 🟩 STARTUP SAFETY: load external modules inside start() so a failed download shows a readable error.
// 🟪 TIP: Dynamic imports let the loading screen explain whether WASM, Three.js, or graphics failed.
let init,ChessEngine,THREE,OrbitControls;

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
let boardGroup,pieceGroup,markerGroup,starfield,resizeScene;
// 🟩 TURN LIGHTS: these lights follow the Sun side / Moon side turn.
let sunTurnLight,moonTurnLight,sunBackdropGlow,moonBackdropGlow,sunDisc,moonDisc;
// 🟩 MOON ECLIPSE: reusable colors let Moon darken smoothly as her material disadvantage grows.
let moonRainMaterial,moonDarkColor,moonDarkEmissive;
let ambientLight,sunKeyLight,moonFillLight;
let lightingFrame=null,lastLightingSide=null;
let selected=null,targets=[],flipped=false,playerSide="w";
// 🟩 TURN ANIMATION: pause input while the camera gives Moon its own turn.
let turnTransition=false,whiteCameraPosition=null,turnSequence=0;
// 🟪 TIP: startupStage helps us show the actual step that failed on a phone.
let startupStage="Loading the game";

const squareSize=1,boardY=.18;
const piecePrototypeCache=new Map();
// 🟩 PERFORMANCE SETTINGS: Eco, Balanced, and Quality adjust rendering cost.
// 🟪 TIP: Eco is a good starting point for older phones and laptops.
const performanceSettings={mode:'balanced',stars:true,glow:true};
let cameraStyle='slide';
try{performanceSettings.mode=localStorage.getItem('bbc-performance')||'balanced';performanceSettings.stars=localStorage.getItem('bbc-stars')!=='false';performanceSettings.glow=localStorage.getItem('bbc-glow')!=='false';cameraStyle=localStorage.getItem('bbc-camera-style')||'slide'}catch(_storageError){}
if(!['slide','arc','fixed'].includes(cameraStyle))cameraStyle='slide';
function drawFrame(){if(renderer&&scene&&camera)renderer.render(scene,camera)}

// 🟦 MATERIALS & PIECES: reusable low-poly shapes keep the scene lightweight.
function makeMaterial(color,metalness=.35,roughness=.3,emissive=0x000000){
 return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:.12});
}
// 🟩 GREEN: A lathe spins a simple side profile into a low-poly chess body.
function lathe(points,material,segments=12){const geo=new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),segments);geo.computeVertexNormals();return new THREE.Mesh(geo,material)}
function pawn(m){const g=new THREE.Group();g.add(lathe([[0,.02],[.25,.02],[.29,.08],[.2,.19],[.13,.27],[.13,.43],[.19,.5],[.17,.55],[0,.55]],m));const c=new THREE.Mesh(new THREE.TorusGeometry(.14,.03,5,12),m);c.rotation.x=Math.PI/2;c.position.y=.54;g.add(c);const h=new THREE.Mesh(new THREE.IcosahedronGeometry(.145,1),m);h.position.y=.69;g.add(h);return g}
function rook(m){const g=new THREE.Group();g.add(lathe([[0,.02],[.29,.02],[.34,.09],[.23,.2],[.22,.69],[.29,.76],[.3,.88],[.22,.92],[0,.92]],m));for(let i=0;i<6;i++){const a=i*Math.PI/3,b=new THREE.Mesh(new THREE.BoxGeometry(.13,.16,.13),m);b.position.set(Math.cos(a)*.19,1,Math.sin(a)*.19);g.add(b)}return g}
function bishop(m,a){const g=new THREE.Group();g.add(lathe([[0,.02],[.29,.02],[.33,.1],[.23,.2],[.15,.32],[.13,.58],[.19,.7],[.1,.8],[0,.82]],m));const hat=new THREE.Mesh(new THREE.ConeGeometry(.16,.27,8),m);hat.position.y=.92;g.add(hat);const slash=new THREE.Mesh(new THREE.TorusGeometry(.105,.023,5,12),a);slash.position.y=.91;slash.rotation.x=Math.PI/2;slash.rotation.z=Math.PI/4;g.add(slash);return g}
function queen(m,a){const g=lathe([[0,.02],[.31,.02],[.35,.1],[.24,.2],[.16,.32],[.14,.7],[.23,.8],[.22,.94],[0,1]],m);for(let i=0;i<5;i++){const t=new THREE.Mesh(new THREE.ConeGeometry(.065,.22,5),m),v=i*Math.PI*2/5;t.position.set(Math.cos(v)*.19,1.09,Math.sin(v)*.19);g.add(t)}const jewel=new THREE.Mesh(new THREE.IcosahedronGeometry(.06,0),a);jewel.position.y=1.08;g.add(jewel);return g}
function king(m,a){const g=lathe([[0,.02],[.32,.02],[.36,.1],[.25,.2],[.16,.32],[.15,.74],[.24,.83],[.22,.96],[0,.99]],m);const collar=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,5,12),a);collar.rotation.x=Math.PI/2;collar.position.y=.84;g.add(collar);const v=new THREE.Mesh(new THREE.BoxGeometry(.065,.3,.07),m);v.position.y=1.25;g.add(v);const h=new THREE.Mesh(new THREE.BoxGeometry(.26,.065,.07),m);h.position.y=1.3;g.add(h);return g}
function knight(m,a){
 const g=new THREE.Group();
 g.add(lathe([[0,.02],[.3,.02],[.34,.1],[.24,.2],[.15,.3],[.14,.47],[.2,.55],[0,.58]],m));
 // 🟩 HORSE HEAD: a fuller 3D profile with a tapered muzzle, ears and flowing mane.
 // 🟪 TIP: The extruded silhouette gives the knight a readable horse profile from either side.
 const head=new THREE.Shape();
 head.moveTo(-.19,.48);head.lineTo(-.22,.72);head.lineTo(-.29,.94);head.lineTo(-.19,1.04);
 head.lineTo(-.12,.94);head.lineTo(-.04,1.13);head.lineTo(.035,1.04);
 head.lineTo(.12,.98);head.lineTo(.2,.9);head.lineTo(.29,.79);
 head.lineTo(.24,.72);head.lineTo(.15,.73);head.lineTo(.1,.61);head.lineTo(.08,.49);head.closePath();
 const geo=new THREE.ExtrudeGeometry(head,{depth:.3,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035});
 geo.translate(0,0,-.15);g.add(new THREE.Mesh(geo,m));
 const muzzle=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),m);muzzle.scale.set(.14,.085,.19);muzzle.position.set(.245,.765,0);g.add(muzzle);
 const dark=makeMaterial(0x302a31,.15,.72),mane=makeMaterial(0x252b3d,.25,.58);
 for(const side of [-1,1]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,8,6),dark);eye.position.set(.105,.91,side*.158);g.add(eye);
  const nostril=new THREE.Mesh(new THREE.SphereGeometry(.018,6,5),dark);nostril.position.set(.315,.78,side*.105);g.add(nostril);
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.055,.22,6),m);ear.position.set(-.17,1.105,side*.09);ear.rotation.z=-.18;g.add(ear);
 }
 // Short mane ridge follows the back of the neck instead of a flat cut-out edge.
 for(let i=0;i<4;i++){const tuft=new THREE.Mesh(new THREE.ConeGeometry(.065,.18,6),mane);tuft.position.set(-.19+i*.045,.91-i*.095,0);tuft.rotation.z=-.55;g.add(tuft)}
 const forelock=new THREE.Mesh(new THREE.ConeGeometry(.075,.2,6),mane);forelock.position.set(-.055,1.075,0);forelock.rotation.z=.55;g.add(forelock);
 return g;
}
function buildPiece(type,color){
 const cacheKey=type+":"+color;
 if(piecePrototypeCache.has(cacheKey))return piecePrototypeCache.get(cacheKey).clone(true);
 const mat=makeMaterial(color=== "w"?0xf2e7ce:0x424c72,color==="w"?.45:.65,color==="w"?.26:.3,color==="w"?0x47301a:0x151a3b);
 const p=type[1];let g;
 const accent=makeMaterial(color==="w"?0xc58b3f:0x9da9e8,.55,.28);if(p==="p")g=pawn(mat);else if(p==="r")g=rook(mat);else if(p==="n")g=knight(mat,accent);else if(p==="b")g=bishop(mat,accent);else if(p==="q")g=queen(mat,accent);else g=king(mat,accent);
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.022,8,48),makeMaterial(color==="w"?0xf5c66f:0xaeb9fa,.6,.25,color==="w"?0x9b5e1b:0x424a9b));
 ring.rotation.x=Math.PI/2;ring.position.y=.025;ring.userData.isSelectionRing=true;g.add(ring);
 piecePrototypeCache.set(cacheKey,g);
 return g.clone(true);
}
// 🟩 BOARD COORDINATES: rank 8 is the far (+Z) edge; rank 1 is the near (-Z) edge.
 // 🟪 TIP: Keep this formula aligned with makeBoard() and onBoardPointer() or pieces won't sit under their taps.
function coord(square){const file=square.charCodeAt(0)-97,rank=Number(square[1]);return {x:(file-3.5)*squareSize,z:(rank-4.5)*squareSize};}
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
// 🟩 DISTANT STARFIELD: each tiny star has its own phase and gentle twinkle speed.
// 🟪 TIP: The shader animates 850 points together in one draw call to keep it light on phones.
let starMaterial=null,starAnimationFrame=0,starClockStart=0;
// 🟩 ENDGAME SKY: rain falls around Moon while Sun's little orbiting fireballs shed sparks.
let endgameSkyGroup=null,endgameSkyFrame=0,endgameSkyActive=false,endgameSkyStart=0;
let moonRainGeometry=null,sunBurstGeometry=null,moonRainPositions=null,sunBurstPositions=null;
// 🟩 MOOD EFFECTS: Sun's celebration brightness scales with its material lead.
let moonRainEffect=null,sunVictoryEffect=null,sunSparkMaterial=null;
const sunOrbitBalls=[];
function makeEndgameSky(){
 endgameSkyGroup=new THREE.Group();scene.add(endgameSkyGroup);
 // Moon rain: fine blue-white streaks falling in a curtain around her side of the sky.
 const rainCount=150;moonRainPositions=new Float32Array(rainCount*6);
 for(let i=0;i<rainCount;i++){
  const x=THREE.MathUtils.randFloat(1.4,4.4),z=THREE.MathUtils.randFloat(0.2,5.2),y=THREE.MathUtils.randFloat(4.2,10.5);
  const k=i*6;moonRainPositions[k]=x;moonRainPositions[k+1]=y;moonRainPositions[k+2]=z;
  moonRainPositions[k+3]=x-.055;moonRainPositions[k+4]=y-.32;moonRainPositions[k+5]=z;
 }
 moonRainGeometry=new THREE.BufferGeometry();moonRainGeometry.setAttribute("position",new THREE.BufferAttribute(moonRainPositions,3));
 moonRainMaterial=new THREE.LineBasicMaterial({color:0xa9c8ff,transparent:true,opacity:.62});
 const rain=new THREE.LineSegments(moonRainGeometry,moonRainMaterial);
 moonRainEffect=rain;endgameSkyGroup.add(rain);
 // 🟩 SUN VICTORY GROUP: keep all of Sun's celebration effects together for easy mood control.
 sunVictoryEffect=new THREE.Group();endgameSkyGroup.add(sunVictoryEffect);
 // Sun's orbit balls: tiny glowing spheres travel around the Sun and release outward sparks.
 const sunCenter=new THREE.Vector3(-2.7,7.5,-2.6);
 for(let i=0;i<5;i++){
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),new THREE.MeshBasicMaterial({color:i%2?0xffd078:0xff8b36}));
  ball.userData={phase:i*Math.PI*2/5,radius:.95+i*.075};sunVictoryEffect.add(ball);sunOrbitBalls.push(ball);
 }
 const sparkCount=115;sunBurstPositions=new Float32Array(sparkCount*3);
 for(let i=0;i<sparkCount;i++){
  const a=Math.random()*Math.PI*2,elevation=THREE.MathUtils.randFloat(-.8,.8),radius=THREE.MathUtils.randFloat(.35,1.5);
  const k=i*3;sunBurstPositions[k]=sunCenter.x+Math.cos(a)*radius;
  sunBurstPositions[k+1]=sunCenter.y+Math.sin(elevation)*radius;
  sunBurstPositions[k+2]=sunCenter.z+Math.sin(a)*radius;
 }
 sunBurstGeometry=new THREE.BufferGeometry();sunBurstGeometry.setAttribute("position",new THREE.BufferAttribute(sunBurstPositions,3));
 // 🟩 Keep the spark material so the mood controller can brighten it without rebuilding geometry.
 sunSparkMaterial=new THREE.PointsMaterial({color:0xffad48,size:.075,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
 sunVictoryEffect.add(new THREE.Points(sunBurstGeometry,sunSparkMaterial));
 endgameSkyGroup.visible=false;
}
function animateEndgameSky(now){
 if(!endgameSkyActive||!renderer)return;
 if(!endgameSkyStart)endgameSkyStart=now;
 const t=(now-endgameSkyStart)*.001;
 // Orbiting fireballs gently circle Sun; a pulsing radius makes them feel alive.
 for(const ball of sunOrbitBalls){
  const a=t*.72+ball.userData.phase,r=ball.userData.radius+Math.sin(t*2+ball.userData.phase)*.07;
  ball.position.set(-2.7+Math.cos(a)*r,7.5+Math.sin(a*1.3)*.42,-2.6+Math.sin(a)*r);
 }
 // Recycle rain only while Moon is behind; hidden effects do not spend time updating.
 if(moonRainEffect?.visible)for(let i=0;i<moonRainPositions.length;i+=6){
  moonRainPositions[i+1]-=.075;moonRainPositions[i+4]-=.075;
  if(moonRainPositions[i+1]<3.6){
   const x=THREE.MathUtils.randFloat(1.4,4.4),z=THREE.MathUtils.randFloat(.2,5.2),y=THREE.MathUtils.randFloat(8.2,11);
   moonRainPositions[i]=x;moonRainPositions[i+1]=y;moonRainPositions[i+2]=z;
   moonRainPositions[i+3]=x-.055;moonRainPositions[i+4]=y-.32;moonRainPositions[i+5]=z;
  }
 }
 if(moonRainEffect?.visible)moonRainGeometry.attributes.position.needsUpdate=true;
 // Sparks expand from the Sun's orbit only while Sun has the material lead.
 if(sunVictoryEffect?.visible)for(let i=0;i<sunBurstPositions.length;i+=3){
  const k=i/3,a=k*2.39996+t*.13,cycle=((k*.618+t*.42)%1),r=.25+cycle*1.05;
  sunBurstPositions[i]=-2.7+Math.cos(a)*r;
  sunBurstPositions[i+1]=7.5+Math.sin(a*1.7)*r*.72;
  sunBurstPositions[i+2]=-2.6+Math.sin(a)*r;
 }
 if(sunVictoryEffect?.visible)sunBurstGeometry.attributes.position.needsUpdate=true;
 drawFrame();endgameSkyFrame=requestAnimationFrame(animateEndgameSky);
}
function setEndgameSkyActive(active,advantage=0){
 if(!endgameSkyGroup)return;
 // 🟩 MATERIAL MOOD: advantage is Black/Moon material minus White/Sun material.
 // A negative score means Sun is ahead, so Moon's rain and Sun's celebration appear together.
 endgameSkyActive=active;endgameSkyGroup.visible=active;
 const sunIsWinning=advantage<=-2;
 const moonIsLosing=advantage>=2;
 // 🟩 Scale Sun's celebration smoothly as its material lead grows.
 const lead=Math.max(0,-advantage);
 const strength=THREE.MathUtils.clamp((lead-2)/8,0,1);
 // 🟩 LUNAR ECLIPSE: Moon darkens progressively when she falls behind, then brightens on recovery.
 const moonStrength=active?THREE.MathUtils.clamp((advantage-2)/8,0,1):0;
 if(moonDisc?.material){
  moonDisc.material.color.set(0xc1c8ed).lerp(moonDarkColor,moonStrength);
  moonDisc.material.emissive.set(0x454c8d).lerp(moonDarkEmissive,moonStrength);
  moonDisc.material.emissiveIntensity=THREE.MathUtils.lerp(.8,.12,moonStrength);
 }
 if(moonRainMaterial)moonRainMaterial.opacity=THREE.MathUtils.lerp(.48,.92,moonStrength);
 if(moonRainEffect)moonRainEffect.visible=active&&moonIsLosing;
 if(sunVictoryEffect){
  sunVictoryEffect.visible=active&&sunIsWinning;
  sunVictoryEffect.scale.setScalar(1+strength*.65);
 }
 if(sunSparkMaterial){
  sunSparkMaterial.opacity=.45+strength*.5;
  sunSparkMaterial.size=.055+strength*.065;
 }
 if(active){
  if(!endgameSkyFrame){endgameSkyStart=0;endgameSkyFrame=requestAnimationFrame(animateEndgameSky)}
 }else{
  if(endgameSkyFrame)cancelAnimationFrame(endgameSkyFrame);
  endgameSkyFrame=0;drawFrame();
 }
}
function makeStars(){
 const count=850,positions=new Float32Array(count*3),phases=new Float32Array(count),strengths=new Float32Array(count);
 for(let i=0;i<count;i++){
  const radius=THREE.MathUtils.randFloat(8,27),theta=Math.random()*Math.PI*2,phi=Math.acos(THREE.MathUtils.randFloat(-1,1));
  positions[i*3]=radius*Math.sin(phi)*Math.cos(theta);positions[i*3+1]=radius*Math.cos(phi);positions[i*3+2]=radius*Math.sin(phi)*Math.sin(theta);
  phases[i]=Math.random()*Math.PI*2;strengths[i]=THREE.MathUtils.randFloat(.35,1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
 geo.setAttribute("aPhase",new THREE.BufferAttribute(phases,1));
 geo.setAttribute("aStrength",new THREE.BufferAttribute(strengths,1));
 starMaterial=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{uTime:{value:0}},
  vertexShader:`attribute float aPhase;attribute float aStrength;uniform float uTime;varying float vAlpha;
   void main(){
    float shimmer=0.5+0.5*sin(uTime*(0.65+aStrength*0.85)+aPhase);
    vAlpha=(0.12+0.42*shimmer)*aStrength;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*mvPosition;
    gl_PointSize=1.0+1.25*shimmer;
   }`,
  fragmentShader:`varying float vAlpha;
   void main(){
    vec2 p=gl_PointCoord-vec2(0.5);
    float circle=1.0-smoothstep(0.18,0.5,length(p));
    gl_FragColor=vec4(0.72,0.80,1.0,vAlpha*circle);
   }`
 });
 starfield=new THREE.Points(geo,starMaterial);scene.add(starfield);
}
function animateStars(now){
 if(!performanceSettings.stars||!starMaterial||!renderer)return;
 if(!starClockStart)starClockStart=now;
 starMaterial.uniforms.uTime.value=(now-starClockStart)*0.001;
 drawFrame();
 starAnimationFrame=requestAnimationFrame(animateStars);
}
function startStarTwinkle(){
 if(!performanceSettings.stars||starAnimationFrame)return;
 starClockStart=0;starAnimationFrame=requestAnimationFrame(animateStars);
}
function stopStarTwinkle(){
 if(starAnimationFrame)cancelAnimationFrame(starAnimationFrame);
 starAnimationFrame=0;
}

// 🟩 TURN-BASED CELESTIAL LIGHTING: only the active side gets its full-color glow.
// 🟪 TIP: Sun's disc is also muted on Moon's turn; changing lights alone would leave it bright yellow.
function updateTurnLighting(whiteTurn=game?.turn()==="w"){
 const glow=performanceSettings.glow;
 if(sunBackdropGlow)sunBackdropGlow.intensity=whiteTurn&&glow?16:0;
 if(sunTurnLight)sunTurnLight.intensity=whiteTurn&&glow?3.1:0;
 if(sunKeyLight)sunKeyLight.intensity=whiteTurn?2.4:.18;
 if(ambientLight)ambientLight.intensity=whiteTurn?2.1:.55;
 if(moonFillLight)moonFillLight.intensity=whiteTurn?2.3:2.8;
 if(moonTurnLight)moonTurnLight.intensity=!whiteTurn&&glow?3.5:0;
 if(moonBackdropGlow)moonBackdropGlow.intensity=!whiteTurn&&glow?14:0;
 if(sunDisc?.material?.color)sunDisc.material.color.set(whiteTurn?0xffc66e:0x514b65);
 drawFrame();
}

function makeBackdrop(){
 sunDisc=new THREE.Mesh(new THREE.SphereGeometry(.62,32,24),new THREE.MeshBasicMaterial({color:0xffc66e}));sunDisc.position.set(-2.7,7.5,-2.6);scene.add(sunDisc);
 sunBackdropGlow=new THREE.PointLight(0xffa52f,16,24);sunBackdropGlow.position.copy(sunDisc.position);scene.add(sunBackdropGlow);
 moonDisc=new THREE.Mesh(new THREE.SphereGeometry(.52,32,24),new THREE.MeshStandardMaterial({color:0xc1c8ed,emissive:0x454c8d,emissiveIntensity:.8,roughness:.7}));
 moonDisc.position.set(2.7,7.5,2.6);scene.add(moonDisc);
 // 🟩 Reuse these colors instead of allocating new materials on every board update.
 moonDarkColor=new THREE.Color(0x28243f);moonDarkEmissive=new THREE.Color(0x100d25);
 moonBackdropGlow=new THREE.PointLight(0x8797ef,14,18);moonBackdropGlow.position.copy(moonDisc.position);scene.add(moonBackdropGlow);
 makeEndgameSky();
 // 🟩 GREEN: Sun hangs above White's half; Moon hangs above Black's half.
 // 🟪 TIP: Their warm and cool spotlights point down at their own ranks.
 sunTurnLight=new THREE.SpotLight(0xffad42,3.1,25,Math.PI/3,0.72,1.4);
 sunTurnLight.position.set(-2.8,8.5,-2.8);sunTurnLight.target.position.set(0,0.15,-2.25);
 scene.add(sunTurnLight,sunTurnLight.target);
 moonTurnLight=new THREE.SpotLight(0xaabaff,2.6,25,Math.PI/3,0.72,1.4);
 moonTurnLight.position.set(2.8,8.5,2.8);moonTurnLight.target.position.set(0,0.15,2.25);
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
 ambientLight=new THREE.HemisphereLight(0xc8d5ff,0x242033,2.1);scene.add(ambientLight);
 sunKeyLight=new THREE.DirectionalLight(0xffe0b1,2.4);sunKeyLight.position.set(-5,10,7);scene.add(sunKeyLight);
 moonFillLight=new THREE.DirectionalLight(0x8799ff,2.3);moonFillLight.position.set(7,6,-6);scene.add(moonFillLight);
 makeStars();makeBackdrop();makeBoard();pieceGroup=new THREE.Group();scene.add(pieceGroup);markerGroup=new THREE.Group();scene.add(markerGroup);
 raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();
 resizeScene=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);drawFrame()};
 new ResizeObserver(resizeScene).observe(host);resizeScene();
 controls.addEventListener("change",drawFrame);
 // 🟩 TAP INPUT: detect a short pointer press/release as a board tap.
 // OrbitControls still receives the same events and handles camera drags.
 // 🟪 TIP: A movement threshold stops a camera orbit from accidentally selecting a square.
 // 🟩 BOARD TAP: let the browser synthesize click after a completed tap.
 // OrbitControls owns pointer drags for camera rotation; clicks select/move pieces.
 // 🟪 TIP: This avoids pointer-capture differences between Android, iOS and desktop.
 renderer.domElement.addEventListener("click",event=>onBoardPointer(event),true);
 renderer.domElement.addEventListener("dblclick",e=>{e.preventDefault();controls.reset()});
 controls.update();drawFrame();
}
function clearGroup(group){while(group.children.length)group.remove(group.children[0]);}
function clearMarkers(){while(markerGroup.children.length){const child=markerGroup.children[0];markerGroup.remove(child);child.geometry?.dispose();if(Array.isArray(child.material))child.material.forEach(m=>m.dispose());else child.material?.dispose()}}
// 🟩 PIECE GLOW: each chess kind gets its own color when selected.
// 🟪 TIP: We clone selected materials so the glow never leaks onto other pieces.
const pieceGlowColors={p:0xffd36f,r:0x55e6bd,n:0xb69cff,b:0x7dbbff,q:0xff83d0,k:0xfff0b0};
// 🟩 SELECTED MATERIAL CLEANUP: only temporary glow copies are disposed.
let selectedGlowMaterials=[];
function renderPieces(){
 selectedGlowMaterials.forEach(material=>material.dispose());
 selectedGlowMaterials=[];
 clearGroup(pieceGroup);
 for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){
  const square=String.fromCharCode(97+file)+rank,piece=game.piece_at(square);if(!piece)continue;
  const model=buildPiece(piece,piece[0]),pos=coord(square);model.position.set(pos.x,boardY+.015,pos.z);
  if(square===selected){
   const glow=pieceGlowColors[piece[1]]||0xffd36f;
   model.traverse(object=>{
    if(!object.isMesh)return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    const glowing=materials.map(material=>{
     const copy=material.clone();
     if(copy.emissive){copy.emissive.setHex(glow);copy.emissiveIntensity=object.userData.isSelectionRing?2.8:1.15}
     if(object.userData.isSelectionRing){copy.color.setHex(glow);copy.transparent=true;copy.opacity=1}
     selectedGlowMaterials.push(copy);
     return copy;
    });
    object.material=Array.isArray(object.material)?glowing:glowing[0];
   });
   model.scale.setScalar(1.055);
  }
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
// 🟩 CHARACTER VOICES: Sun and Moon have rotating lines, not static side labels.
 // 🟪 TIP: Add new entries to these lists to give each cosmic character more personality.
const characterVoices={
 sun:[
  ["SUN BURSTING WITH ENERGY","What a beautiful day for a brilliant move! ☀️"],
  ["SUN IS THINKING","A little strategy… let me see what shines brightest."],
  ["SUN FEELS BRILLIANT","The stars are aligning in my favor!"],
  ["SUN IS FIRED UP","Let's light up this chessboard!"],
  ["SUN HAS A PLAN","Every little move is part of my grand design."],
  ["SUN IS GLOWING","A bright idea is coming…"],
  ["SUN FEELS LUCKY","The cosmos feels especially kind today."],
  ["SUN IS PLOTTING","Hmm… there may be more than one way to shine."],
  ["SUN READY TO SHINE","Rise and shine. It's my move!"],
  ["SUN IS CONFIDENT","Nothing but clear skies ahead… I hope."]
 ],
 moonWake:[
  ["MOON IS WAKING UP","Yaaawn… did somebody make a move? 🌙"],
  ["MOON STIRS","The night is young… give me a moment."],
  ["MOON IS RUBBING ITS EYES","Was that a chess move or a shooting star?"],
  ["MOON IS EMERGING","Alright, alright… I'm awake."]
 ],
 moonPuzzled:[
  ["MOON IS PUZZLED","Hmm… what is Sun planning?"],
  ["MOON SCRATCHES ITS HEAD","That's an interesting little move…"],
  ["MOON IS SUSPICIOUS","I have a feeling Sun is up to something."],
  ["MOON IS CONFUSED","Wait… let me look at that again."]
 ],
 moonThinking:[
  ["MOON IS THINKING","Let me consult the stars…"],
  ["MOON STUDIES THE BOARD","Every shadow hides a possibility."],
  ["MOON IS CALCULATING","One moment. The night sky is full of options."],
  ["MOON PONDERS","A quiet move can make a loud statement."]
 ],
 moonReply:[
  ["MOON MAKES ITS MOVE","The night has made its choice."],
  ["MOON STRIKES BACK","A little moonlight mischief!"],
  ["MOON HAS A PLAN","Let's see how Sun likes this."],
  ["MOON IS PLEASED","Hehe… didn't see that coming, did you?"],
  ["MOON PLAYS IT COOL","Just a tiny move beneath the stars."]
 ],
 // 🟩 ENDGAME PERSONALITIES: the closer the match gets to its finale, the more intense the characters become.
 sunEndgame:[
  ["SUN IS BURNING BRIGHT","No more warm-ups. Let's make this move count! ☀️"],
  ["SUN IS TURNING FIERY","I won't fade quietly into the night!"],
  ["SUN IS GATHERING FIRE","Every last ray of light is going into this move!"],
  ["SUN IS FIGHTING BACK","You may have the shadows, Moon, but I've still got a spark!"],
  ["SUN IS INTENSE","The cosmos is watching. I cannot miss this chance."]
 ],
 sunDesperate:[
  ["SUN IS RUNNING HOT","I'm not out yet. Not by a long shot!"],
  ["SUN IS FIGHTING FOR LIGHT","One brilliant move can change everything!"],
  ["SUN IS UNDER PRESSURE","Alright… deep breath. Find the way through."]
 ],
 moonWinning:[
  ["MOON IS SMIRKING","Oh, Sun… this is getting rather interesting. 🌙"],
  ["MOON IS FEELING SLY","I do love it when the stars fall into place."],
  ["MOON HAS A SECRET","Would you like to see what happens next? Hehe."],
  ["MOON IS TEASING","Careful, Sun. You're looking a little… overheated."],
  ["MOON IS QUIETLY CONFIDENT","No need to hurry. The night is on my side."],
  ["MOON IS PLAYING IT COOL","Oh, I'm not worried. Are you?"]
 ],
 moonClimax:[
  ["MOON IS FOCUSED","The final pages of this little story are being written."],
  ["MOON IS CALCULATING","No more drifting. Every square matters now."],
  ["MOON IS WATCHFUL","One careless step could change the whole night."]
 ]
};
const lastVoiceIndex={sun:-1,moonWake:-1,moonPuzzled:-1,moonThinking:-1,moonReply:-1};
function saySomething(group){
 const lines=characterVoices[group],previous=lastVoiceIndex[group];
 let index=Math.floor(Math.random()*lines.length);
 if(lines.length>1&&index===previous)index=(index+1+Math.floor(Math.random()*(lines.length-1)))%lines.length;
 lastVoiceIndex[group]=index;
 return lines[index];
}
// 🟩 MATCH MOOD: count material on the board to detect a genuine endgame and who is ahead.
 // 🟪 TIP: This is a lightweight material estimate, not a full chess-engine evaluation.
function getMatchMood(){
 const values={p:1,n:3,b:3,r:5,q:9};
 const material={w:0,b:0},pieces={w:0,b:0};
 for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){
  const square=String.fromCharCode(97+file)+rank,piece=game.piece_at(square);
  if(!piece)continue;
  const side=piece[0],kind=piece[1];
  if(kind!=="k")pieces[side]++;
  material[side]+=values[kind]||0;
 }
 const totalPieces=pieces.w+pieces.b;
 const endgame=totalPieces<=10||game.moveCount()>=30;
 const advantage=material.b-material.w;
 setEndgameSkyActive(endgame,advantage);
 return {endgame,advantage,totalPieces};
}
function characterMoodGroup(side,phase){
 const mood=getMatchMood();
 if(!mood.endgame)return side==="w"?"sun":phase;
 if(side==="w"){
  return mood.advantage<=-2?"sunDesperate":"sunEndgame";
 }
 if(mood.advantage>=2)return "moonWinning";
 return "moonClimax";
}
let announcedCharacterTurn=null;
function showCharacterLine(group){
 const [headline,line]=saySomething(group);
 ui.turn.textContent=headline;
 ui.hint.textContent=line;
}
function showTurnCharacterLine(side,phase){
 showCharacterLine(characterMoodGroup(side,phase));
}
 
// 🟩 UI UPDATE: this connects chess state to readable text.
function renderUI(){
 const white=game.turn()==="w",status=game.status(),count=game.moveCount();
 const resultOverlay=document.querySelector("#result-overlay");
 if(resultOverlay){
  const finished=status!=="ongoing";
  resultOverlay.hidden=!finished;
  if(finished){
   const heading=document.querySelector("#result-heading"),detail=document.querySelector("#result-detail");
   heading.textContent=status==="checkmate"?"CHECKMATE!":"STALEMATE";
   detail.textContent=status==="checkmate"?(white?"Moon wins! The Sun has been checkmated.":"Sun wins! The Moon has been checkmated."):"A draw. Neither side can make a legal move.";
  }
 }
 updateTurnLighting(white);
 ui.turn.style.color=white?"#f4c56f":"#b6baf5";
 if(white&&announcedCharacterTurn!=="sun"){showTurnCharacterLine("w","sun");announcedCharacterTurn="sun"}
 if(!white)announcedCharacterTurn="moon";
 ui.status.textContent=status==="checkmate"?"Checkmate":status==="stalemate"?"Stalemate":game.isCheck()?"Check!":(white?"White":"Black")+" to move";
 ui.count.textContent="MOVE "+String(count).padStart(2,"0");
 ui.sun.textContent=white?"GLOWING":"RECHARGING";ui.sun.classList.toggle("active",white);
 ui.moon.textContent=white?"DREAMING":"AWAKE";ui.moon.classList.toggle("active",!white);
 const history=game.moveHistory();ui.moves.innerHTML="";
 if(!history.length){const li=document.createElement("li");li.className="empty";li.textContent="The first move is yours.";ui.moves.append(li)}
 for(let i=0;i<history.length;i+=2){const li=document.createElement("li");li.textContent=(i/2+1)+". "+history[i].slice(0,2)+" → "+history[i].slice(2,4)+(history[i+1]?"     "+history[i+1].slice(0,2)+" → "+history[i+1].slice(2,4):"");ui.moves.append(li)}
 ui.moves.scrollTop=ui.moves.scrollHeight;
 if(status!=="ongoing")ui.hint.textContent=status==="checkmate"?"CHECKMATE! "+(white?"Moon":"Sun")+" wins.":"STALEMATE — the game is a draw.";
}
function render(){renderPieces();renderMarkers();renderUI();drawFrame()}
// 🟩 CAMERA TRANSITION: a short, comfortable move instead of a full 180-degree spin.
 // 🟪 TIP: The selected style changes the destination; this animation eases between two nearby views.
function animateCameraTo(destination,duration=1350){
 return new Promise(resolve=>{
  const target=controls.target.clone(),start=camera.position.clone();
  const began=performance.now();
  const tick=now=>{
   const raw=Math.min(1,(now-began)/duration);
   const eased=raw*raw*(3-2*raw);
   camera.position.lerpVectors(start,destination,eased);
   // A tiny lift adds depth to the arc without making the horizon roll or spin.
   camera.position.y+=Math.sin(Math.PI*eased)*0.16;
   camera.lookAt(target);controls.update();drawFrame();
   if(raw<1)requestAnimationFrame(tick);else{camera.position.copy(destination);camera.lookAt(target);controls.update();drawFrame();resolve()}
  };
  requestAnimationFrame(tick);
 });
}
// 🟩 CAMERA STYLE: calculate a small destination change around the board.
// Slide is almost stationary, Arc moves a little farther, and Fixed does not move.
function cameraDestinationForTurn(position){
 const target=controls.target.clone(),offset=position.clone().sub(target);
 const angle=cameraStyle==='arc'?THREE.MathUtils.degToRad(32):cameraStyle==='slide'?THREE.MathUtils.degToRad(12):0;
 const zoom=cameraStyle==='slide'?0.975:1;
 offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle).multiplyScalar(zoom);
 return target.add(offset);
}
function transitionCameraTo(destination,duration=1350){
 if(cameraStyle==='fixed')return Promise.resolve();
 return animateCameraTo(destination,duration);
}
// 🟩 CELESTIAL LIGHTING: fade the Sun down and let Moon's cool light take over.
 // 🟪 TIP: The board dims gradually, so the turn change feels atmospheric rather than abrupt.
function animateTurnLighting(moonSide,duration=1050){
 const glow=performanceSettings.glow;
 const values=[
  [sunBackdropGlow,sunBackdropGlow?.intensity??0,!moonSide&&glow?16:0],
  [sunTurnLight,sunTurnLight?.intensity??0,!moonSide&&glow?3.1:0],
  [ambientLight,ambientLight?.intensity??0,moonSide?0.55:2.1],
  [sunKeyLight,sunKeyLight?.intensity??0,moonSide?0.18:2.4],
  [moonFillLight,moonFillLight?.intensity??0,moonSide?2.8:2.3],
  [moonTurnLight,moonTurnLight?.intensity??0,moonSide&&glow?3.5:0],
  [moonBackdropGlow,moonBackdropGlow?.intensity??0,moonSide&&glow?14:0]
 ];
 const sunColor=sunDisc?.material?.color?.clone();
 const targetSunColor=new THREE.Color(moonSide?0x514b65:0xffc66e);
 return new Promise(resolve=>{
  const began=performance.now();
  const tick=now=>{
   const raw=Math.min(1,(now-began)/duration),t=raw*raw*(3-2*raw);
   for(const [light,from,to] of values)if(light)light.intensity=THREE.MathUtils.lerp(from,to,t);
   if(sunColor&&sunDisc?.material)sunDisc.material.color.copy(sunColor).lerp(targetSunColor,t);
   drawFrame();
   if(raw<1)requestAnimationFrame(tick);else resolve();
  };
  requestAnimationFrame(tick);
 });
}
function animatePieceFrom(from,to,duration=680){
 const model=pieceGroup.children.find(item=>item.userData.square===to);
 if(!model)return Promise.resolve();
 const start=coord(from),end=coord(to),baseY=boardY+.015;
 model.position.set(start.x,baseY,start.z);
 return new Promise(resolve=>{
  const began=performance.now();
  const tick=now=>{
   const raw=Math.min(1,(now-began)/duration),t=raw*raw*(3-2*raw);
   model.position.x=THREE.MathUtils.lerp(start.x,end.x,t);
   model.position.z=THREE.MathUtils.lerp(start.z,end.z,t);
   model.position.y=baseY+Math.sin(t*Math.PI)*.28;
   drawFrame();
   if(raw<1)requestAnimationFrame(tick);else{model.position.set(end.x,baseY,end.z);drawFrame();resolve()}
  };
  requestAnimationFrame(tick);
 });
}
async function playComputerTurn(){
 const side=game.turn(),isMoon=side==="b",sequence=++turnSequence;
 turnTransition=true;selected=null;targets=[];
 setCameraStyleControlsDisabled(true);controls.enabled=false;
 const startingCamera=camera.position.clone();
 if(isMoon){
  whiteCameraPosition=startingCamera;
  showTurnCharacterLine("b","moonWake");ui.status.textContent="Moon is waking up…";ui.moon.textContent="WAKING UP";announcedCharacterTurn="moon";
 }else{
  showTurnCharacterLine("w","sun");ui.status.textContent="Sun is considering its move…";ui.sun.textContent="THINKING";announcedCharacterTurn="sun";
 }
 await Promise.all([
  transitionCameraTo(cameraDestinationForTurn(startingCamera),1100),
  animateTurnLighting(isMoon,1200)
 ]);
 if(sequence!==turnSequence)return;
 if(isMoon){
  showTurnCharacterLine("b","moonPuzzled");ui.moon.textContent="PUZZLED";
 }else{
  showTurnCharacterLine("w","sunEndgame");ui.sun.textContent="GATHERING LIGHT";
 }
 await new Promise(resolve=>setTimeout(resolve,isMoon?700:650));
 if(sequence!==turnSequence)return;
 if(isMoon){showTurnCharacterLine("b","moonThinking");ui.moon.textContent="THINKING"}
 const moved=game.computerMove();
 if(moved){
  const history=game.moveHistory(),last=history[history.length-1];
  renderPieces();renderMarkers();
  const [title,line]=saySomething(isMoon?characterMoodGroup("b","moonReply"):characterMoodGroup("w","sun"));
  ui.turn.textContent=title;ui.hint.textContent=line+" ("+last.slice(0,2).toUpperCase()+" → "+last.slice(2,4).toUpperCase()+")";
  await animatePieceFrom(last.slice(0,2),last.slice(2,4));
 }else render();
 if(sequence!==turnSequence)return;
 await new Promise(resolve=>setTimeout(resolve,250));
 await Promise.all([
  transitionCameraTo(startingCamera,1100),
  animateTurnLighting(false,1200)
 ]);
 if(sequence!==turnSequence)return;
 whiteCameraPosition=null;turnTransition=false;setCameraStyleControlsDisabled(false);controls.enabled=true;render();
}
// 🟩 INPUT: Rust supplies legal destinations; this function handles selection.
function onBoardPointer(event){
 if(turnTransition||game.status()!=="ongoing"||game.turn()!==playerSide||event.button!==undefined&&event.button!==0)return;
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
  if(game.makeMove(selected,square,promotion)){selected=null;targets=[];render();if(game.status()==="ongoing"&&game.turn()!==playerSide){void playComputerTurn()}return}
 }
 if(piece&&piece[0]===side){selected=square;targets=Array.from(game.legalMovesFrom(square));ui.hint.textContent="Selected "+square.toUpperCase()+". Tap a highlighted square to move."}
 else{selected=null;targets=[];ui.hint.textContent="No friendly piece on "+square.toUpperCase()+". Tap one of your pieces."}
 renderPieces();renderMarkers();drawFrame();
}

function applyPerformanceMode(mode){
 if(!['eco','balanced','quality'].includes(mode))mode='balanced';
 performanceSettings.mode=mode;
 const compact=matchMedia('(max-width: 850px)').matches;
 const cap=mode==='eco'?1:mode==='quality'?2:(compact?1.35:1.6);
 if(renderer)renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,cap));
 if(resizeScene)resizeScene();
 try{localStorage.setItem('bbc-performance',mode)}catch(_storageError){}
 document.querySelectorAll('[data-performance]').forEach(button=>{
  const active=button.dataset.performance===mode;
  button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
 });
}
function applySceneToggles(){
 if(starfield)starfield.visible=performanceSettings.stars;
 if(performanceSettings.stars)startStarTwinkle();else stopStarTwinkle();
 const glow=performanceSettings.glow;
 updateTurnLighting(game?.turn()==="w");
 const sb=document.querySelector('#stars-toggle'),gb=document.querySelector('#glow-toggle');
 if(sb){sb.classList.toggle('selected',performanceSettings.stars);sb.setAttribute('aria-pressed',String(performanceSettings.stars))}
 if(gb){gb.classList.toggle('selected',performanceSettings.glow);gb.setAttribute('aria-pressed',String(performanceSettings.glow))}
 try{localStorage.setItem('bbc-stars',String(performanceSettings.stars));localStorage.setItem('bbc-glow',String(performanceSettings.glow))}catch(_storageError){}
 drawFrame();
}
function applyCameraStyle(style){
 if(!['slide','arc','fixed'].includes(style))style='slide';
 cameraStyle=style;
 try{localStorage.setItem('bbc-camera-style',style)}catch(_storageError){}
 document.querySelectorAll('[data-camera-style]').forEach(button=>{
  const active=button.dataset.cameraStyle===style;
  button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
 });
}
function setCameraStyleControlsDisabled(disabled){
 document.querySelectorAll('[data-camera-style]').forEach(button=>{button.disabled=disabled});
}
function wireExperienceControls(){
 document.querySelectorAll('[data-camera-style]').forEach(button=>button.addEventListener('click',()=>applyCameraStyle(button.dataset.cameraStyle)));
 applyCameraStyle(cameraStyle);
 document.querySelectorAll('[data-performance]').forEach(button=>button.addEventListener('click',()=>applyPerformanceMode(button.dataset.performance)));
 document.querySelector('#stars-toggle').addEventListener('click',()=>{performanceSettings.stars=!performanceSettings.stars;applySceneToggles()});
 document.querySelector('#glow-toggle').addEventListener('click',()=>{performanceSettings.glow=!performanceSettings.glow;applySceneToggles()});
 applyPerformanceMode(performanceSettings.mode);applySceneToggles();
 const audio=document.querySelector('#classical-radio');
 document.querySelectorAll('[data-station]').forEach(button=>button.addEventListener('click',()=>{
  audio.src=button.dataset.stream;audio.load();
  document.querySelectorAll('[data-station]').forEach(item=>{const active=item===button;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active))});
  document.querySelector('#radio-station-name').textContent=button.dataset.station;
  document.querySelector('#radio-status').textContent='Live stream selected · press Play';
 }));
 audio.addEventListener('playing',()=>document.querySelector('#radio-status').textContent='On air · live classical radio');
 audio.addEventListener('error',()=>document.querySelector('#radio-status').textContent='Stream unavailable here · try the station website.');
}

function openSidePicker(){
 turnSequence++;turnTransition=false;whiteCameraPosition=null;selected=null;targets=[];
 setCameraStyleControlsDisabled(false);if(controls)controls.enabled=true;
 document.querySelector("#result-overlay").hidden=true;
 document.querySelector("#side-picker").hidden=false;
}
function beginMatch(side){
 playerSide=side;game.reset();selected=null;targets=[];announcedCharacterTurn=null;
 document.querySelector("#side-picker").hidden=true;
 ui.hint.textContent=side==="w"?"You are Sun. Moon will reply after your moves.":"You are Moon. Sun will make the opening move.";
 render();
 if(game.turn()!==playerSide)void playComputerTurn();
}
document.querySelector("#reset-game").addEventListener("click",openSidePicker);
document.querySelectorAll("[data-player-side]").forEach(button=>button.addEventListener("click",()=>beginMatch(button.dataset.playerSide)));
document.querySelector("#result-new-game").addEventListener("click",openSidePicker);

document.querySelector("#flip-board").addEventListener("click",()=>{flipped=!flipped;camera.position.set(flipped?-8:8,10,flipped?-11:11);controls.target.set(0,.1,0);controls.update();drawFrame()});
document.querySelector("#camera-home").addEventListener("click",()=>{controls.reset();drawFrame()});
document.querySelector("#flip-view").addEventListener("click",()=>{camera.position.set(-camera.position.x,camera.position.y,-camera.position.z);controls.update();drawFrame()});
async function start(){
 startupStage="Loading the game modules";
 const [engineModule,threeModule,controlsModule]=await Promise.all([
  import("../pkg/big_bang_chess_engine.js"),
  import("three"),
  import("three/addons/controls/OrbitControls.js")
 ]);
 init=engineModule.default;ChessEngine=engineModule.ChessEngine;
 THREE=threeModule;OrbitControls=controlsModule.OrbitControls;
 startupStage="Loading the Rust/WebAssembly chess engine";
 await init();game=new ChessEngine();
 startupStage="Starting the phone graphics (WebGL 2)";
 initScene();wireExperienceControls();startupStage="Drawing the chessboard";render();openSidePicker();
}
start().catch(error=>{
 console.error("Big Bang Chess startup failed during: "+startupStage,error);
 const detail=String(error?.message||error||"Unknown startup error");
 host.innerHTML='<div class="loading"><span>☄</span><b>Could not start the 3D board.</b><small>'+startupStage+': '+detail.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]))+'</small><small>Try the latest Chrome, turn off Battery Saver, and reload.</small></div>';
 ui.status.textContent="3D engine unavailable";ui.hint.textContent=startupStage+": "+detail;
});
