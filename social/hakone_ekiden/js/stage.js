"use strict";
(function(){
const N='http://www.w3.org/2000/svg', clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const fmt=n=>Number(n.toFixed(2)), pstr=p=>fmt(p[0])+' '+fmt(p[1]);
function catmull(points){let a=[];for(let i=0;i<points.length-1;i++){let p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];for(let j=0;j<24;j++){let t=j/24,t2=t*t,t3=t2*t;a.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)))}}a.push(points.at(-1));let distances=[0];for(let i=1;i<a.length;i++)distances.push(distances.at(-1)+Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]));return {a,distances,total:distances.at(-1)}}
function sample(curve,p){let d=clamp(p)*curve.total,lo=0,hi=curve.a.length-1;while(hi-lo>1){let m=(hi+lo)>>1;if(curve.distances[m]<=d)lo=m;else hi=m}let v=curve.a[lo],w=curve.a[hi],t=(d-curve.distances[lo])/(curve.distances[hi]-curve.distances[lo]||1);return [v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t]}
function tangent(c,p){let a=sample(c,p-.004),b=sample(c,p+.004),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/n,(b[1]-a[1])/n]}
const path=(d,fill,stroke='none',w=1,extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const ellipse=(x,y,rx,ry,f,extra='')=>'<ellipse cx="'+fmt(x)+'" cy="'+fmt(y)+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" '+extra+'/>';
function seeded(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function tree(x,y,k,type=0){return '<g transform="translate('+pstr([x,y])+') scale('+fmt(k)+')">'+ellipse(2,0,12,4,'#294d4525')+path('M0 0V-23','none','#6d6250',3)+ (type%3===0?path('M-15 -13L0 -46 15 -13 10 -14 18 -5H-18L-10 -14Z','#456c57')+path('M0 -46L0 -6 18 -5 10 -14 15 -13Z','#648569'):ellipse(-7,-24,12,13,'#66866a')+ellipse(7,-29,13,15,'#4c775f')+ellipse(0,-39,13,13,'#70937a'))+'</g>'}
function house(x,y,k,code=0){let colors=['#ded1ac','#c2d2cb','#e1c7a5'];return '<g transform="translate('+pstr([x,y])+') scale('+fmt(k)+')">'+ellipse(14,1,36,9,'#4a65533b')+path('M-29 -32L24 -32 24 0H-29Z',colors[code%3],'#858b7a',.7)+path('M24 -32L43 -44 43 -12 24 0Z','#b3b7a2','#858b7a',.7)+path('M-37 -32L-5 -54 31 -32Z','#52656b')+path('M-5 -54L14 -65 50 -43 31 -32Z','#6d8281')+path('M30 -32L50 -43 43 -44 24 -32Z','#3d5558')+path('M-21 -24H-10V-13H-21ZM1 -24H12V-13H1Z','#718f93')+path('M-6 0V-12H6V0','#777e73')+'</g>'}
function ridge(w,offset,base,amp,seed,color){let r=seeded(seed),d='M-120 '+base;for(let i=0;i<20;i++){let x=-120+i*w/12,y=base-amp*(.25+r()*.75);d+='L'+fmt(x)+' '+fmt(y)}return path(d+'V390H-120Z',color)}
function runner(){return '<g class="runner-shape"><ellipse cx="0" cy="2" rx="12" ry="3.3" fill="#263a4560"/><g class="run-body"><path class="leg-a" d="M1 -14L-9 -4 -17 -4" fill="none" stroke="#3e4b57" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path class="leg-b" d="M1 -14L13 -2 7 1" fill="none" stroke="#263c50" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-3 -31L4 -16" stroke="#e7e9e1" stroke-width="11" stroke-linecap="round"/><path d="M-7 -30L7 -17" stroke="#bc593d" stroke-width="4" stroke-linecap="round"/><path class="arm-a" d="M-2 -28L-11 -20 -7 -15" fill="none" stroke="#bc9277" stroke-width="3.4" stroke-linecap="round"/><path class="arm-b" d="M1 -29L10 -24 15 -30" fill="none" stroke="#d4ac8c" stroke-width="3.4" stroke-linecap="round"/><circle cx="1" cy="-39" r="5.5" fill="#d1a286"/><path d="M-4 -41Q1 -48 7 -40L6 -38 -4 -39Z" fill="#2d4149"/></g></g>'}
// The visible road is continuous beyond the stage boundaries; the camera and
// distance calculation still use the original curve, never the decorative tails.
function roadThrough(c,extension=900){
 const a=c.a[0],b=c.a.at(-1),v0=tangent(c,0),v1=tangent(c,1);
 return [[a[0]-extension*v0[0],a[1]-extension*v0[1]],...c.a,[b[0]+extension*v1[0],b[1]+extension*v1[1]]];
}
function terrain(c,side){
const through=roadThrough(c),first=through[0],last=through.at(-1);
let d='M'+through.map(pstr).join('L'), s='', r=seeded(313);
if(side){
 s+=path(d+'L'+fmt(last[0])+' 1000H'+fmt(first[0])+'Z','#a5b38f')+path(d,'none','#b7c29d',40);
 for(let i=0;i<15;i++){let x=-20+i*108,y=sample(c,clamp((x+40)/1500))[1];s+=house(x,y-32,.58+r()*.3,i);if(i%2===0)s+=tree(x+48,y-20,.7,1)}
 s+=path(d,'none','#d9d2bd',19)+path(d,'none','#6d7675',13)+path(d,'none','#f3efdb',1.1,'stroke-dasharray="8 8"');
 return s;
}
 // Broad terrain ribbons and cliff shading; all are original schematic shapes.
 s+=path(d,'none','#718b78',270)+path(d,'none','#91a589',208)+path(d,'none','#abb69a',115);
 // Contour accents follow local road offsets, making the relief visible.
 for(let k of [-75,-50,55,80]){
   let pts=[];for(let i=0;i<=160;i++){let t=i/160,p=sample(c,t),v=tangent(c,t);pts.push([p[0]-v[1]*k,p[1]+v[0]*k])}
   s+=path('M'+pts.map(pstr).join('L'),'none',k>0?'#718b79':'#c4ccb0',1.4,'opacity=".64"');
 }
 // River valley and lake are conceptual, not georeferenced.
 s+=path('M-280 370Q-110 270 70 360T340 398L385 475H-280Z','#86b2bf')+path('M-230 388Q-85 300 60 381T315 417','none','#c9dfe1',2);
 s+=path('M1720 -286Q1830 -250 1925 -292T2270 -280L2470 -229V40H1800Z','#90b4c3')+path('M1840 -260q40 -7 76 0m40 14q24 -5 65 0m35 -22q36 -5 72 0','none','#d1e6e7',1.8);
 let objects=[];
 for(let i=1;i<240;i++){let t=i/240,p=sample(c,t),v=tangent(c,t),sign=i%2===0?1:-1,k=32+r()*101,x=p[0]-v[1]*k*sign,y=p[1]+v[0]*k*sign;
 // avoid overlap on near-by hairpins
 let tooClose=c.a.some((q,j)=>j%4===0&&Math.hypot(q[0]-x,q[1]-y)<25);
 if(tooClose||x>1780&&y>-300)continue;
 objects.push({y,svg:tree(x,y,.55+r()*.75,i)});
 }
 for(let t of [.055,.085,.13,.61,.865,.93]){let p=sample(c,t),v=tangent(c,t),x=p[0]+v[1]*43,y=p[1]-v[0]*43;objects.push({y,svg:house(x,y,.78,t*100|0)})}
 objects.sort((a,b)=>a.y-b.y);s+=objects.map(o=>o.svg).join('');
 s+=path(d,'none','#425b55',31,'transform="translate(0 6)"')+path(d,'none','#d6dac6',29)+path(d,'none','#747e7b',23)+path(d,'none','#f5efcf',1.4,'stroke-dasharray="8 7"');
 // Tiny white delineator markers on the roadside.
 for(let i=2;i<155;i+=3){let p=sample(c,i/155),v=tangent(c,i/155),x=p[0]-v[1]*12,y=p[1]+v[0]*12;s+=path('M'+fmt(x)+' '+fmt(y)+'v-4','none','#e9e5d7',2)}
 return s;
}
// Map-informed Hakone model. Coordinates and DEM are independent of screen distance.
// A simplified oblique terrain view preserves headings and relative geographic positions.
function geoProject(lat,lon,h=0){
 return [(139.135-lon)*91000*.35,(lat-35.188)*111200*.25-h*.26];
}
function geoSample(rows,km){
 let lo=0,hi=rows.length-1;km=clamp(km,rows[0][0],rows[hi][0]);
 while(hi-lo>1){let m=(lo+hi)>>1;if(rows[m][0]<=km)lo=m;else hi=m}
 let a=rows[lo],b=rows[hi],t=(km-a[0])/(b[0]-a[0]||1);
 return [1,2,3].map(i=>a[i]+t*(b[i]-a[i]));
}
function geoPoint(rows,km){return geoProject(...geoSample(rows,km))}
// Symmetric distance-domain smoothing (not time-based), so scrolling back is identical.
function geoCamera(rows,km){
 const weights=[1,4,7,10,12,10,7,4,1];let x=0,y=0,total=0;
 for(let i=0;i<weights.length;i++){
  const p=geoPoint(rows,km+(i-4)*.055),w=weights[i];x+=p[0]*w;y+=p[1]*w;total+=w;
 }
 return [x/total,y/total];
}
// Simplify sub-pixel road noise without relocating real landmarks or large bends.
function simplifyRoad(pts,tolerance=1.35){
 const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;
 function split(lo,hi){
  const a=pts[lo],b=pts[hi],dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;let far=-1,best=tolerance*tolerance;
  for(let i=lo+1;i<hi;i++){
   const p=pts[i],u=d?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d):0;
   const e=(p[0]-a[0]-u*dx)**2+(p[1]-a[1]-u*dy)**2;
   if(e>best){best=e;far=i}
  }
  if(far>=0){keep[far]=1;split(lo,far);split(far,hi)}
 }
 split(0,pts.length-1);return pts.filter((p,i)=>keep[i]);
}
const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const setAttr=(el,key,value)=>{value=String(value);if(el.getAttribute(key)!==value)el.setAttribute(key,value)};
function terrainHeight(grid,lat,lon){
 let y=clamp((lat-grid.lat0)/grid.stepLat,0,grid.heights.length-1.0001),x=clamp((grid.lon0-lon)/grid.stepLon,0,grid.heights[0].length-1.0001),i=Math.floor(y),j=Math.floor(x),u=y-i,v=x-j;
 let a=grid.heights[i][j],b=grid.heights[i][j+1],c=grid.heights[i+1][j],d=grid.heights[i+1][j+1];
 return (a*(1-v)+b*v)*(1-u)+(c*(1-v)+d*v)*u;
}
function geoTerrain(g,onlyMesh=false){
 const grid=g.terrain,rows=grid.heights,N=rows[0].length,M=rows.length;
 const at=(i,j)=>geoProject(grid.lat0+i*grid.stepLat,grid.lon0-j*grid.stepLon,rows[i][j]);
 const project=([lat,lon,h])=>geoProject(lat,lon,h??terrainHeight(grid,lat,lon));
 const rgb=(r,g,b)=>'#'+[r,g,b].map(n=>Math.round(clamp(n,0,255)).toString(16).padStart(2,'0')).join('');
 const road=g.route5.map(r=>geoProject(...r.slice(1)));
 const roadD='M'+simplifyRoad(road).map(pstr).join('L');let s='';
 // Terrain facets: real DEM samples at roughly 200 m. Exaggerated oblique relief.
 // Paint from the far side towards the foreground.
 if(g.terrainImage&&!onlyMesh){s+='<image x="-12" y="-340" width="3850" height="2660" href="'+g.terrainImage+'"/>';}else for(let i=0;i<M-1;i++)for(let j=0;j<N-1;j++){
  const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j],d=rows[i+1][j+1],h=(a+b+c+d)/4;
  const light=clamp(((a+c)-(b+d))*.21+((a+b)-(c+d))*.15,-40,40);
  const e=clamp(h/1100),base=[154-25*e,171-20*e,139-9*e],fill=rgb(base[0]+light,base[1]+light,base[2]+light);
  s+=path('M'+[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)].map(pstr).join('L')+'Z',fill,fill,.8);
 }
 if(onlyMesh)return s;
 // Muted relief lessens visual noise during camera motion.
 s+='<rect x="-12" y="-340" width="3850" height="2660" fill="#e8eadb" opacity=".20"/>';
 // River and railway locations are simplified cartographic references, never ornamental repeats.
 for(const f of g.features.filter(f=>f.type==='river'||f.type==='pond')){
  let pts=f.coords.map(project),d='M'+pts.map(pstr).join('L');
  if(f.type==='pond')s+=path(d+'Z','#88b2bf','#779ca7',1);
  else s+=path(d,'none','#789a91',12)+path(d,'none','#7eaebc',6)+path(d,'none','#c7e0db',1.1);
  const indices=f.type==='river'?[.18,.43,.72,.9]:[.5];
  for(const t of indices){const p=pts[Math.floor(pts.length*t)];s+=geoLabel(f.name,p[0],p[1]+12,'#3c687a',9);}
 }
 for(const f of g.features.filter(f=>f.type==='rail')){
  let pts=f.coords.map(project),d='M'+pts.map(pstr).join('L');
  s+=path(d,'none','#d4c7ab',5)+path(d,'none','#6f6f69',2.8,'stroke-dasharray="5 2"')+path(d,'none','#c7c7b6',.9,'stroke-dasharray="1 3"');
 }
 for(const f of g.features.filter(f=>f.type==='branch')){
  let pts=f.coords.map(project);pts[0]=geoPoint(g.route5,9.22);let d='M'+pts.map(pstr).join('L');s+=path(d,'none','#e5deca',8)+path(d,'none','#85877c',5);
  const p=pts.at(-1);s+=geoLabel(f.name,p[0],p[1]-8,'#455a59');
 }
 // A modest amount of vegetation; the surface and actual road alignment remain the focus.
 let r=seeded(523),objects=[];
 for(let i=0;i<road.length;i+=8){
  const p=road[i],b=road[Math.min(i+3,road.length-1)],a=road[Math.max(i-3,0)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,v=[(b[0]-a[0])/n,(b[1]-a[1])/n];
  for(let sign of [-1,1]){
   let off=25+r()*28,x=p[0]-v[1]*off*sign,y=p[1]+v[0]*off*sign;
   if(road.some(q=>Math.hypot(q[0]-x,q[1]-y)<18))continue;
   // Keep trees away from checked water lines and stations.
   if(g.features.some(f=>f.coords.some(c=>{let q=project(c);return Math.hypot(q[0]-x,q[1]-y)<19})))continue;
   objects.push({y,svg:tree(x,y,.38+r()*.37,i+sign+2)});
  }
 }
 for(const l of g.labels.filter(l=>l.coord)){
  const p=project(l.coord),x=p[0],y=p[1];
  if(l.type==='station'){
   objects.push({y,svg:house(x,y,.30,1)+path('M'+fmt(x-8)+' '+fmt(y+4)+'h16','none','#e7dfc9',3)+geoLabel(l.name,x,y-22,'#28445e',10)});
  } else if(l.type==='hotel'){
   objects.push({y,svg:house(x,y,.58,2)+house(x+23,y-2,.38,0)+geoLabel(l.name,x+12,y-37,'#384d50',10)});
  }
 }
 objects.sort((a,b)=>a.y-b.y);s+=objects.map(o=>o.svg).join('');
 s+=path(roadD,'none','#53685d',12,'transform="translate(0 1.4)"')+path(roadD,'none','#e4e0ce',11)+path(roadD,'none','#747e7c',8)+path(roadD,'none','#f8f0da',1,'stroke-dasharray="6 5"');
 // Distinct checked landmarks. Location tags are placed at the actual chainage, not screen-arc-length.
 for(const l of g.labels.filter(l=>l.km!=null)){
  const p=geoPoint(g.route5,l.km),x=p[0],y=p[1];
  if(l.type==='crossing'){
   const a=geoPoint(g.route5,l.km-.04),b=geoPoint(g.route5,l.km+.04),v=[b[0]-a[0],b[1]-a[1]],n=Math.hypot(...v)||1;
   const q=[v[1]/n*13,-v[0]/n*13],t=[v[0]/n*2,v[1]/n*2];
   for(let k of [-1,1])s+=path('M'+pstr([x-q[0]+t[0]*k,y-q[1]+t[1]*k])+'L'+pstr([x+q[0]+t[0]*k,y+q[1]+t[1]*k]),'none','#4c514d',1.9);
   s+=path('M'+pstr([x+14,y-7])+'v-14m-5 0l10 10m0 -10l-10 10','none','#d4b856',2.5);
  }
  if(l.type==='summit'){
   s+=path('M'+pstr([x+10,y])+'v-22','none','#5c6662',2);
   s+='<rect x="'+fmt(x-6)+'" y="'+fmt(y-35)+'" width="32" height="15" rx="2" fill="#356078" stroke="#f7f4e3"/>'+geoLabel('874m',x+10,y-24,'#fff',9,false);
  }
  if(l.type==='hairpin'||l.type==='junction'||l.type==='crossing')s+=ellipse(x,y,3,3,'#b86446','stroke="#fff" stroke-width=".8"');
  s+=geoLabel(l.name,x,y+(l.type==='summit'?20:23),'#29465a',10);
 }
 return s;
}
function geoLabel(t,x,y,c,size=11,halo=true){return '<text x="'+fmt(x)+'" y="'+fmt(y)+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+c+'" '+(halo?'stroke="#f7f4e7" stroke-width="2.8" paint-order="stroke" stroke-linejoin="round"':'')+'>'+t+'</text>'}

// Distance-domain side view. Both directions have their own sampled DEM profile.
const SIDE_X=340,SIDE_Y=2.55,SIDE_BASE=276,SIDE_MAX=70;
function sideElevation(rows,km){
 let lo=0,hi=rows.length-1;km=clamp(km,rows[lo][0],rows[hi][0]);
 while(hi-lo>1){let m=(lo+hi)>>1;if(rows[m][0]<=km)lo=m;else hi=m}
 let a=rows[lo],b=rows[hi];return a[1]+(b[1]-a[1])*(km-a[0])/(b[0]-a[0]||1);
}
function sideGrade(rows,km){return (sideElevation(rows,km+.1)-sideElevation(rows,km-.1))/2}
function sidePoint(rows,km,from){return [(km-from)*SIDE_X,SIDE_BASE-sideElevation(rows,km)*SIDE_Y]}
// Original schematic temple grounds, not an architectural reconstruction.
function sideTemple(x,y){
 return '<g transform="translate('+pstr([x,y])+')">'+
 tree(-53,1,1.35,1)+tree(55,1,1.55,1)+tree(38,-8,1.1,0)+
 path('M-48 3H48L57 8H-57Z','#9baca0')+
 path('M-35 -39H35V1H-35Z','#d8c4a0','#84796a',.8)+
 path('M-32 -38H-25V1H-32ZM-11 -38H-5V1H-11ZM8 -38H14V1H8ZM27 -38H33V1H27Z','#746456')+
 path('M-4 -32H8V-7H-4ZM-23 -32H-13V-16H-23ZM16 -32H25V-16H16Z','#4b5853')+
 path('M-49 -37Q-23 -43 0 -67Q23 -43 49 -37L42 -32Q0 -37 -42 -32Z','#4b5f60','#354e51',1)+
 path('M-34 -40Q-15 -48 0 -65Q15 -48 34 -40M-22 -40Q-8 -52 0 -65M22 -40Q8 -52 0 -65M0 -67V-71','#607876','#91a297',1)+
 path('M-42 -32H42M-35 1H35M-35 5H35M-40 9H40','none','#a28b71',1.7)+
 path('M-12 0H12L17 9H-17Z','#9c9786')+'</g>';
}
function sideTerrain(rows,from,def,num){
 const points=rows.map(r=>sidePoint(rows,r[0],from)),a=points[0],b=points.at(-1),d='M'+points.map(pstr).join('L'),r=seeded(712);
 let s=path(d+'L'+fmt(b[0])+' 700H'+fmt(a[0])+'Z','#bdc5a9');
 s+=path(d,'none','#b1bda0',38)+path(d,'none','#d5dcc3',26,'transform="translate(0 19)"');
 const templeKm=def.templeKm?.[String(num)];
 for(let k=rows[0][0]+.04;k<rows.at(-1)[0];k+=.25){
  let p=sidePoint(rows,k,from),v=r();
  if(Number.isFinite(templeKm)&&Math.abs(k-templeKm)<.22)continue;
  if(v<.65)s+=house(p[0],p[1]-14,.52+r()*.24,Math.floor(r()*3));
  else s+=tree(p[0],p[1]-12,.60+r()*.32,1);
  if(r()>.42)s+=tree(p[0]+34,p[1]-12,.49+r()*.17,2);
 }
 if(Number.isFinite(templeKm)){const tp=sidePoint(rows,templeKm,from);s+=sideTemple(tp[0],tp[1]-20);}
 s+=path(d,'none','#65746c',21,'transform="translate(0 4)"')+path(d,'none','#e5decb',20)+path(d,'none','#6e7a7b',15)+path(d,'none','#fff5d9',1.2,'stroke-dasharray="8 7"');
 return s;
}

// Original finish scenery, not a reproduction of broadcasting graphics or event signage.
// Original front-facing illustration, independent of TV footage and event graphics.
// A restrained, editorial illustration with a slightly off-axis street perspective.
// No photographs, official marks or individual competitors are depicted.
function createStage(zone,def,reverse,opts){
 const svg=zone.querySelector('.stage-svg'), prof=zone.querySelector('.profile-svg'), isSide=def.kind==='side', curve=catmull(def.points), geo=def.geo, geoRows=geo?(reverse?geo.route6:geo.route5):null, W=420,H=360;
 const dist=opts.distance, num=opts.section, from=dist.fromKm,to=dist.toKm;
 const sideRows=def.elevation?.[String(num)]?.samples||null;
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('preserveAspectRatio','xMidYMid slice');
 let gradientId=zone.id+'-sky', fogId=zone.id+'-fog';
 svg.innerHTML='<defs><linearGradient id="'+gradientId+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a8cbdc"/><stop offset=".8" stop-color="#e3ede6"/></linearGradient><linearGradient id="'+fogId+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#c0d2c7"/><stop offset="1" stop-color="#829b83"/></linearGradient></defs><rect width="420" height="360" fill="url(#'+gradientId+')"/>'+ellipse(333,44,19,19,'#f3eac8','opacity=".9"')+
 '<g class="far">'+ridge(480,0,208,sideRows?28:isSide?83:150,54,'#a6bcb7')+'</g><g class="mid">'+ridge(470,0,270,sideRows?36:isSide?85:164,74,'#829e91')+ridge(470,0,305,sideRows?27:isSide?65:124,18,'#9eb4a1')+'</g>'+
 '<g class="world">'+(geo?(geo.worldImage?'<image x="-12" y="-340" width="3850" height="2660" href="'+geo.worldImage+'"/>':geoTerrain(geo)):sideRows?sideTerrain(sideRows,from,def,num):terrain(curve,isSide))+'</g><g class="runner">'+runner()+'</g>'+
 '<g class="map-transition"><rect width="420" height="360" fill="#f4f2e9"/>'+
 path('M210 -500V860','none','#ab9b7d',13,'vector-effect="non-scaling-stroke"')+
 path('M210 -500V860','none','#c8bca3',11,'vector-effect="non-scaling-stroke"')+
 path('M210 -500V860','none','#fffdf0',1,'stroke-dasharray="5 5" vector-effect="non-scaling-stroke"')+
 '<g class="transition-runner" transform="translate(210 180)"><ellipse cx="0" cy="0" rx="10" ry="14" fill="#f8f4e3" stroke="#657b79"/><path d="M-3 -2L-6 -10M3 -2L6 -9" stroke="#263b52" stroke-width="3.5" stroke-linecap="round"/><path d="M-6 -1L-10 5M6 -1L10 5" stroke="#ba967b" stroke-width="3.4" stroke-linecap="round"/><rect x="-6" y="-3" width="12" height="12" rx="4" fill="#dce3dc"/><path d="M-5 -3L5 9" stroke="#b86446" stroke-width="3.5"/><circle cx="0" cy="11" r="5" fill="#c89c7d"/><path d="M-5 10Q0 2 5 10" fill="#263b52"/></g></g>';
 const world=svg.querySelector('.world'),far=svg.querySelector('.far'),mid=svg.querySelector('.mid'),run=svg.querySelector('.runner'),shape=run.querySelector('.runner-shape');
 // Static IDs live within each SVG; use local references rather than global selectors.
 const x0=(geo||sideRows)?39:12,x1=408,xw=x1-x0;
 const xkm=k=>x0+xw*clamp((k-from)/(to-from));
 let raw=reverse?[...def.profile].reverse():def.profile, rawPeak=raw.indexOf(Math.max(...raw))/(raw.length-1);
 const peak=dist.landmarks.find(l=>l.name.includes('最高点'));
 const peakP=peak?clamp((peak.km-from)/(to-from),.03,.97):rawPeak;
 // Stretch only the schematic profile to align the published peak with its reference distance.
 // Do not infer elevation for other locations.
 function profileAt(p){
   if(geo){let km=from+(to-from)*clamp(p),h=geoSample(geoRows,km)[2];return clamp(h/900);}
   if(sideRows)return clamp(sideElevation(sideRows,from+(to-from)*clamp(p))/SIDE_MAX);
   const q=peakP>0&&peakP<1?(p<=peakP?p/peakP*rawPeak:rawPeak+(p-peakP)/(1-peakP)*(1-rawPeak)):p;
   const f=clamp(q)*(raw.length-1),i=Math.min(raw.length-2,Math.floor(f));
   return raw[i]+(raw[i+1]-raw[i])*(f-i);
 }
 let vals=Array.from({length:101},(_,i)=>profileAt(i/100)),px=i=>x0+i/(vals.length-1)*xw,py=v=>45-v*((geo||sideRows)?39:36),pd=vals.map((v,i)=>pstr([px(i),py(v)])).join('L');
 prof.setAttribute('viewBox','0 0 420 68');
 const regions=peak&&!sideRows?'<rect x="'+x0+'" y="3" width="'+fmt(xkm(peak.km)-x0)+'" height="43" fill="#e6bc9b" opacity=".25"/><rect x="'+fmt(xkm(peak.km))+'" y="3" width="'+fmt(408-xkm(peak.km))+'" height="43" fill="#b9d3e2" opacity=".35"/>':'';
 let ticks='';
 for(let k=Math.ceil(from);k<to;k++){const x=xkm(k),large=k%5===0;ticks+='<path d="M'+fmt(x)+' 47v'+(large?6:3)+'" stroke="#75877c"/>'+(large&&x-x0>=51&&408-x>=56?'<text x="'+fmt(x)+'" y="65" text-anchor="middle" font-size="11" fill="#37566b">'+k+' km</text>':'')}
 const dots=dist.landmarks.map(l=>{const x=xkm(l.km),y=py(profileAt((l.km-from)/(to-from)));return '<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+(l===peak?4:l.kind==='checkpoint'?3.5:2.6)+'" fill="'+(l===peak?'#b86446':l.kind==='checkpoint'?'#345571':'#718d79')+'" stroke="#fff" stroke-width="1"><title>'+l.name+' 約'+l.km+' km'+(l.elevationM?' 標高約'+l.elevationM+'m':'')+'</title></circle>'}).join('');
 const gridLines=(geo||sideRows)?(geo?[0,450,900]:[0,35,70]).map(h=>'<text x="35" y="'+fmt(py(h/(geo?900:SIDE_MAX))+3)+'" text-anchor="end" font-size="8.5" fill="#607470">'+h+'m</text>'+path('M'+x0+' '+fmt(py(h/(geo?900:SIDE_MAX)))+'H408','none','#788b782f',.7)).join(''):'';
 prof.innerHTML=regions+gridLines+'<path d="M'+x0+' 47L'+pd+'L408 47Z" fill="#c6d5bf" opacity=".7"/>'+path('M'+pd,'none','#5b7869',2)+path('M'+x0+' 48H408','none','#b5c0b4',1)+ticks+dots+'<line class="indicator" x1="12" y1="3" x2="12" y2="48" stroke="#b86446" stroke-width="1.5"/><circle class="profile-dot" cx="12" cy="47" r="4" fill="#b86446" stroke="#fff" stroke-width="1.1"/><text x="'+x0+'" y="65" font-size="11" fill="#37566b">'+from+' km</text><text x="408" y="65" font-size="11" text-anchor="end" fill="#37566b">'+to+' km</text>';
 const gpsNS='http://www.w3.org/2000/svg';
 const gpsRoad=document.createElementNS(gpsNS,'g');
 gpsRoad.setAttribute('class','gps-road-marker');gpsRoad.setAttribute('display','none');
 gpsRoad.innerHTML='<path d="M0 0L-7 -12H7Z" fill="#a83e38" stroke="#fff" stroke-width="1.4"/><circle cy="-16" r="9" fill="#a83e38" stroke="#fff" stroke-width="2"/><circle cy="-16" r="2.8" fill="#fff"/>';
 svg.append(gpsRoad);
 const gpsGraph=document.createElementNS(gpsNS,'g');
 gpsGraph.setAttribute('display','none');gpsGraph.setAttribute('class','gps-graph-marker');
 gpsGraph.innerHTML='<path d="M0 3V48" stroke="#a83e38" stroke-width="2" stroke-dasharray="3 2"/><circle r="5.8" fill="#fff" stroke="#a83e38" stroke-width="2.5"/>';
 prof.append(gpsGraph);
 let gpsKm=null;
 function setGpsKm(k){
   const next=Number.isFinite(k)&&k>=from&&k<=to?k:null;
   if(next===gpsKm)return;
   gpsKm=next;gpsGraph.setAttribute('display',next===null?'none':'inline');gpsRoad.setAttribute('display','none');
   if(next!==null){const x=xkm(next),y=py(profileAt((next-from)/(to-from)));gpsGraph.setAttribute('transform','translate('+fmt(x)+' 0)');gpsGraph.querySelector('circle').setAttribute('cy',fmt(y))}
   const prior=last;last=-1;render(prior<0?0:prior);
 }
 let last=-1,lastKmText='',lastLandmarkKey='';
 // Fixed heading lookup provides identical runner orientation when revisiting a point.
 let heading=[];if(geo){let facing=reverse?-1:1;for(let k=from;k<=to+.021;k+=.02){let a=geoCamera(geoRows,k-.15),b=geoCamera(geoRows,k+.15),vx=(b[0]-a[0])/(Math.hypot(b[0]-a[0],b[1]-a[1])||1);if(Math.abs(vx)>.32)facing=vx<0?-1:1;heading.push(facing)}}
 const overlay=svg.querySelector('.map-transition'),mapRunner=overlay.querySelector('.transition-runner'),panel=zone.querySelector('.stage-panel'),hint=zone.querySelector('.stage-hint');
 function render(p){p=clamp(p);if(Math.abs(p-last)<.00003)return;last=p;
   let edge=clamp(Math.min(p,1-p)/.16),mix=edge*edge*(3-2*edge);
   setAttr(overlay,'opacity',fmt(1-mix));
   setAttr(mapRunner,'opacity',geo?fmt(1-mix):mix<.5?'1':'0');
   setAttr(run,'opacity',geo?fmt(mix):mix>=.5?'1':'0');
   panel.style.setProperty('--stage-mix',mix.toFixed(3));
   hint.setAttribute('aria-hidden',String(mix<.15));
   let travel=clamp((p-.06)/.88),t=reverse?1-travel:travel,pt=sample(curve,t),v=tangent(curve,t),dir=reverse?-1:1;
   const km=from+(to-from)*p;
   let cameraPt=pt;
   if(geo){
    pt=geoPoint(geoRows,km);cameraPt=geoCamera(geoRows,km);
    let a=geoCamera(geoRows,km-.15),b=geoCamera(geoRows,km+.15),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1;v=[(b[0]-a[0])/n,(b[1]-a[1])/n];dir=1;
   }else if(sideRows){
    pt=sidePoint(sideRows,km,from);cameraPt=pt;let a=sidePoint(sideRows,km-.1,from),b=sidePoint(sideRows,km+.1,from),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1;v=[(b[0]-a[0])/n,(b[1]-a[1])/n];dir=1;
   }
   let vx=v[0]*dir,vy=v[1]*dir,landscapeX=geo?210:isSide?135:210-70*vx,landscapeY=geo?222:sideRows?pt[1]:isSide?255:235;
   let anchor=210+(landscapeX-210)*mix,anchorY=180+(landscapeY-180)*mix;
   // Fixed scale & anchor for Hakone. Runner may move slightly inside the frame, but stays on its real road.
   let z=geo?1.12:isSide?1.02:.96,zx=isSide&&reverse&&!sideRows?-z:z,tx=anchor-cameraPt[0]*zx,ty=anchorY-cameraPt[1]*z;
   world.setAttribute('transform','translate('+fmt(tx)+' '+fmt(ty)+') scale('+zx+' '+z+')');
   if(sideRows){
    setAttr(far,'transform','translate('+fmt(-p*40)+' 0)');setAttr(mid,'transform','translate('+fmt(-p*65)+' 0)');
   }else if(!geo){
    far.setAttribute('transform','translate('+fmt(-p*85)+' '+fmt((sample(curve,t)[1]-curve.a[0][1])*.035)+')');
    mid.setAttribute('transform','translate('+fmt(-p*112)+' '+fmt((sample(curve,t)[1]-curve.a[0][1])*.06)+')');
   }
   run.setAttribute('transform','translate('+fmt(tx+pt[0]*zx)+' '+fmt(ty+pt[1]*z)+')');
   if(gpsKm!==null){
    const gp=geo?geoPoint(geoRows,gpsKm):sideRows?sidePoint(sideRows,gpsKm,from):sample(curve,reverse?1-clamp(((gpsKm-from)/(to-from)-.06)/.88):clamp(((gpsKm-from)/(to-from)-.06)/.88));
    const gx=tx+gp[0]*zx,gy=ty+gp[1]*z;
    // The marker is a fixed route coordinate, not the animated illustration runner.
    gpsRoad.setAttribute('display',mix>.65&&gx>16&&gx<W-16&&gy>35&&gy<H-10?'inline':'none');
    gpsRoad.setAttribute('transform','translate('+fmt(gx)+' '+fmt(gy)+')');
   }
   // Ignore near-vertical heading jitter; change facing only on a sustained horizontal heading.
   let facing=geo?heading[Math.min(heading.length-1,Math.round((km-from)/.02))]:isSide?1:(vx<0?-1:1),lean=geo?clamp(vy*3,-3,3)*facing:clamp(vy*8,-8,8)*facing;
   shape.setAttribute('transform','scale('+facing+' 1) rotate('+fmt(lean)+')');
   let gait=Math.sin(p*(geo?135:isSide?175:270)),g=-gait;
   shape.querySelector('.leg-a').setAttribute('d','M1 -14L'+fmt(-6+9*gait)+' -5 '+fmt(-10+13*gait)+' '+fmt(-1-4*Math.max(0,g)));
   shape.querySelector('.leg-b').setAttribute('d','M1 -14L'+fmt(6-9*gait)+' -5 '+fmt(10-13*gait)+' '+fmt(-1-4*Math.max(0,gait)));
   let vprof=profileAt(p),x=x0+xw*p;
   let mark=prof.querySelector('.indicator');mark.setAttribute('x1',x);mark.setAttribute('x2',x);
   let dot=prof.querySelector('.profile-dot');dot.setAttribute('cx',x);dot.setAttribute('cy',py(vprof));
   if(geo)setText(zone.querySelector('.stage-distance'),'標高 約'+Math.round(geoSample(geoRows,km)[2]/5)*5+'m（地表）');
   if(sideRows){const grade=sideGrade(sideRows,km);setText(zone.querySelector('.stage-distance'),'標高 約'+Math.round(sideElevation(sideRows,km))+'m　勾配 '+(Math.abs(grade)<.05?'0.0':(grade>0?'+':'')+grade.toFixed(1))+'%');}
   const kmText=km.toFixed(1);if(kmText!==lastKmText){zone.querySelector('.stage-pct').innerHTML='<small>約</small> '+kmText+'<small> km</small>';lastKmText=kmText;}
   const phases=def.phases,phaseIndex=Math.min(phases.length-1,Math.floor(p*phases.length));
   let label=phases[reverse?phases.length-1-phaseIndex:phaseIndex];
   if(peak&&num===5) label=km<peak.km?'山上り':'峠を越えて芦ノ湖へ';
   if(peak&&num===6) label=km<peak.km?'序盤の上り':'山下り';
   if(sideRows){const grade=sideGrade(sideRows,km);label=grade>.4?'上り坂':grade<-.4?'下り坂':'緩やかな区間';}
   if(mix<.12)label=p<.5?(isSide?'坂道へ':'山道へ'):'ルート絵巻へ戻る';
   setText(zone.querySelector('.stage-status'),label);
   const near=dist.landmarks.reduce((best,l)=>!best||Math.abs(l.km-km)<Math.abs(best.km-km)?l:best,null);
   const here=near&&Math.abs(near.km-km)<=.22?near:null;
   const next=dist.landmarks.find(l=>l.km>km&&l!==here);
   const lastPoint=[...dist.landmarks].reverse().find(l=>l.km<=km);
   const sign=zone.querySelector('.stage-location');
   if(sign){
     const display=here||next||lastPoint;
     sign.hidden=!display;
     const key=display?[display.name,display.km,here?'here':next?'next':'passed'].join('|'):'';
     if(display&&key!==lastLandmarkKey){
      lastLandmarkKey=key;
      sign.dataset.kind=display.kind||'landmark';
      sign.classList.toggle('at-point',!!here);
      sign.querySelector('.location-status').textContent=here?'通過付近':next?'次の地点':'通過済み';
      sign.querySelector('.location-name').textContent=display.name.replace(/定点(?:（前年）)?$/,'');
      sign.querySelector('.location-km').textContent='約 '+display.km.toFixed(1)+' km';
      const source=({'official':'大会公式','current-description':'コース解説','previous-checkpoint':'第102回定点','reference-map':'参考地図','historical-guide':'過去資料','official-map':'第103回規制図','dem-estimate':'地表推定'})[display.quality]||'参考資料';
      const detail=display.elevationM?'標高 約'+display.elevationM+'m':display.detail||'';
      sign.querySelector('.location-detail').textContent=detail?source+' ｜ '+detail:source;
     }
     setText(zone.querySelector('.stage-landmark'),here&&next?'次：'+next.name.replace(/定点(?:（前年）)?$/,'')+' '+next.km.toFixed(1)+'km':here?'通過付近：'+here.name.replace(/定点(?:（前年）)?$/,''):'');
   }else zone.querySelector('.stage-landmark').textContent=here?here.name:'';

   if(opts.debug)zone.querySelector('.stage-debug').textContent='p='+p.toFixed(3)+' / '+(reverse?'reverse':'forward')+' / tangent='+vx.toFixed(2)+','+vy.toFixed(2);
 }
 render(0);
 return {zone,render,curve,setGpsKm};
}
window.HakoneStage={createStage,catmull,sample,roadThrough};
})();
