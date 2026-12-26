// Optional: install sharp in your Node environment to regenerate the static geo artwork.
const fs=require('fs'),vm=require('vm'),path=require('path'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'),f=path.join(root,'data/stages.json'),d=JSON.parse(fs.readFileSync(f,'utf8'));
const code=fs.readFileSync(path.join(root,'js/stage.js'),'utf8').replace('window.HakoneStage={createStage,catmull,sample,roadThrough};','window.HakoneStage={geoTerrain};');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(code,ctx);
const g=d.hakone.geo;
const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="3850" height="2660" viewBox="-12 -340 3850 2660"><rect x="-12" y="-340" width="3850" height="2660" fill="#9ead91"/>'+ctx.window.HakoneStage.geoTerrain(g).replace(/ href="/g,' xlink:href="')+'</svg>';
sharp(Buffer.from(svg)).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer().then(b=>{g.worldImage='data:image/jpeg;base64,'+b.toString('base64');fs.writeFileSync(f,JSON.stringify(d));console.log(f)}).catch(e=>{console.error(e);process.exit(1)});
