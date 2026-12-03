const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/reel.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
fs.mkdirSync(__dirname+'/frames',{recursive:true});const FPS=30,N=9*FPS;
for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:`${__dirname}/frames/f${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:95});}
await b.close()})();
