const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const json=f=>JSON.parse(read('data/'+f+'.json'));
const race=json('race'),course=json('course-distance'),stages=json('stages'),gps=json('gps-route');
for(const d of [race,course,stages,gps])assert.equal(d.version,'1.1');
assert.equal(stages.prototype,false);
const expected=[21.3,23.1,21.4,20.9,20.8,20.8,21.3,21.4,23.1,23];
assert.deepEqual(race.sections.map(s=>s.km),expected);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,[a,b].join(' != '));
eq(expected.slice(0,5).reduce((a,b)=>a+b,0),107.5);eq(expected.slice(5).reduce((a,b)=>a+b,0),109.6);
const isStage=p=>['gontazaka','hakone','yugyoji'].includes(p[2]);
const special=[];
for(const s of race.sections){
 const d=course.sections.find(x=>x.n===s.n);
 eq(d.lengthKm,s.km);eq(d.dayStartKm,expected.slice(s.n<=5?0:5,s.n-1).reduce((a,b)=>a+b,0));
 assert.equal(s.points.length,d.scenes.length);eq(d.scenes[0].fromKm,0);eq(d.scenes.at(-1).toKm,s.km);
 for(let i=0;i<d.scenes.length;i++){
  const a=d.scenes[i];assert.ok(a.toKm>a.fromKm);assert.ok(a.positionKm>=a.fromKm&&a.positionKm<=a.toKm);
  if(i)eq(d.scenes[i-1].toKm,a.fromKm);
  if(isStage(s.points[i])){assert.ok(a.landmarks.length);assert.ok(a.landmarks.every(l=>l.km>=a.fromKm&&l.km<=a.toKm));special.push({s,a,type:s.points[i][2]})}
 }
 const rs=gps.sections[s.n];eq(rs[0][0],0);eq(rs.at(-1)[0],s.km);assert.ok(rs.every((r,i)=>r.every(Number.isFinite)&&(!i||r[0]>=rs[i-1][0])));
}
assert.equal(special.length,6);
require(path.join(root,'js/course-gps.js'));
for(let i=0;i<HakoneGPS.testPoints.length;i++){
 const {point,direction,fix}=HakoneGPS.makeTestFix(gps,i);
 for(const k of ['latitude','longitude','accuracy'])assert.ok(Number.isFinite(fix.coords[k]));
 const m=HakoneGPS.nearest(gps,fix.coords.latitude,fix.coords.longitude,direction||'out');
 if(point.n){assert.equal(m.n,point.n);assert.ok(Math.abs(m.k-point.k)<.15);assert.ok(m.distance<.1)}
 else if(i===16)assert.ok(m.distance>10);
}
console.log('PASS: 10区間・場面境界・17 GPS地点');
class FakeNode{
 constructor(){this.children=new Map();this.attrs={};this._html='';this.textContent='';this.id='stage';this.style={setProperty(k,v){assert.ok(!/NaN|Infinity/.test(v))}};this.classList={toggle(){}};this.dataset={}}
 setAttribute(k,v){assert.ok(!/NaN|Infinity/.test(String(v)),k+': '+v);this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]||null}
 querySelector(q){if(!this.children.has(q))this.children.set(q,new FakeNode());return this.children.get(q)}
 append(n){this.children.set('append'+this.children.size,n)}
 set innerHTML(s){assert.ok(!/\b(?:NaN|Infinity|undefined)\b/.test(s.replace(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/g,'')));this._html=s}
 get innerHTML(){return this._html}
}
const ctx={window:{},document:{createElementNS:()=>new FakeNode()}};vm.createContext(ctx);
vm.runInContext(read('js/stage.js'),ctx);vm.runInContext(read('js/roadside.js'),ctx);
const R=ctx.window.Roadside;
const check=s=>assert.ok(typeof s==='string'&&s.includes('<svg')&&!/\b(?:NaN|Infinity|undefined)\b/.test(s));
for(const s of race.sections){
 check(R.sectionArt(s.n));
 for(const p of s.points){if(isStage(p))continue;if(p[2]==='river')check(R.bridge(p[0]));else check(R.art(p[2],false,s.n>5,p[0]));}
 const cd=course.sections.find(q=>q.n===s.n);
 for(const scene of cd.scenes)if(scene.terrainProfile)check(R.terrainProfile(scene.terrainProfile));
}
check(R.goal(false));check(R.goal(true));
for(const {s,a,type} of special){
 const z=new FakeNode();z.id='enter-'+s.n;
 const obj=ctx.window.HakoneStage.createStage(z,stages[type],[6,8,9].includes(s.n),{section:s.n,distance:a,debug:true});
 for(let j=0;j<=100;j++)obj.render(j/100);
 obj.setGpsKm((a.fromKm+a.toKm)/2);
 for(let j=100;j>=0;j--)obj.render(j/100);
 obj.setGpsKm(null);
 obj.render(.5);
 console.log('PASS: 特別ステージ',s.n,type,'往復レンダリング・GPS');
}
(async()=>{
 const deny=await new Promise((resolve,reject)=>HakoneGPS.freshFix({watchPosition(ok,err){setTimeout(()=>err({code:1}),1);return 1},clearWatch(){}},0,()=>{},()=>reject(Error('unexpected success')),resolve));assert.ok(deny.includes('許可されていません'));
 console.log('PASS: GPS拒否処理・SVG生成');
})().catch(e=>{console.error(e);process.exitCode=1});
