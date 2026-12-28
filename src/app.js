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
let sunTurnLight,moonTurnLight,sunBackdropGlow,moonBackdropGlow,sunDisc,moonDisc,sunHalo,moonHalo;
// 🟩 MOON ECLIPSE: reusable colors let Moon darken smoothly as her material disadvantage grows.
let moonRainMaterial,moonDarkColor,moonDarkEmissive;
let ambientLight,sunKeyLight,moonFillLight;
let lightingFrame=null,lastLightingSide=null;
let selected=null,targets=[],playerSide="w";
// 🟩 TURN ANIMATION: pause input while the camera gives Moon its own turn.
let turnTransition=false,whiteCameraPosition=null,turnSequence=0;
// 🟪 TIP: startupStage helps us show the actual step that failed on a phone.
let startupStage="Loading the game";

const squareSize=1,boardY=.18,pieceSize=1.16;
// 🟦 buildPiece comes from src/pieces.js and is ready after start() has loaded Three.js.
let buildPiece;
// 🟩 PERFORMANCE SETTINGS: Eco, Balanced, and Quality adjust rendering cost.
// 🟪 TIP: Eco is a good starting point for older phones and laptops.
const performanceSettings={mode:'balanced',stars:true,glow:true};
let cameraStyle='slide';
// 🟩 OPPONENT STRENGTH: easy, medium or hard. The thinking itself is in engine/src/computer.rs.
let computerLevel='medium';
try{computerLevel=localStorage.getItem('bbc-level')||'medium'}catch(_storageError){}
if(!['easy','medium','hard'].includes(computerLevel))computerLevel='medium';
try{performanceSettings.mode=localStorage.getItem('bbc-performance')||'balanced';performanceSettings.stars=localStorage.getItem('bbc-stars')!=='false';performanceSettings.glow=localStorage.getItem('bbc-glow')!=='false';cameraStyle=localStorage.getItem('bbc-camera-style')||'slide'}catch(_storageError){}
if(!['slide','arc','fixed'].includes(cameraStyle))cameraStyle='slide';
function drawFrame(){if(renderer&&scene&&camera)renderer.render(scene,camera)}

// 🟦 MATERIALS: shared by the board parts. The chess pieces live in src/pieces.js.
function makeMaterial(color,metalness=.35,roughness=.3,emissive=0x000000){
 return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:.12});
}
// 🟩 BOARD COORDINATES: rank 1 (Sun) is the -Z edge and rank 8 (Moon) is the +Z edge.
 // Looking from Sun's side, +X is on the LEFT, so file a must be at +X. Otherwise the board is a mirror image.
 // 🟪 TIP: Keep this formula aligned with makeBoard() and onBoardPointer() or pieces won't sit under their taps.
function coord(square){const file=square.charCodeAt(0)-97,rank=Number(square[1]);return {x:(3.5-file)*squareSize,z:(rank-4.5)*squareSize};}
function makeBoard(){
 boardGroup=new THREE.Group();scene.add(boardGroup);
 const base=new THREE.Mesh(new THREE.BoxGeometry(8.45,.32,8.45),makeMaterial(0x151b2b,.65,.32));base.position.y=0;boardGroup.add(base);
 const edge=new THREE.Mesh(new THREE.BoxGeometry(8.55,.1,8.55),makeMaterial(0x9d744b,.72,.26,0x241407));edge.position.y=-.17;boardGroup.add(edge);
 const light=makeMaterial(0xb9b0a4,.1,.6),dark=makeMaterial(0x3c4362,.12,.6);
 const tileGeometry=new THREE.BoxGeometry(.995,.07,.995);
 for(const [material,parity] of [[light,0],[dark,1]]){
  const tiles=new THREE.InstancedMesh(tileGeometry,material,32),dummy=new THREE.Object3D(),squares=[];let index=0;
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){if((r+f)%2!==parity)continue;dummy.position.set(3.5-f,boardY,3.5-r);dummy.updateMatrix();tiles.setMatrixAt(index++,dummy.matrix);squares.push(String.fromCharCode(97+f)+(8-r))}
  tiles.userData.squares=squares;tiles.instanceMatrix.needsUpdate=true;boardGroup.add(tiles);
 }
 const rim=new THREE.Mesh(new THREE.BoxGeometry(8.65,.06,8.65),makeMaterial(0x8d6a4b,.8,.25));rim.position.y=-.22;boardGroup.add(rim);
}
// 🟩 DISTANT STARFIELD: each tiny star has its own phase and gentle twinkle speed.
// 🟪 TIP: The shader animates 850 points together in one draw call to keep it light on phones.
let starMaterial=null;
// 🟩 LIVING SKY: the sky follows the score all match long. Whoever is ahead celebrates, and Moon gets rained on when
// Sun leads. "Want" is where the mood is heading; "Mood" glides there, so a quick trade never makes the sky jump.
// 🟪 TIP: moods go from 0 (level game) to 1 (a lead of 10 points or more). A pawn is 1 point, a queen is 9.
let skyGroup=null,sunRays=null;
let sunMood=0,moonMood=0,sunWant=0,moonWant=0,haloWhiteTurn=true;
const shootingStars=[];
let moonRainGeometry=null,sunBurstGeometry=null,moonRainPositions=null,sunBurstPositions=null;
let moonRainEffect=null,sunVictoryEffect=null,sunSparkMaterial=null;
const sunOrbitBalls=[];
function makeLivingSky(){
 skyGroup=new THREE.Group();scene.add(skyGroup);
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
 moonRainEffect=rain;skyGroup.add(rain);
 // 🟩 SUN VICTORY GROUP: keep all of Sun's celebration effects together for easy mood control.
 sunVictoryEffect=new THREE.Group();skyGroup.add(sunVictoryEffect);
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
 // Moon's celebration: thin bright streaks that cross the sky around her.
 for(let i=0;i<5;i++){
  const shape=new THREE.ConeGeometry(.035,1.5,4);shape.rotateZ(-Math.PI/2);
  const streak=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color:0xe6ecff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  streak.visible=false;skyGroup.add(streak);shootingStars.push(streak);
 }
}
// 🟩 Turns a lead in points into a mood. A single pawn gives a hint, then it builds up to 1.
function moodFromLead(lead){return lead<1?0:THREE.MathUtils.clamp(.14+(lead-1)*.86/9,0,1)}
// 🟩 Called after every move. advantage is Moon's points minus Sun's, so a negative number means Sun is ahead.
function setSkyMood(advantage){
 sunWant=moodFromLead(-advantage);moonWant=moodFromLead(advantage);
 if(!sceneFrame)wakeScene();
}
// 🟩 Moves the sky forward. t is seconds since the start, and beat is how much of a 60 Hz frame has passed.
function animateSky(t,beat){
 const glide=Math.min(1,.035*beat);
 sunMood+=(sunWant-sunMood)*glide;moonMood+=(moonWant-moonMood)*glide;
 if(!sunWant&&sunMood<.01)sunMood=0;
 if(!moonWant&&moonMood<.01)moonMood=0;
 moveSunSparks(t);moveMoonRain(beat);moveShootingStars(t);
 // LUNAR ECLIPSE: Moon darkens as she falls behind, and brightens again when she recovers.
 moonDisc.material.color.set(0xc1c8ed).lerp(moonDarkColor,sunMood);
 moonDisc.material.emissive.set(0x454c8d).lerp(moonDarkEmissive,sunMood);
 moonDisc.material.emissiveIntensity=THREE.MathUtils.lerp(.8,.12,sunMood);
 moveSunAndMoon(t);updateHalos(t);
}
// 🟩 SUN IS AHEAD: fireballs circle him and sparks fly out. A bigger lead means more of both.
function moveSunSparks(t){
 sunVictoryEffect.visible=sunMood>0;
 if(!sunMood)return;
 sunVictoryEffect.scale.setScalar((1+sunMood*.65)*sunDisc.scale.x);placeSunEffect();
 sunSparkMaterial.opacity=.55+sunMood*.4;sunSparkMaterial.size=.075+sunMood*.05;
 const balls=Math.ceil(sunMood*sunOrbitBalls.length);
 sunOrbitBalls.forEach((ball,i)=>{
  ball.visible=i<balls;
  const a=t*.72+ball.userData.phase,r=ball.userData.radius+Math.sin(t*2+ball.userData.phase)*.07;
  ball.position.set(-2.7+Math.cos(a)*r,7.5+Math.sin(a*1.3)*.42,-2.6+Math.sin(a)*r);
 });
 const sparks=Math.round(THREE.MathUtils.lerp(14,sunBurstPositions.length/3,sunMood));
 for(let k=0;k<sparks;k++){
  const i=k*3,a=k*2.39996+t*.13,r=.45+((k*.618+t*.42)%1)*1.05;
  sunBurstPositions[i]=-2.7+Math.cos(a)*r;
  sunBurstPositions[i+1]=7.5+Math.sin(a*1.7)*r*.72;
  sunBurstPositions[i+2]=-2.6+Math.sin(a)*r;
 }
 sunBurstGeometry.setDrawRange(0,sparks);sunBurstGeometry.attributes.position.needsUpdate=true;
}
// 🟩 MOON IS BEHIND: rain falls on her half, from a light drizzle up to a downpour.
function moveMoonRain(beat){
 moonRainEffect.visible=sunMood>0;
 if(!sunMood)return;
 moonRainMaterial.opacity=THREE.MathUtils.lerp(.55,.92,sunMood);
 const drops=Math.round(THREE.MathUtils.lerp(20,moonRainPositions.length/6,sunMood)),fall=.075*beat*(.8+sunMood*.5);
 for(let i=0;i<drops*6;i+=6){
  moonRainPositions[i+1]-=fall;moonRainPositions[i+4]-=fall;
  if(moonRainPositions[i+1]<3.6){
   const x=THREE.MathUtils.randFloat(1.4,4.4),z=THREE.MathUtils.randFloat(.2,5.2),y=THREE.MathUtils.randFloat(8.2,11);
   moonRainPositions[i]=x;moonRainPositions[i+1]=y;moonRainPositions[i+2]=z;
   moonRainPositions[i+3]=x-.055;moonRainPositions[i+4]=y-.32;moonRainPositions[i+5]=z;
  }
 }
 moonRainGeometry.setDrawRange(0,drops*2);moonRainGeometry.attributes.position.needsUpdate=true;
}
// 🟩 MOON IS AHEAD: shooting stars cross the sky around her. A bigger lead means more of them, more often.
function moveShootingStars(t){
 const count=Math.ceil(moonMood*shootingStars.length),wait=THREE.MathUtils.lerp(3.2,1.7,moonWant);
 shootingStars.forEach((streak,i)=>{
  // Each one takes .9 seconds to cross, then hides until its next turn.
  const clock=t/wait+i*.618,trip=(clock%1)*wait/.9,lane=Math.sin(Math.floor(clock)*7.3+i*2.1);
  streak.visible=i<count&&trip<1;
  if(!streak.visible)return;
  const size=moonDisc.scale.x;
  streak.position.set(moonDisc.position.x+(2.6-trip*5.2)*size,moonDisc.position.y+(lane*.75+.55-trip*1.3)*size,moonDisc.position.z+.3);
  streak.rotation.z=Math.atan2(1.3,5.2); // The thin tail points back the way it came.
  streak.scale.setScalar(size);
  streak.material.opacity=Math.sin(trip*Math.PI);
 });
}
// 🟩 The side to move floats gently up and down, and Sun's rays turn slowly. This never stops, even at an even score.
function moveSunAndMoon(t){
 const lift=performanceSettings.glow?Math.sin(t*1.3)*.09:0;
 sunDisc.position.y=sunDisc.userData.homeY+(haloWhiteTurn?lift:0);
 moonDisc.position.y=moonDisc.userData.homeY+(haloWhiteTurn?0:lift);
 sunRays.quaternion.copy(camera.quaternion);sunRays.rotateZ(t*.35); // Always face the player.
 const stretch=1+Math.sin(t*2.6)*.05;sunRays.scale.set(stretch,stretch,1);
}
// 🟩 A halo shows on its own side's turn. Moon also keeps hers while she is ahead. Both grow with the lead.
function updateHalos(t=sceneTime){
 const glow=performanceSettings.glow,breath=1+Math.sin(t*1.9)*.09;
 sunHalo.visible=glow&&haloWhiteTurn;sunHalo.scale.setScalar(5.2*breath*(1+sunMood*.45));sunRays.visible=sunHalo.visible;
 moonHalo.visible=glow&&(!haloWhiteTurn||moonMood>0);moonHalo.scale.setScalar(3.8*breath*(1+moonMood*.75));
 moonHalo.material.opacity=haloWhiteTurn?Math.min(1,moonMood*2.5):1;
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
// 🟩 THE ONE ANIMATION LOOP: everything in the sky moves from here, and this is the only place that redraws it.
// 🟦 HOW IT CONNECTS: wakeScene() starts it. It rests only when stars and glow are both off and the score is level.
// 🟪 TIP: if the sky ever looks frozen, start here. The next frame is booked first, so one bad frame can't stop it.
let sceneFrame=0,sceneTime=0,sceneLast=0,skippedFrame=false;
function sceneIsBusy(){return performanceSettings.stars||performanceSettings.glow||sunWant||moonWant||sunMood||moonMood}
function animateScene(now){
 sceneFrame=sceneIsBusy()?requestAnimationFrame(animateScene):0;
 // Eco draws every other frame, which saves battery and still looks smooth.
 skippedFrame=performanceSettings.mode==="eco"&&!skippedFrame&&sceneFrame!==0;
 if(skippedFrame)return;
 // "beat" is 1 on a 60 Hz screen and .5 on a 120 Hz one, so the sky moves at the same speed everywhere.
 const passed=sceneLast?Math.min(50,Math.max(0,now-sceneLast)):16;sceneLast=now;sceneTime+=passed*.001;
 if(starMaterial)starMaterial.uniforms.uTime.value=sceneTime;
 animateSky(sceneTime,passed*.06);
 drawFrame();
}
// 🟩 Starts the loop again from scratch, even if the phone silently dropped the old one.
function wakeScene(){
 if(!renderer||!skyGroup)return;
 cancelAnimationFrame(sceneFrame);sceneLast=0;skippedFrame=false;
 sceneFrame=requestAnimationFrame(animateScene);
}
// Phones stop animations when you switch apps or lock the screen, so start again on the way back.
document.addEventListener("visibilitychange",()=>{if(!document.hidden)wakeScene()});
window.addEventListener("pageshow",wakeScene);
window.addEventListener("focus",wakeScene);

// 🟪 TIP: SUN_POOL is how strongly Sun lights its own half of the board on its turn.
const SUN_POOL=150;
// 🟩 TURN-BASED CELESTIAL LIGHTING: only the active side gets its full-color glow.
// 🟪 TIP: Sun's disc is also muted on Moon's turn; changing lights alone would leave it bright yellow.
function updateTurnLighting(whiteTurn=game?.turn()==="w"){
 const glow=performanceSettings.glow;
 if(sunBackdropGlow)sunBackdropGlow.intensity=whiteTurn&&glow?16:0;
 if(sunTurnLight)sunTurnLight.intensity=whiteTurn&&glow?SUN_POOL:0;
 haloWhiteTurn=whiteTurn;
 if(sunHalo)updateHalos();
 if(sunKeyLight)sunKeyLight.intensity=whiteTurn?1.3:.9;
 if(ambientLight)ambientLight.intensity=whiteTurn?1.2:1.7; // Night stays bright enough to read every piece.
 if(moonFillLight)moonFillLight.intensity=whiteTurn?2.3:2.8;
 if(moonTurnLight)moonTurnLight.intensity=!whiteTurn&&glow?3.5:0;
 if(moonBackdropGlow)moonBackdropGlow.intensity=!whiteTurn&&glow?14:0;
 if(sunDisc?.material?.color)sunDisc.material.color.set(whiteTurn?0xffc66e:0x514b65);
 drawFrame();
}

// 🟩 HALO: a soft round glow around the Sun or Moon. It shows only while that side is to move.
function makeHalo(color,size){
 const canvas=document.createElement("canvas"),pen=canvas.getContext("2d");canvas.width=canvas.height=128;
 const fade=pen.createRadialGradient(64,64,10,64,64,64);
 fade.addColorStop(0,"rgba(255,255,255,.75)");fade.addColorStop(.35,"rgba(255,255,255,.22)");fade.addColorStop(1,"rgba(255,255,255,0)");
 pen.fillStyle=fade;pen.fillRect(0,0,128,128);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 halo.scale.setScalar(size);return halo;
}
// 🟩 SUN RAYS: ten low-poly points around the Sun, long and short by turns.
function makeSunRays(){
 const rays=new THREE.Group(),color=new THREE.MeshBasicMaterial({color:0xffb347});
 for(let i=0;i<10;i++){
  const long=i%2===0,shape=new THREE.ConeGeometry(.1,long?.34:.2,4);
  shape.translate(0,long?.92:.85,0);shape.rotateZ(i*Math.PI/5);rays.add(new THREE.Mesh(shape,color));
 }
 return rays;
}
// 🟩 SUN AND MOON POSITIONS: each hangs above its own half of the board. The one on your side is closer to you, so it
// has to hang higher and nearer the middle to stay on the screen.
function placeSunAndMoon(side){
 const near=[1.75,6.35,1.3],far=[3.1,3.9,3];
 const [sunX,sunY,sunZ]=side==="w"?near:far,[moonX,moonY,moonZ]=side==="w"?far:near;
 sunDisc.position.set(-sunX,sunY,-sunZ);moonDisc.position.set(moonX,moonY,moonZ);
 sunDisc.userData.homeY=sunY;moonDisc.userData.homeY=moonY;
 // The closer one is drawn smaller, so both look about the same size.
 sunDisc.scale.setScalar(side==="w"?.62:1);moonDisc.scale.setScalar(side==="w"?1:.7);
 placeSunEffect();
 moonRainEffect.position.y=-3.4; // Rain falls all the way down to Moon's half of the board.
}
// 🟩 Keeps Sun's sparks and fireballs centered on Sun. They were drawn around the point (-2.7, 7.5, -2.6).
function placeSunEffect(){
 const size=sunVictoryEffect.scale.x;
 sunVictoryEffect.position.set(sunDisc.position.x+2.7*size,sunDisc.position.y-7.5*size,sunDisc.position.z+2.6*size);
}
function makeBackdrop(){
 sunDisc=new THREE.Mesh(new THREE.SphereGeometry(.62,32,24),new THREE.MeshBasicMaterial({color:0xffc66e}));sunDisc.position.set(-2.7,7.5,-2.6);scene.add(sunDisc);sunHalo=makeHalo(0xffa733,5.2);sunDisc.add(sunHalo);
 sunRays=makeSunRays();sunDisc.add(sunRays);
 sunBackdropGlow=new THREE.PointLight(0xffa52f,16,24);sunBackdropGlow.position.copy(sunDisc.position);scene.add(sunBackdropGlow);
 moonDisc=new THREE.Mesh(new THREE.SphereGeometry(.52,32,24),new THREE.MeshStandardMaterial({color:0xc1c8ed,emissive:0x454c8d,emissiveIntensity:.8,roughness:.7}));
 moonDisc.position.set(2.7,7.5,2.6);scene.add(moonDisc);moonHalo=makeHalo(0x8fa2ff,3.8);moonDisc.add(moonHalo);
 // 🟩 Reuse these colors instead of allocating new materials on every board update.
 moonDarkColor=new THREE.Color(0x28243f);moonDarkEmissive=new THREE.Color(0x100d25);
 moonBackdropGlow=new THREE.PointLight(0x8797ef,14,18);moonBackdropGlow.position.copy(moonDisc.position);scene.add(moonBackdropGlow);
 makeLivingSky();
 // 🟩 GREEN: Sun hangs above White's half; Moon hangs above Black's half.
 // 🟪 TIP: Their warm and cool spotlights point down at their own ranks.
 sunTurnLight=new THREE.SpotLight(0xffa040,SUN_POOL,25,.62,1,1.4);
 sunTurnLight.position.set(-1.2,8.5,-4);sunTurnLight.target.position.set(0,0.15,-2.6);
 scene.add(sunTurnLight,sunTurnLight.target);
 moonTurnLight=new THREE.SpotLight(0xaabaff,2.6,25,Math.PI/3,0.72,1.4);
 moonTurnLight.position.set(2.8,8.5,2.8);moonTurnLight.target.position.set(0,0.15,2.25);
 scene.add(moonTurnLight,moonTurnLight.target);
}
// 🟦 SCENE SETUP: camera, lights, board, and touch-friendly controls.
function initScene(){
 startupStage="Preparing the 3D scene";
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0b1223,.018);
 camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,11,-11);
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
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=7;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.48;controls.target.set(0,.1,0);controls.enablePan=false;
 ambientLight=new THREE.HemisphereLight(0xc8d5ff,0x242033,2.1);scene.add(ambientLight);
 sunKeyLight=new THREE.DirectionalLight(0xffe0b1,2.4);sunKeyLight.position.set(5,10,-7);scene.add(sunKeyLight);
 moonFillLight=new THREE.DirectionalLight(0x8799ff,2.3);moonFillLight.position.set(-7,6,6);scene.add(moonFillLight);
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
 renderer.domElement.addEventListener("click",event=>{wakeScene();onBoardPointer(event)},true);
 renderer.domElement.addEventListener("webglcontextrestored",wakeScene);
 renderer.domElement.addEventListener("dblclick",e=>{e.preventDefault();controls.reset()});
 controls.update();drawFrame();
}
// 🟩 HOME VIEW: puts the camera behind the given army, far enough back to fit the board on any screen shape.
// 🟪 TIP: "Reset view" returns here, because saveState() remembers this spot.
function setHomeView(side){
 const behind=side==="w"?-1:1,distance=THREE.MathUtils.clamp(15/Math.min(1,camera.aspect),16.8,21);
 controls.target.set(0,.75,0); // Aiming a little above the board leaves room for the Sun and Moon.
 camera.position.set(0,distance*.72,behind*distance*.7);
 placeSunAndMoon(side);
 controls.update();controls.saveState();drawFrame();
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
  const model=buildPiece(piece),pos=coord(square);model.scale.setScalar(pieceSize);model.position.set(pos.x,boardY+.015,pos.z);
  if(square===selected){
   const glow=pieceGlowColors[piece[1]]||0xffd36f;
   model.traverse(object=>{
    if(!object.isMesh)return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    const glowing=materials.map(material=>{
     const copy=material.clone();
     if(copy.emissive){copy.emissive.setHex(glow);copy.emissiveIntensity=.55}
     selectedGlowMaterials.push(copy);
     return copy;
    });
    object.material=Array.isArray(object.material)?glowing:glowing[0];
   });
   model.scale.setScalar(pieceSize*1.07);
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
 for(const s of targets){const piece=game.piece_at(s);addZone(s,piece?0xff6a3d:0x22d6a0,.55)}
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
 setSkyMood(advantage);
 return {endgame,advantage,totalPieces};
}
function characterMoodGroup(side,phase){
 const mood=getMatchMood();
 if(!mood.endgame)return side==="w"?"sun":phase;
 if(side==="w"){
  return mood.advantage>=2?"sunDesperate":"sunEndgame";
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
 getMatchMood(); // Keeps the sky in step with every capture.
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
  [sunTurnLight,sunTurnLight?.intensity??0,!moonSide&&glow?SUN_POOL:0],
  [ambientLight,ambientLight?.intensity??0,moonSide?1.7:1.2],
  [sunKeyLight,sunKeyLight?.intensity??0,moonSide?0.9:1.3],
  [moonFillLight,moonFillLight?.intensity??0,moonSide?2.8:2.3],
  [moonTurnLight,moonTurnLight?.intensity??0,moonSide&&glow?3.5:0],
  [moonBackdropGlow,moonBackdropGlow?.intensity??0,moonSide&&glow?14:0]
 ];
 haloWhiteTurn=!moonSide;updateHalos();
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
 const moved=game.computerMove(computerLevel,Math.floor(Math.random()*0xffffffff));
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
  animateTurnLighting(!isMoon,1200) // The light now belongs to the human's side.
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
 if(!point||point.x<= -4||point.x>4||point.z<= -4||point.z>4)return;
 const file=Math.floor(4-point.x),row=Math.floor(4-point.z);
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
 wakeScene();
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
function applyComputerLevel(level){
 computerLevel=level;
 try{localStorage.setItem('bbc-level',level)}catch(_storageError){}
 document.querySelectorAll('[data-level]').forEach(button=>{
  const active=button.dataset.level===level;
  button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
 });
}
function setCameraStyleControlsDisabled(disabled){
 document.querySelectorAll('[data-camera-style]').forEach(button=>{button.disabled=disabled});
}
function wireExperienceControls(){
 document.querySelectorAll('[data-camera-style]').forEach(button=>button.addEventListener('click',()=>applyCameraStyle(button.dataset.cameraStyle)));
 applyCameraStyle(cameraStyle);
 document.querySelectorAll('[data-level]').forEach(button=>button.addEventListener('click',()=>applyComputerLevel(button.dataset.level)));
 applyComputerLevel(computerLevel);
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
 setHomeView(side);
 ui.hint.textContent=side==="w"?"You are Sun. Moon will reply after your moves.":"You are Moon. Sun will make the opening move.";
 render();
 if(game.turn()!==playerSide)void playComputerTurn();
}
document.querySelector("#reset-game").addEventListener("click",openSidePicker);
document.querySelectorAll("[data-player-side]").forEach(button=>button.addEventListener("click",()=>beginMatch(button.dataset.playerSide)));
document.querySelector("#result-new-game").addEventListener("click",openSidePicker);

document.querySelector("#flip-board").addEventListener("click",()=>setHomeView(camera.position.z<0?"b":"w"));
document.querySelector("#camera-home").addEventListener("click",()=>{controls.reset();drawFrame()});
document.querySelector("#flip-view").addEventListener("click",()=>{camera.position.set(-camera.position.x,camera.position.y,-camera.position.z);controls.update();drawFrame()});
async function start(){
 startupStage="Loading the game modules";
 const [engineModule,threeModule,controlsModule,geometryModule,piecesModule]=await Promise.all([
  import("../pkg/big_bang_chess_engine.js"),
  import("three"),
  import("three/addons/controls/OrbitControls.js"),
  import("three/addons/utils/BufferGeometryUtils.js"),
  import("./pieces.js")
 ]);
 init=engineModule.default;ChessEngine=engineModule.ChessEngine;
 THREE=threeModule;OrbitControls=controlsModule.OrbitControls;
 buildPiece=piecesModule.createPieceSet(THREE,geometryModule.mergeGeometries);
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
