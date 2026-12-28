// 🟩 WHAT THIS DOES: builds the low-poly chess pieces. Sun's set has rays and flames, Moon's has crescents and a star.
// 🟦 HOW IT CONNECTS: app.js calls createPieceSet() once, then asks it for a model such as ("wq") = Sun's queen.
// 🟪 BEGINNER TIP: change the numbers in COLORS or in one piece function, save, and reload the page to see it.
//
// Every piece keeps the outline chess players already know, so you can tell them apart by shape alone:
//   pawn   small, round head            Sun: a ball in a ring of short rays    Moon: a plain full moon
//   rook   square-topped tower          Sun: pointed, like a sunrise           Moon: flat battlements
//   knight horse                        Sun: a mane of rays                    Moon: a crescent mane
//   bishop tall with a pointed hat      Sun: a flame                           Moon: a hat with a crescent
//   queen  crown                        Sun: a crown of long rays              Moon: a crown with a star
//   king   tallest                      Sun: a shining sun                     Moon: a big crescent moon

// Each side has a main color and a trim color. The trim is used for the parts that make a piece special.
const COLORS={
 w:{main:0xffe2a6,trim:0xf59a1c,dark:0x4a2f16,metal:.22,rough:.5,glow:0x3a2208},
 b:{main:0x6577c9,trim:0xeef2ff,dark:0x151a38,metal:.2,rough:.5,glow:0x1c2450}
};
// Few sides on purpose: this is what gives the pieces their cut-gem look.
const SIDES=8;

export function createPieceSet(THREE,mergeGeometries){
 const finished=new Map();
 let parts=[];

 // 🟩 Adds one shape to the piece being built, in one flat color.
 function add(shape,color,{at=[0,0,0],turn=[0,0,0],size=[1,1,1]}={}){
  const geometry=shape.index?shape.toNonIndexed():shape;
  const move=new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...size));
  geometry.applyMatrix4(move);
  geometry.deleteAttribute("uv");
  geometry.computeVertexNormals(); // No shared corners, so every face stays flat.
  const tint=new THREE.Color(color),count=geometry.attributes.position.count,colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)tint.toArray(colors,i*3);
  geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
  parts.push(geometry);
 }
 // 🟩 Spins a side outline of [width, height] points around, like clay on a potter's wheel.
 function spin(outline,color,options){add(new THREE.LatheGeometry(outline.map(([x,y])=>new THREE.Vector2(x,y)),SIDES),color,options)}
 // 🟩 Cuts a flat outline into a thick shape with sloped edges, centered on its middle.
 function cut(outline,thick,color,options){
  const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:thick*.4,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:thick*.3,bevelThickness:thick*.3});
  geometry.translate(0,0,-thick*.2);
  add(geometry,color,options);
 }
 // 🟩 The round foot every piece stands on. The trim band tells you which side it belongs to.
 function foot(c,width){
  spin([[0,0],[width,0],[width,.09],[width-.05,.13]],c.main);
  spin([[width-.03,.13],[width-.07,.19],[0,.19]],c.trim);
 }
 // 🟩 A moon crescent, open to the right. "bite" is how much is taken out: bigger means thinner.
 function crescent(radius,bite=.42){
  const inner=radius*.86,shift=radius*bite,points=[],steps=9;
  const meetX=(radius*radius-inner*inner+shift*shift)/(2*shift);
  const outerStart=Math.acos(meetX/radius),innerStart=Math.acos((meetX-shift)/inner);
  for(let i=0;i<=steps;i++){const a=outerStart+(Math.PI*2-outerStart*2)*i/steps;points.push([Math.cos(a)*radius,Math.sin(a)*radius])}
  for(let i=steps-1;i>0;i--){const a=innerStart+(Math.PI*2-innerStart*2)*i/steps;points.push([shift+Math.cos(a)*inner,Math.sin(a)*inner])}
  return points;
 }
 // 🟩 A plain five-point star, like one on a kid's drawing.
 function star(radius){
  return Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?radius*.5:radius;return [Math.cos(a)*r,Math.sin(a)*r]});
 }
 // 🟩 Places count copies of something in a circle. Used for rays, battlements and crowns.
 function around(count,make){for(let i=0;i<count;i++)make(i*Math.PI*2/count,i)}

 const models={
  p(c,sun){
   foot(c,.27);
   spin([[.17,.19],[.1,.42],[.16,.46],[.16,.5],[0,.52]],c.main);
   if(sun)around(8,a=>add(new THREE.ConeGeometry(.055,.15,4),c.trim,{at:[Math.cos(a)*.2,.66,Math.sin(a)*.2],turn:[0,-a,-Math.PI/2]}));
   add(new THREE.IcosahedronGeometry(sun?.165:.185,sun?0:1),sun?c.main:c.trim,{at:[0,.66,0]});
  },
  r(c,sun){
   foot(c,.32);
   spin([[.25,.19],[.2,.66],[.29,.74],[.29,.86],[0,.86]],c.main);
   around(4,a=>{
    const at=[Math.cos(a)*.2,sun?.96:.94,Math.sin(a)*.2];
    if(sun)add(new THREE.ConeGeometry(.12,.24,4),c.trim,{at,turn:[0,-a+Math.PI/4,0]});
    else add(new THREE.BoxGeometry(.13,.17,.2),c.trim,{at,turn:[0,-a,0]});
   });
   if(!sun)spin([[0,.861],[.12,.861],[.12,.87],[0,.87]],c.dark);
  },
  n(c,sun){
   foot(c,.32);
   spin([[.23,.19],[.17,.36],[0,.38]],c.main);
   // The horse is drawn from the side, looking right, then turned to face the other army.
   const face=-Math.PI*.3,turn=[0,face,0];
   const place=(x,y,z=0)=>[x*Math.cos(face)+z*Math.sin(face),y,-x*Math.sin(face)+z*Math.cos(face)];
   cut([[-.2,.3],[.17,.3],[.13,.5],[.08,.62],[.2,.62],[.36,.56],[.42,.64],[.4,.74],[.2,.95],[.1,1.02],[.05,1.17],[-.03,1.03],[-.16,.94],[-.24,.72],[-.25,.5]],.26,c.main,{turn});
   for(const side of [-1,1])add(new THREE.OctahedronGeometry(.04,0),c.dark,{at:place(.13,.85,side*.13)});
   if(sun){
    [[-.17,1.12,.6],[-.3,.96,1],[-.37,.77,1.35],[-.38,.57,1.65]].forEach(([x,y,lean])=>{
     const ray=new THREE.ConeGeometry(.085,.28,4);ray.rotateZ(lean);add(ray,c.trim,{at:place(x,y),turn});
    });
   }else cut(crescent(.36,.4).map(([x,y])=>[x-.02,y+.75]),.13,c.trim,{turn});
  },
  b(c,sun){
   foot(c,.3);
   spin([[.2,.19],[.1,.6],[.2,.66],[.2,.71],[.08,.76]],c.main);
   if(sun){
    // A flame: a fat drop with a bright tip leaning over it.
    spin([[.08,.74],[.19,.88],[.16,1.02],[.05,1.2],[0,1.3]],c.trim);
    around(4,a=>add(new THREE.ConeGeometry(.06,.26,4),c.main,{at:[Math.cos(a)*.17,.9,Math.sin(a)*.17],turn:[Math.sin(a)*.25,0,-Math.cos(a)*.25]}));
   }else{
    spin([[.08,.74],[.19,.86],[.17,.99],[.05,1.17],[0,1.2]],c.main);
    add(new THREE.IcosahedronGeometry(.055,0),c.trim,{at:[0,1.23,0]});
    for(const side of [-1,1])cut(crescent(.13,.45),.05,c.trim,{at:[0,.93,side*.17],turn:[0,0,.6]});
   }
  },
  q(c,sun){
   foot(c,.34);
   spin([[.24,.19],[.12,.7],[.24,.78],[.24,.83],[.14,.88]],c.main);
   if(sun){
    spin([[.14,.86],[.22,1.02],[0,1.04]],c.main);
    around(8,a=>add(new THREE.ConeGeometry(.075,.36,4),c.trim,{at:[Math.cos(a)*.24,1.13,Math.sin(a)*.24],turn:[Math.sin(a)*.42,0,-Math.cos(a)*.42]}));
    add(new THREE.IcosahedronGeometry(.13,0),c.main,{at:[0,1.14,0]});
   }else{
    spin([[.14,.86],[.27,1.04],[0,1]],c.main);
    around(6,a=>add(new THREE.OctahedronGeometry(.055,0),c.trim,{at:[Math.cos(a)*.25,1.07,Math.sin(a)*.25]}));
    cut(star(.23),.13,c.trim,{at:[0,1.27,0]});
   }
  },
  k(c,sun){
   foot(c,.36);
   spin([[.26,.19],[.15,.76],[.27,.84],[.27,.9],[.14,.95],[.1,1.03],[0,1.03]],c.main);
   if(sun){
    const middle=[0,1.36,0];
    around(8,a=>{const ray=new THREE.ConeGeometry(.085,.2,4);ray.translate(0,.32,0);ray.rotateZ(a);add(ray,c.trim,{at:middle})});
    const disc=new THREE.CylinderGeometry(.24,.24,.12,SIDES);disc.rotateX(Math.PI/2);add(disc,c.trim,{at:middle});
    for(const side of [-1,1])add(new THREE.ConeGeometry(.19,.07,SIDES),c.main,{at:[0,1.36,side*.09],turn:[side*Math.PI/2,0,0]});
   }else cut(crescent(.36,.38),.17,c.trim,{at:[.03,1.38,0],turn:[0,0,.5]});
  }
 };

 // 🟩 Returns a new copy of a piece, for example "bk" for Moon's king. Copies share one shape, which is light on phones.
 // 🟪 BEGINNER TIP: each piece is a single mesh, so all 32 cost only 32 draws.
 return function buildPiece(piece){
  if(!finished.has(piece)){
   const side=piece[0],c=COLORS[side];
   parts=[];
   models[piece[1]](c,side==="w");
   const geometry=mergeGeometries(parts);
   parts.forEach(part=>part.dispose());
   // Moon's army looks back toward Sun.
   if(side==="b")geometry.rotateY(Math.PI);
   const material=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,metalness:c.metal,roughness:c.rough,emissive:c.glow,emissiveIntensity:.5});
   finished.set(piece,new THREE.Mesh(geometry,material));
  }
  return finished.get(piece).clone();
 };
}
