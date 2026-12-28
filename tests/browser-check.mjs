// 🟩 WHAT THIS DOES: opens the real game in Chrome, taps squares like a player would, and checks the computer replies.
// 🟦 HOW IT CONNECTS: .github/workflows/check.yml runs it on every pull request, after building pkg/.
// 🟪 BEGINNER TIP: to run it yourself, build pkg/, then: npm install --no-save playwright-core
//    and: node tests/browser-check.mjs   (add CHROME=/path/to/chrome if it isn't found)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright-core";

const types={".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".wasm":"application/wasm"};
const server=http.createServer((request,response)=>{
 const name=request.url.split("?")[0],file=path.join(process.cwd(),name==="/"?"index.html":path.normalize(name));
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){response.statusCode=404;return response.end()}
 response.setHeader("content-type",types[path.extname(file)]||"text/plain");response.end(fs.readFileSync(file));
}).listen(0);
const address="http://localhost:"+server.address().port;

// Where a square appears on the canvas. This repeats the math of setHomeView() in src/app.js, from Sun's side.
function squarePosition(square,box){
 const aspect=box.width/box.height,distance=Math.min(21,Math.max(16.8,15/Math.min(1,aspect)));
 const eye=[0,distance*.72,-distance*.7],aim=[0,.75,0];
 const minus=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>a.map(v=>v/Math.hypot(...a));
 const front=unit(minus(aim,eye)),right=unit(cross(front,[0,1,0])),up=cross(right,front);
 const point=minus([3.5-(square.charCodeAt(0)-97),.215,Number(square[1])-4.5],eye),depth=dot(point,front)*Math.tan(19*Math.PI/180);
 return {x:box.x+box.width*(1+dot(point,right)/depth/aspect)/2,y:box.y+box.height*(1-dot(point,up)/depth)/2};
}

const browser=await chromium.launch({executablePath:process.env.CHROME,channel:process.env.CHROME?undefined:"chrome",args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const errors=[];
for(const [level,width,height] of [["easy",390,844],["medium",1200,900],["hard",390,844]]){
 const page=await browser.newPage({viewport:{width,height}});
 page.on("pageerror",error=>errors.push(error.message));
 await page.route(/googleapis|radioswiss/,route=>route.abort());
 await page.addInitScript(()=>{localStorage.setItem("bbc-stars","false");localStorage.setItem("bbc-camera-style","fixed")});
 await page.goto(address);
 await page.waitForSelector("#scene canvas",{timeout:60000});
 if((await page.innerText("body")).includes("\\n"))errors.push("stray \\n on the page");
 await page.click(`[data-level=${level}]`);
 await page.click("[data-player-side=w]");
 await page.waitForTimeout(500);
 const canvas=page.locator("#scene canvas");
 await canvas.scrollIntoViewIfNeeded();
 // The sky must move, even at an even score with the stars off.
 const before=await canvas.screenshot();await page.waitForTimeout(600);
 if(before.equals(await canvas.screenshot()))errors.push(level+": the sky is frozen");
 for(const [move,from,to] of [[1,"e2","e4"],[2,"g1","f3"]]){
  const box=await canvas.boundingBox();
  for(const square of [from,to]){const spot=squarePosition(square,box);await page.mouse.click(spot.x,spot.y);await page.waitForTimeout(200)}
  // The journal line gets a second half when the computer has answered.
  await page.waitForFunction(count=>document.querySelector("#move-count").textContent==="MOVE "+String(count).padStart(2,"0"),move*2,{timeout:60000});
  const line=(await page.innerText("#move-list li:last-child")).replace(/\s+/g," ");
  if(!line.startsWith(`${move}. ${from} → ${to} `))errors.push(`${level}: expected ${from} → ${to}, the journal says "${line}"`);
  console.log(level,"|",line);
 }
 await page.close();
}
await browser.close();server.close();
if(errors.length){console.error("FAILED:\n"+errors.join("\n"));process.exit(1)}
console.log("ok");
