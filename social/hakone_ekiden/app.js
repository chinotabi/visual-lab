"use strict";
(async function(){
const $=id=>document.getElementById(id), esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let race,stageData,course;
try{if($('embedded-race')){race=JSON.parse($('embedded-race').textContent);stageData=JSON.parse($('embedded-stages').textContent);course=JSON.parse($('embedded-course-distance').textContent)}else{[race,stageData,course]=await Promise.all(['data/race.json?v=1.1','data/stages.json?v=1.1','data/course-distance.json?v=1.1'].map(async u=>{let r=await fetch(u);if(!r.ok)throw Error(u);return r.json()}))}}catch(err){$('route').textContent='データを読み込めませんでした。確認用HTMLをご利用ください。';console.error(err);return}
const header=$('header'), route=$('route'), selector=$('section-select'), params=new URLSearchParams(location.search),gpsDebug=params.get('debug')==='1',debug=params.has('debug')&&!gpsDebug, reduced=matchMedia('(prefers-reduced-motion: reduce)');let dir='out',stages=[],frame=0,activeSections=[];
let gpsData=null,gpsFix=null,gpsMatch=null,gpsCity=null,gpsCityAllowed=null,gpsCancel=null,gpsRequest=0,gpsLastTimestamp=0,gpsTest=false;
function art(type,wide=false,reverse=false,label=''){return Roadside.art(type,wide,reverse,label)}
const relayRules={2:'繰り上げ出発：先頭通過から10分超',3:'繰り上げ出発：先頭通過から10分超',4:'繰り上げ出発：先頭通過から15分超',5:'繰り上げ出発：先頭通過から15分超',6:'往路の首位との差が10分超なら一斉出発',7:'繰り上げ出発：先頭通過から20分超',8:'繰り上げ出発：先頭通過から20分超',9:'繰り上げ出発：先頭通過から20分超',10:'繰り上げ出発：先頭通過から20分超'};
function relay(n,name){return '<div class="relay-wrap"><div class="relay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3H9L20 20 15 22Z" fill="#b86446"/><path d="M13 3H20L10 19 4 17Z" fill="#d68b6a"/></svg>'+esc(name)+' '+(n===1||n===6?'スタート':'中継所')+'</div>'+(relayRules[n]?'<div class="relay-rule">'+esc(relayRules[n])+'</div>':'')+'</div>'}
const focusPoints={
 1:{'六郷橋':'終盤の勝負どころ'},
 2:{'権太坂':'登坂の難所','戸塚の壁':'残り約3kmの上り返し'},
 3:{'遊行寺坂':'下り坂','浜須賀交差点':'海岸区間へ','湘南大橋':'相模川河口の開けた橋'},
 4:{'酒匂橋':'橋の小さな起伏','箱根板橋・風祭':'残り約1kmの上り'},
 5:{'箱根の山上り':'国道最高地点 874m','元箱根':'峠から下り、湖畔へ'},
 6:{'箱根の山下り':'最初の約4.5kmは上り','箱根湯本':'残り約3kmも脚力勝負'},
 7:{'二宮':'小さな起伏が続く'},
 8:{'遊行寺坂':'終盤の上り'},
 9:{'戸塚方面':'最初の約3kmは下り','権太坂':'上り返しと下り','生麦':'たすきリレーへ'},
 10:{'銀座・京橋':'最終盤の中央通り','日本橋':'フィニッシュ目前'}
};
function conditionMarkup(c){return c?'<span class="course-condition">'+Roadside.condition(c.kind)+'<span>'+esc(c.label)+'</span></span>':''}
function watchMarkup(s){return s.watch?'<div class="section-watch"><span class="watch-caption">観戦の見どころ</span><p>'+esc(s.watch)+'</p>'+conditionMarkup(s.watchCondition)+'</div>':''}
function focusLabel(n,name){let t=focusPoints[n]?.[name];return t?'<span class="focus-point">'+esc(t)+'</span>':''}
// All point slots share a provisional distance scale; no position is presented as measured.
const weight=p=>Number(p[3])||1;
const runnerIcon='<svg viewBox="0 0 32 40" aria-hidden="true"><ellipse cx="16" cy="21" rx="10" ry="14" fill="#f8f4e3" stroke="#657b79" stroke-width="1"/><path d="M13 14L10 6M19 14L22 7" stroke="#263b52" stroke-width="3.5" stroke-linecap="round"/><path d="M10 15L6 21M22 15L26 21" stroke="#ba967b" stroke-width="3.4" stroke-linecap="round"/><rect x="10" y="13" width="12" height="12" rx="4" fill="#dce3dc"/><path d="M11 13L21 25" stroke="#b86446" stroke-width="3.5"/><circle cx="16" cy="29" r="5" fill="#c89c7d"/><path d="M11 28Q16 20 21 28" fill="#263b52"/></svg>';
// The runner is a viewport overlay, independent of the very long scrollable route.
const normalRunner=document.createElement('div');
normalRunner.className='normal-runner';
normalRunner.setAttribute('aria-hidden','true');
normalRunner.hidden=true;
normalRunner.innerHTML=runnerIcon;
document.body.append(normalRunner);
const fmt=x=>Number(x).toFixed(1);
const sectionData=n=>course.sections.find(s=>s.n===+n);
const sceneAttrs=(d,i)=>' data-scene-index="'+i+'" data-from="'+d.fromKm+'" data-to="'+d.toKm+'" data-anchor="'+d.positionKm+'"';
const qualityLabel={'official':'公式','current-description':'コース解説','previous-checkpoint':'第102回大会の通過計測地点（参考）','reference-map':'参考地図','historical-guide':'過去大会資料（参考）','official-map':'第103回交通規制図（地点名）','dem-estimate':'地表標高・推定'};
const shortQuality={'official':'大会公式','current-description':'コース解説','previous-checkpoint':'第102回定点','reference-map':'参考地図','historical-guide':'過去資料','official-map':'第103回規制図','dem-estimate':'地表推定'};
function sourceMark(q){return '<span class="distance-source" title="'+esc(qualityLabel[q]||'参考資料')+'">'+esc(shortQuality[q]||'参考資料')+'</span>'}
function distanceLabel(d){return d.publishedDistance?'<span class="point-km"><small>約</small> '+fmt(d.positionKm)+' <small>km</small></span>'+sourceMark(d.quality):''}

function stageMarkup(id,title,n,km,d,i){
 const range='約 '+fmt(d.fromKm)+' – '+fmt(d.toKm)+' km';
 return '<div class="stage-zone" id="enter-'+n+'" data-kind="'+id+'" data-n="'+n+'" data-km="'+km+'"'+sceneAttrs(d,i)+'><div class="stage-panel"><div class="stage-chapter"><span>'+n+'区　'+esc(title)+focusLabel(n,title)+'</span><small>'+range+'</small></div><div class="stage-top stage-hud"><div><div class="stage-status">山道へ</div><div class="stage-distance">区間距離（目安）</div></div><div class="stage-pct">約 '+fmt(d.fromKm)+'<small> km</small></div></div><div class="stage-frame"><svg class="stage-svg" role="img" aria-label="'+esc(title)+'の模式景観"></svg><div class="stage-hint stage-hud">'+(id==='hakone'?'地形俯瞰・模式表現':'高さを強調（約8倍）')+'</div>'+(d.landmarks?.length?'<div class="stage-location" hidden><span class="location-status"></span><div class="location-main"><strong class="location-name"></strong><span class="location-km"></span></div><small class="location-detail"></small></div>':'')+'</div><div class="stage-foot stage-hud"><div class="minihead"><span>'+(id==='hakone'?'標高・距離（地表目安）':'標高（地表目安）・勾配は200m平均')+'</span><span class="stage-landmark"></span></div><svg class="profile-svg" role="img" aria-label="模式的な起伏と区間内距離"></svg><div class="stage-actions"><span class="gesture">↓ 前進　↑ 戻る</span><button class="skip" data-skip="'+n+'">先へ進む</button></div></div>'+(debug?'<div class="stage-debug"></div>':'')+'</div></div><div id="exit-'+n+'" class="stage-exit"><span>縦の絵巻へ　約 '+fmt(d.toKm)+' km</span></div>'
}
function pointMarkup(p,s,km,d,i){
 const [name,desc,type,,side='auto',road='']=p, coast=['coast','fuji','pinecoast'].includes(type);
 const cl=side==='auto'?'':(' art-'+side);
 const roadTag=road?'<span class="road-tag">'+esc(road)+'</span>':'';
 const junctionIcon='<svg class="junction-icon" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 1v16M1 9h16" stroke="currentColor" stroke-width="5"/><path d="M9 1v16M1 9h16" stroke="#f7f5ec" stroke-width="1" stroke-dasharray="2 2"/></svg>';
 const roadside=(d.roadsidePoints||[]).filter(l=>l.kind!=='junction').map(l=>'<span class="roadside-point '+(l.kind==='junction'?'junction-point':'')+'" title="'+esc(qualityLabel[l.quality]||'参考資料')+'">'+(l.kind==='junction'?junctionIcon:'')+'<span>'+esc(l.name.replace(/定点(?:（前年）)?$/,''))+(Number.isFinite(l.km)?' <small>約'+fmt(l.km)+' km</small>':'')+'</span>'+sourceMark(l.quality)+'</span>').join('');
 const mainMark=(d.kind==='junction'?'<span class="main-junction">'+junctionIcon+'</span>':'');

 if(['gontazaka','hakone','yugyoji'].includes(type))return stageMarkup(type,name,s.n,km,d,i);
 if(type==='river')return '<div class="river-row distance-slot" data-km="'+km+'" data-scene="'+s.art+'"'+sceneAttrs(d,i)+'>'+Roadside.bridge(name)+'<div class="river-info"><span class="name">'+esc(name)+'</span>'+mainMark+distanceLabel(d)+'<span class="desc">'+esc(desc)+'</span>'+focusLabel(s.n,name)+conditionMarkup(d.condition)+roadTag+roadside+'</div></div>';
 return '<div class="place-row distance-slot'+cl+(coast?' coast-slot':'')+'" data-km="'+km+'" data-scene="'+type+'" data-side="'+side+'"'+sceneAttrs(d,i)+'>'+(coast?'<div class="coast-ribbon '+side+'" aria-hidden="true"><span>相模湾 · 海側</span></div>':'')+ '<div class="label">'+(type==='fuji'?Roadside.fujiLand():'')+'<span class="name">'+esc(name)+'</span>'+mainMark+distanceLabel(d)+roadTag+'<span class="desc">'+esc(desc)+'</span>'+focusLabel(s.n,name)+conditionMarkup(d.condition)+roadside+'</div><i class="pin"></i>'+(coast?'':d.terrainProfile?Roadside.terrainProfile(d.terrainProfile):art(type,false,dir==='in',name))+'</div>';
}
function build(direction,scroll=true){
 stopAuto();
 dir=direction; $('out').setAttribute('aria-pressed',String(dir==='out'));$('in').setAttribute('aria-pressed',String(dir==='in'));
 let secs=race.sections.filter(s=>dir==='out'?s.n<=5:s.n>5),cum=0;selector.innerHTML=secs.map(s=>'<option value="'+s.n+'">'+s.n+'区　'+esc(s.from)+' → '+esc(s.to)+'</option>').join('')+'<option value="finish">'+(dir==='out'?'芦ノ湖　往路ゴール':'大手町　復路ゴール')+'</option>';
 route.innerHTML=secs.map(s=>{let start=cum;cum+=s.km;let totalWeight=s.points.reduce((a,p)=>a+weight(p),0);return '<section class="segment" id="section-'+s.n+'" data-num="'+s.n+'">'+relay(s.n,s.from)+'<div class="section-head"><div class="section-heading"><div class="section-num">'+s.n+'<small>区</small></div><div class="section-name"><strong>'+esc(s.from)+' → '+esc(s.to)+'</strong><span>'+esc(s.theme)+'</span></div><div class="section-km">'+s.km.toFixed(1)+'<small> km</small><span class="official-km">公式区間距離</span></div></div><div class="section-distance"><span>'+(dir==='out'?'往路':'復路')+' スタートから</span><span>'+start.toFixed(1)+' → '+cum.toFixed(1)+' km</span></div></div><div class="landscape-strip">'+Roadside.sectionArt(s.n)+'</div>'+watchMarkup(s)+'<div class="point-list">'+s.points.map((p,i)=>pointMarkup(p,s,s.km*weight(p)/totalWeight,sectionData(s.n).scenes[i],i)).join('')+'</div></section>'}).join('')+
 '<section class="endpoint" id="goal-end"><div class="landscape-strip">'+Roadside.goal(dir==='in')+'</div><h2>'+(dir==='out'?'芦ノ湖　往路ゴール':'大手町　復路ゴール')+'</h2><div class="finish-km">'+(dir==='out'?'107.5':'109.6')+' <small>km</small></div>'+(dir==='in'?'<div class="total-finish">往復 217.1 km</div>':'')+'<p>'+(dir==='out'?'湖のほとりで、次の朝へ。':'東京から箱根、そして東京へ。')+'</p><button id="next-day">'+(dir==='out'?'復路へ進む →':'往路に戻る →')+'</button></section>';
 normalRunner.hidden=true;
 activeSections=[...route.querySelectorAll('.segment')];stages=[...route.querySelectorAll('.stage-zone')].map(z=>HakoneStage.createStage(z,stageData[z.dataset.kind],+z.dataset.n===6||+z.dataset.n===9||+z.dataset.n===8,{debug,distance:sectionData(+z.dataset.n).scenes[+z.dataset.sceneIndex],section:+z.dataset.n}));
 route.classList.toggle('stage-static',reduced.matches);$('next-day').onclick=()=>build(dir==='out'?'in':'out');
 layoutDistance();if(gpsFix)applyGps(false);if(scroll){window.scrollTo({left:0,top:0,behavior:'auto'});requestAnimationFrame(sync)}sync();
}
function jump(id){stopAuto();let el=$(id);if(!el)return;header.classList.add('compact');measure();requestAnimationFrame(()=>{el.scrollIntoView({block:'start',inline:'nearest',behavior:'auto'});requestAnimationFrame(sync)})}
// Hysteresis: shrinking the sticky header can move scrollY by its own height.
 // Never switch both ways at the same threshold; keep the current state in between.
const HEADER_COLLAPSE_Y=180, HEADER_EXPAND_Y=20;
function compactState(compact,y){
 return compact ? y>HEADER_EXPAND_Y : y>=HEADER_COLLAPSE_Y;
}
function syncHeader(){
 const y=Math.max(0,window.scrollY);
 const compact=header.classList.contains('compact');
 const next=compactState(compact,y);
 if(next!==compact)header.classList.toggle('compact',next);
}
let measuredHead=-1;
function measure(){const h=header.offsetHeight;if(h!==measuredHead){document.documentElement.style.setProperty('--head',h+'px');measuredHead=h}}
// Keep a stable scale while Safari's address bar opens and closes.
const vhProbe=document.createElement('div');vhProbe.className='viewport-measure';vhProbe.setAttribute('aria-hidden','true');document.body.append(vhProbe);
const stableHeight=()=>vhProbe.offsetHeight||window.innerHeight;
const distanceRate=()=>stableHeight()*.36;
function distanceKey(){return [route.clientWidth,stableHeight(),header.offsetHeight,reduced.matches].join(':')}
function roadsideArt(type,i){
 const variants={
  city:['city','station','city'],station:['city','elevated','city'],elevated:['city','elevated'],railcross:['station','city'],
  tower:['city','palace'],palace:['city','pine'],ginza:['city','ginza'],nihonbashi:['city','palace'],
  factory:['factory','commercial','residential'],yokohama:['commercial','city','yokohama'],
  hills:['hillside','residential','oldstreet'],temple:['hillside','pine'],pine:['pine','oldstreet'],cedar:['cedar','mountain'],
  castle:['oldstreet','hillside'],onsen:['mountain','hakonerail'],hakonerail:['mountain','residential'],
  lake:['mountain','cedar'],coast:['pine','baytown'],fuji:['pine','residential'],pinecoast:['pine','baytown']
 };
 const pool=variants[type]||['hills','city','pine'];
 return Roadside.art(pool[i%pool.length],true);
}
function canFlag(n,index){
 const sd=sectionData(n),d=sd.scenes[index];
 return index>0&&index<sd.scenes.length-1&&d.kind!=='junction'&&!d.roadsidePoints?.some(p=>p.kind==='junction')&&!/橋|交差点|中継所|ゴール/.test(d.name);
}
function decorateSlot(el,height){
 el.querySelectorAll('.roadside-scene,.cheer-scene').forEach(n=>n.remove());
 if(el.classList.contains('river-row'))return;
 const index=+el.dataset.sceneIndex||0, n=+el.closest('.segment').dataset.num;
 const sd=sectionData(n),d=sd.scenes[index];
 const coast=el.classList.contains('coast-slot'),land=el.dataset.side==='right'?'left':'right';
 const labelH=el.querySelector('.label')?.offsetHeight||80,artH=el.querySelector('.spot-art')?.getBoundingClientRect().height||0;
 const reserve=Math.max(labelH,artH)/2+7,center=height/2;
 const bands=[[6,center-reserve],[center+reserve,height-6]];
 const urban=['city','station','elevated','factory','yokohama','ginza','nihonbashi','palace','railcross','tower'].includes(el.dataset.scene);
 // Dense within Tokyo (before/after the Tama River); lighter elsewhere.
 const tokyo=(n===1&&index<7)||(n===10&&index>=2);
 const density=tokyo?2:urban?1:0;
 let html='',flagBudget=density>=1?2:1;
 // Favor walkways away from marked junctions, bridges and relay/finish areas.
 const flagAllowed=canFlag(n,index);
 for(let band=0;band<bands.length;band++){
  const [a,b]=bands[band],space=b-a;if(space<23)continue;
  const sides=coast?[land]:(density>=1?['left','right']:[(index+band)%2?'left':'right']);
  const len=Math.min(density===2?172:density===1?116:76,Math.floor(space)),y=band? a:b-len;
  for(const side of sides){
    const flag=flagAllowed&&flagBudget>0&&len>=44;
    if(flag)flagBudget--;
    html+='<div class="cheer-scene '+side+(density===2?' dense':'')+'" style="top:'+Math.round(y)+'px;height:'+len+'px" aria-hidden="true">'+Roadside.cheer(n*97+index*37+band*11+(side==='right'?7:0),side==='right',len,flag,density)+'</div>';
  }
  // Secondary scenery remains farther from the route than the crowd.
  if(!coast&&space>148&&density!==2){
    html+='<div class="roadside-scene '+((index+band)%2?'right':'left')+'" style="top:'+Math.round((a+b)/2)+'px" aria-hidden="true">'+roadsideArt(el.dataset.scene,index+band)+'</div>';
  }
 }
 el.insertAdjacentHTML('beforeend',html);
}
function slotKm(el,p){
 const a=+el.dataset.from,b=+el.dataset.anchor,c=+el.dataset.to;
 return p<=.5?a+(b-a)*p*2:b+(c-b)*(p-.5)*2;
}
function distanceTicks(el,height){
 el.querySelectorAll('.km-tick').forEach(n=>n.remove());
 if(reduced.matches)return;
 let a=+el.dataset.from,b=+el.dataset.anchor,c=+el.dataset.to;
 for(let k=Math.max(1,Math.ceil(a));k<c;k++){
  let t=k<=b?.5*(k-a)/(b-a||1):.5+.5*(k-b)/(c-b||1);
  if(!Number.isFinite(t))continue;
  const actual=t*height, half=k%5===0?18:14, y=Math.max(half+2,Math.min(height-half-2,actual)), shifted=Math.abs(y-actual)>1;
  if(shifted)el.insertAdjacentHTML('beforeend','<i class="km-anchor" style="top:'+Math.round(actual)+'px;height:'+Math.max(1,Math.abs(y-actual))+'px;transform:'+(y<actual?'translateY(-100%)':'none')+'" aria-hidden="true"></i>');
  el.insertAdjacentHTML('beforeend','<span class="km-tick'+(k%5===0?' major':'')+'" style="top:'+Math.round(y)+'px" aria-hidden="true"><b>'+k+'</b><small>km</small></span>');
 }
}
let layoutKey='';
function layoutDistance(){
 const rate=distanceRate(); // CSS px per provisional km, identical for both modes
 route.querySelectorAll('.distance-slot').forEach(el=>{let a=+el.dataset.from,b=+el.dataset.anchor,c=+el.dataset.to;let height=Math.max(155,(c-a)*rate*.43,Math.max(b-a,c-b)*2*45);let label=el.querySelector('.label');if(label)height=Math.max(height,label.offsetHeight+96);if(el.classList.contains('river-row')){const info=el.querySelector('.river-info'),bridge=el.querySelector('.bridge-art');height=Math.max(170,Math.min(height,210),(info?.offsetHeight||0)+(bridge?.getBoundingClientRect().height||0)+24);}el.style.height=height+'px';if(label&&!el.classList.contains('river-row')){const artH=el.querySelector('.spot-art')?.getBoundingClientRect().height||0;const flag=canFlag(+el.closest('.segment').dataset.num,+el.dataset.sceneIndex);height=Math.max(height,Math.max(label.offsetHeight,artH)+(flag?118:80));el.style.height=height+'px'}decorateSlot(el,height);distanceTicks(el,height)});
 for(const s of stages){const panel=s.zone.querySelector('.stage-panel');s.zone.style.height=reduced.matches?'auto':(panel.offsetHeight+Number(s.zone.dataset.km)*rate)+'px'}
 drawGps();layoutKey=distanceKey();
}
function probeOffset(){
 const desired=header.offsetHeight+5+(stages[0]?.zone.querySelector('.stage-chapter').offsetHeight||0)+(stages[0]?.zone.querySelector('.stage-top').offsetHeight||45)+(stages[0]?.zone.querySelector('.stage-svg').getBoundingClientRect().height||300)/2;
 // Keep the shared reading point inside the visible viewport, including short mobile viewports.
 const vv=window.visualViewport, bottom=(vv?.offsetTop||0)+(vv?.height||window.innerHeight);
 const headerBottom=header.getBoundingClientRect().bottom;
 return Math.min(Math.max(desired,headerBottom+24),Math.max(headerBottom+24,bottom-26));
}
let currentRead={n:1,k:0};
const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v};
function updateDistance(n,k,approx){
 const sd=sectionData(n);k=Math.max(0,Math.min(sd.lengthKm,k));currentRead={n,k};
 if(selector.value!==String(n))selector.value=String(n);
 setText($('distance-section'),n+'区');
 setText($('distance-approx'),approx?'約':'');
 setText($('distance-km'),fmt(k));
 setText($('distance-remain'),(approx?'約':'')+fmt(sd.lengthKm-k));
 setText($('distance-day'),(dir==='out'?'往路累計':'復路累計')+' '+(approx?'約':'')+fmt(sd.dayStartKm+k)+' km');
 $('distance-fill').style.width=(100*k/sd.lengthKm)+'%';
}
// The route includes normal gaps, relay headings and section introductions as well as distance slots.
// Hide the normal runner only before the route, at the finish, or where the special stage owns it.
function normalRunnerVisible(probe,routeTop,goalTop,inSpecial,atTop,staticMode){
 return !staticMode&&!atTop&&!inSpecial&&probe>=routeTop&&probe<goalTop;
}
function sync(){
 frame=0;if(Math.abs(scrollX)>1&&(!window.visualViewport||window.visualViewport.scale<=1.01))window.scrollTo(0,scrollY);syncHeader();measure();
 let h=header.offsetHeight;if(layoutKey!==distanceKey())layoutDistance();
 const probe=probeOffset();
 let current=activeSections[0];
 for(const sec of activeSections){if(sec.getBoundingClientRect().top<=probe)current=sec;else break;}
 let n=+current.dataset.num,sd=sectionData(n),k=0,approx=false,inSpecial=false;
 const stageProgress=new Map();
 for(const s of stages){
  let rect=s.zone.getBoundingClientRect(),ph=s.zone.querySelector('.stage-panel').offsetHeight,range=rect.height-ph;
  const p=reduced.matches||range<10?.38:Math.max(0,Math.min(1,(h+5-rect.top)/range));
  s.render(p);stageProgress.set(s.zone,p);
  if(probe>=rect.top&&probe<rect.bottom)inSpecial=true;
 }
 if(!reduced.matches){
  for(const el of current.querySelectorAll('.distance-slot,.stage-zone')){
   const rect=el.getBoundingClientRect();
   if(probe>=rect.bottom){k=+el.dataset.to;approx=k<sd.lengthKm;continue}
   if(probe>=rect.top){
    if(el.classList.contains('stage-zone'))k=+el.dataset.from+(+el.dataset.to- +el.dataset.from)*stageProgress.get(el);
    else {k=slotKm(el,Math.max(0,Math.min(1,(probe-rect.top)/rect.height)));}
    approx=true;
   }
   break;
  }
 }
 const endpoint=route.querySelector('.endpoint');
 const goalTop=endpoint.getBoundingClientRect().top;
 if(goalTop<=probe){n=dir==='out'?5:10;sd=sectionData(n);k=sd.lengthKm;approx=false}
 if(scrollY<64){n=dir==='out'?1:6;k=0;approx=false}
 const rr=route.getBoundingClientRect();
 normalRunner.style.left=(rr.left+rr.width/2)+'px';
 normalRunner.style.top=probe+'px';
 normalRunner.hidden=!normalRunnerVisible(probe,rr.top,goalTop,inSpecial,scrollY<64,reduced.matches);
 normalRunner.classList.toggle('running',autoRunning&&!normalRunner.hidden);
 if(reduced.matches){$('distance-progress').classList.add('static-distance');updateDistance(n,0,false);$('distance-km').textContent=fmt(sd.lengthKm);return;}
 $('distance-progress').classList.remove('static-distance');updateDistance(n,k,approx);
}
// Inverse of the normal piecewise distance scale, or the sticky horizontal stage.
function jumpPosition(el,k,h,probe,y){
 const a=+el.dataset.from,b=+el.dataset.anchor,c=+el.dataset.to,r=el.getBoundingClientRect();
 if(el.classList.contains('stage-zone')){
  if(reduced.matches)return y+r.top-h-5;
  const range=Math.max(0,r.height-el.querySelector('.stage-panel').offsetHeight);
  return y+r.top-h-5+range*Math.max(0,Math.min(1,(k-a)/(c-a||1)));
 }
 const p=k<=b?(b>a?.5*(k-a)/(b-a):0):.5+.5*(k-b)/(c-b||1);
 return y+r.top+Math.max(0,Math.min(1,p))*r.height-probe+(p>=1?-.3:.3);
}
function jumpKm(n,k){
 stopAuto();const sd=sectionData(n);if(!sd)return;
 k=Math.max(0,Math.min(sd.lengthKm,Number(k)||0));
 const nextDir=n<=5?'out':'in';if(dir!==nextDir)build(nextDir,false);
 header.classList.add('compact');measure();layoutDistance();
 // Layout first, then calculate the actual scroll destination even if orientation changed.
 requestAnimationFrame(()=>{
  const sec=$('section-'+n);if(!sec)return;
  const slots=[...sec.querySelectorAll('.distance-slot,.stage-zone')];
  const el=slots.find(e=>k<+e.dataset.to-1e-7)||slots.at(-1);if(!el)return;
  const h=header.offsetHeight,probe=probeOffset(),max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
  const y=jumpPosition(el,k,h,probe,scrollY);
  window.scrollTo({left:0,top:Math.max(0,Math.min(max,y)),behavior:'instant'});
  requestAnimationFrame(sync);
 });
}
// GPS projection does not change the simulated runner; only the viewing position.
const locate=$('locate'),gpsResult=$('gps-result'),gpsBack=$('gps-return'),gpsConsent=$('gps-consent');
// Keep the reading point through header reflow, without changing the runner's distance.
function captureReading(){
 if(reduced.matches||scrollY<64)return null;
 const h=header.offsetHeight,probe=probeOffset();
 for(const sec of activeSections){
  for(const el of sec.querySelectorAll('.distance-slot,.stage-zone')){
   const r=el.getBoundingClientRect();
   if(probe<r.top||probe>=r.bottom)continue;
   if(el.classList.contains('stage-zone')){
    const range=r.height-el.querySelector('.stage-panel').offsetHeight;
    return {el,k:+el.dataset.from+(+el.dataset.to- +el.dataset.from)*Math.max(0,Math.min(1,(h+5-r.top)/Math.max(1,range)))};
   }
   return {el,k:slotKm(el,Math.max(0,Math.min(1,(probe-r.top)/r.height)))};
  }
 }
 return null;
}
function restoreReading(a){
 if(!a||!a.el.isConnected)return;
 const y=jumpPosition(a.el,a.k,header.offsetHeight,probeOffset(),scrollY);
 window.scrollTo({left:0,top:Math.max(0,y),behavior:'instant'});
}
function mutateHeader(change){
 const a=captureReading(),old=header.offsetHeight;
 change();measure();
 if(header.offsetHeight!==old){
  layoutDistance();restoreReading(a);
 }
 schedule();
}
// Native dialog focus restoration may scroll the sticky header into view.
function closeGpsDialog(d){
 const a=captureReading(),y=window.scrollY;
 d.close();
 locate.focus({preventScroll:true});
 measure();
 if(layoutKey!==distanceKey())layoutDistance();
 if(Math.abs(window.scrollY-y)>1){
  if(a)restoreReading(a);else window.scrollTo({left:0,top:y,behavior:'instant'});
 }
 schedule();
}
gpsConsent.addEventListener('cancel',e=>{e.preventDefault();closeGpsDialog(gpsConsent)});
function gpsText(status,detail=''){
 mutateHeader(()=>{
 gpsResult.hidden=false;gpsResult.classList.toggle('gps-test-result',gpsTest);setText($('gps-status'),(gpsTest?'【テスト】':'')+status);setText($('gps-detail'),detail);setText($('gps-city-label'),gpsCity||'');
 gpsBack.disabled=!gpsMatch;
 gpsBack.setAttribute('aria-label',gpsMatch?'取得した現在地へ移動：'+status:status);
 });
}
function drawGps(){
 route.querySelectorAll('.course-gps-marker').forEach(e=>e.remove());
 for(const s of stages)s.setGpsKm(gpsMatch?.n===+s.zone.dataset.n&&gpsMatch.k>=+s.zone.dataset.from&&gpsMatch.k<+s.zone.dataset.to-1e-7?gpsMatch.k:null);
 if(!gpsMatch)return;
 const {n,k}=gpsMatch,sec=$('section-'+n);if(!sec)return;
 const slots=[...sec.querySelectorAll('.distance-slot,.stage-zone')],el=slots.find(e=>k<+e.dataset.to-1e-7)||slots.at(-1);if(!el||el.classList.contains('stage-zone'))return;
 const a=+el.dataset.from,b=+el.dataset.anchor,c=+el.dataset.to;
 const p=k<=b?(b>a?.5*(k-a)/(b-a):0):.5+.5*(k-b)/(c-b||1);
 const mark=document.createElement('span');mark.className='course-gps-marker';mark.style.top=(reduced.matches?50:Math.max(0,Math.min(100,p*100)))+'%';
 mark.innerHTML='<i aria-hidden="true"></i><b>'+(gpsTest?'テスト位置':'現在地')+'</b>';mark.setAttribute('aria-label',gpsTest?'テスト位置（推定）':'現在地（推定）');
 el.append(mark);
}
function fixInfo(){
 const {timestamp,coords}=gpsFix;if(gpsTest)return '疑似座標・精度20m（仮定）';return new Date(timestamp).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit',second:'2-digit'})+'測位・精度約'+Math.round(coords.accuracy)+'m';
}
function applyGps(go){
 if(!gpsFix||!gpsData)return;
 const m=HakoneGPS.nearest(gpsData,gpsFix.coords.latitude,gpsFix.coords.longitude,dir);
 gpsMatch=m&&m.distance<=HakoneGPS.limitKm?m:null;
 const day=dir==='out'?'往路':'復路';
 if(gpsMatch){
  const label=day+' '+m.n+'区 約'+fmt(m.k)+' km';
  gpsText((m.distance>=1?'コース上の最寄り位置（推定）：':'現在地（推定）：')+label,'コースから約'+fmt(m.distance)+'km ｜ '+fixInfo());
 }else gpsText('コースの対象範囲外',m?'コースから約'+fmt(m.distance)+'km ｜ '+fixInfo():fixInfo());
 drawGps();
 if(go&&gpsMatch)jumpKm(gpsMatch.n,gpsMatch.k);
}
async function loadGpsRoute(){
 if(gpsData)return gpsData;
 const embedded=$('embedded-gps-route');
 if(embedded)gpsData=JSON.parse(embedded.textContent);
 else {const r=await fetch('data/gps-route.json?v=1.1');if(!r.ok)throw Error('GPS route');gpsData=await r.json()}
 return gpsData;
}
function finishGps(message){locate.disabled=false;locate.removeAttribute('aria-busy');gpsText(message)}
async function acceptGps(pos,req,withCity=gpsCityAllowed){
 if(req!==gpsRequest)return;
 gpsFix=pos;if(!gpsTest)gpsLastTimestamp=pos.timestamp;gpsCity=null;
 try{await loadGpsRoute()}catch(e){if(req===gpsRequest){gpsFix=null;finishGps('コース座標データを読み込めませんでした。')}return}
 if(req!==gpsRequest)return;
 locate.disabled=false;locate.removeAttribute('aria-busy');
 applyGps(true);
 if(withCity){
  try{if(!window.VisualLabGPS)throw Error('city module');const index=await VisualLabGPS.load();if(req!==gpsRequest)return;const city=index.locate(pos.coords.latitude,pos.coords.longitude);gpsCity=city.kind==='match'?city.label:city.kind==='ambiguous'?'行政区域の境界付近':'市区町村の対象範囲外';}
  catch(e){if(req!==gpsRequest)return;gpsCity='市区町村を取得できませんでした'}
  if(req===gpsRequest)applyGps(false);
 }
}
function clearGps(){
 ++gpsRequest;gpsCancel?.();gpsCancel=null;gpsFix=null;gpsMatch=null;gpsCity=null;gpsTest=false;
 mutateHeader(()=>{locate.disabled=false;locate.removeAttribute('aria-busy');gpsResult.hidden=true;gpsBack.disabled=true;});drawGps();
}
function startGps(){
 clearGps();stopAuto();const req=gpsRequest;
 if(!window.isSecureContext||!navigator.geolocation){finishGps('HTTPSのブラウザで開いてください。');return}
 locate.disabled=true;locate.setAttribute('aria-busy','true');gpsText('新しい現在地を測位中…（最大20秒）');
 gpsCancel=HakoneGPS.freshFix(navigator.geolocation,gpsLastTimestamp,s=>{if(req===gpsRequest)gpsText(s)},p=>{if(req===gpsRequest){gpsText('コース上の位置を判定中…');acceptGps(p,req)}},s=>{if(req===gpsRequest)finishGps(s)});
}
function requestRealGps(){if(!window.isSecureContext||!navigator.geolocation){clearGps();finishGps('位置情報を利用できません。HTTPSのブラウザで開いてください。');return}if(gpsCityAllowed===null){stopAuto();gpsConsent.showModal()}else startGps()}
locate.onclick=requestRealGps;
if(gpsDebug){
 const template=$('gps-test-template');document.body.append(template.content.cloneNode(true));
 const testDialog=$('gps-test-dialog'),testSelect=$('gps-test-point');
 testDialog.addEventListener('cancel',e=>{e.preventDefault();closeGpsDialog(testDialog)});
 HakoneGPS.testPoints.forEach((point,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=point.label;testSelect.append(o)});
 setText(locate.querySelector('span'),'GPSテスト');locate.setAttribute('aria-label','GPSテスト地点を選択');
 locate.onclick=()=>{stopAuto();testDialog.showModal()};
 $('gps-test-close').onclick=()=>closeGpsDialog(testDialog);
 $('gps-test-real').onclick=()=>{closeGpsDialog(testDialog);requestRealGps()};
 $('gps-test-form').onsubmit=async e=>{
  e.preventDefault();const index=Number(testSelect.value),withCity=$('gps-test-city').checked;
  closeGpsDialog(testDialog);clearGps();stopAuto();gpsTest=true;const req=gpsRequest;
  locate.disabled=true;locate.setAttribute('aria-busy','true');gpsText('疑似座標を判定中…');
  try{
   const data=await loadGpsRoute();if(req!==gpsRequest)return;
   const {fix,direction}=HakoneGPS.makeTestFix(data,index);
   if(direction&&direction!==dir)build(direction,false);
   await acceptGps(fix,req,withCity);
  }catch(e){if(req===gpsRequest)finishGps('テスト地点の読み込みに失敗しました。')}
 };
}
$('gps-close').onclick=()=>closeGpsDialog(gpsConsent);
$('gps-city').onclick=()=>{gpsCityAllowed=true;closeGpsDialog(gpsConsent);startGps()};
$('gps-only').onclick=()=>{gpsCityAllowed=false;closeGpsDialog(gpsConsent);startGps()};
$('gps-clear').onclick=()=>{clearGps();locate.focus({preventScroll:true})};
gpsBack.onclick=()=>{if(gpsMatch)jumpKm(gpsMatch.n,gpsMatch.k)};
$('gps-reset').onclick=()=>{clearGps();gpsCityAllowed=null;$('gps-reset-note').textContent='次回は利用確認画面が表示されます。ブラウザの許可設定は変更していません。'};
window.addEventListener('pagehide',()=>{if(locate.disabled)clearGps()});
const dialog=$('distance-dialog'),jumpSection=$('jump-section'),jumpNumber=$('jump-number'),jumpRange=$('jump-range');
let jumpMode='from';
function jumpValue(){
 const max=sectionData(+jumpSection.value).lengthKm,v=jumpNumber.valueAsNumber;
 return Math.round(Math.max(0,Math.min(max,Number.isFinite(v)?v:0))*10)/10;
}
function updateJump(v){
 const max=sectionData(+jumpSection.value).lengthKm;
 v=Math.round(Math.max(0,Math.min(max,Number(v)||0))*10)/10;
 jumpNumber.max=jumpRange.max=String(max);jumpNumber.value=fmt(v);jumpRange.value=String(v);
 $('jump-max').textContent=fmt(max)+' km';
 const k=jumpMode==='from'?v:max-v;
 $('jump-summary').textContent=jumpSection.value+'区　約'+fmt(k)+' km ・ 残り約'+fmt(max-k)+' km';
}
function setJumpMode(mode){
 const max=sectionData(+jumpSection.value).lengthKm,v=jumpValue();
 if(mode!==jumpMode){jumpMode=mode;updateJump(max-v)}
 $('jump-from').setAttribute('aria-pressed',String(mode==='from'));$('jump-remain').setAttribute('aria-pressed',String(mode==='remain'));
}
function openJump(){
 stopAuto();if(reduced.matches)return;
 jumpSection.innerHTML=race.sections.map(s=>'<option value="'+s.n+'">'+s.n+'区　'+esc(s.from)+' → '+esc(s.to)+'</option>').join('');
 jumpSection.value=String(currentRead.n);jumpMode='from';setJumpMode('from');updateJump(currentRead.k);
 if(!dialog.open)dialog.showModal();
}
$('distance-progress').onclick=openJump;
$('jump-from').onclick=()=>setJumpMode('from');$('jump-remain').onclick=()=>setJumpMode('remain');
jumpSection.onchange=()=>updateJump(jumpMode==='from'?0:sectionData(+jumpSection.value).lengthKm);
jumpRange.oninput=()=>updateJump(jumpRange.value);
jumpNumber.oninput=()=>{const v=jumpNumber.valueAsNumber,max=sectionData(+jumpSection.value).lengthKm;if(Number.isFinite(v)&&v>=0&&v<=max){jumpRange.value=String(v);const k=jumpMode==='from'?v:max-v;$('jump-summary').textContent=jumpSection.value+'区　約'+fmt(k)+' km ・ 残り約'+fmt(max-k)+' km'}};
jumpNumber.onchange=()=>updateJump(jumpValue());
$('jump-close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
$('jump-form').onsubmit=e=>{e.preventDefault();const n=+jumpSection.value,max=sectionData(n).lengthKm,v=jumpValue();dialog.close();jumpKm(n,jumpMode==='from'?v:max-v)};
function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
let autoFrame=0,autoRunning=false,autoLast=0,autoY=0,autoRate=1,autoAnchor=null;
function stopAuto(){
 if(autoFrame)cancelAnimationFrame(autoFrame);
 autoFrame=0;autoRunning=false;autoLast=0;normalRunner.classList.remove('running');
 const b=$('auto-play');if(b){b.textContent='▶';b.setAttribute('aria-label','自動再生');b.setAttribute('aria-pressed','false');b.title='自動再生'}
}
function autoStep(now){
 if(!autoRunning)return;
 let endpoint=$('goal-end'),max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
 let end=Math.max(0,Math.min(max,scrollY+endpoint.getBoundingClientRect().top-header.offsetHeight-8));
 if(!autoLast){autoLast=now;autoY=scrollY}
 if(scrollY>=end-1){stopAuto();return}
 const dt=Math.min(.05,(now-autoLast)/1000);autoLast=now;
 if(scrollY>autoY+8)autoY=scrollY;
 autoY=Math.min(end,autoY+stableHeight()*.135*autoRate*dt);
 window.scrollTo({left:0,top:autoY,behavior:'instant'});
 if(autoY>=end-1){stopAuto();sync();return}
 // Keep the runner and HUD in sync even when scroll events are coalesced by the browser.
 schedule();
 autoFrame=requestAnimationFrame(autoStep);
}
function startAuto(){
 if(reduced.matches)return;
 stopAuto();if(autoAnchor){restoreReading(autoAnchor);autoAnchor=null;}autoRunning=true;autoLast=0;autoY=scrollY;
 let b=$('auto-play');b.textContent='Ⅱ';b.setAttribute('aria-label','自動再生を一時停止');b.setAttribute('aria-pressed','true');b.title='一時停止';
 autoFrame=requestAnimationFrame(autoStep);
}
// Avoid default mouse focus scrolling the sticky header into its original document position.
header.addEventListener('pointerdown',e=>{if(e.target.closest('#auto-play')&&!autoRunning)autoAnchor=captureReading();else autoAnchor=null;});
header.addEventListener('pointercancel',()=>{autoAnchor=null});
header.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});
$('auto-play').onclick=()=>{if(autoRunning){autoAnchor=null;stopAuto()}else startAuto()};

$('auto-speed').onclick=()=>{autoRate=autoRate===1?2:autoRate===2?4:1;$('auto-speed').textContent=autoRate+'×';$('auto-speed').setAttribute('aria-label','再生速度 '+autoRate+'倍（変更）')};
document.addEventListener('pointerdown',e=>{if(autoRunning&&!e.target.closest('#auto-play,#auto-speed'))stopAuto()},{passive:true});
window.addEventListener('wheel',stopAuto,{passive:true});
window.addEventListener('touchmove',stopAuto,{passive:true});
document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName))stopAuto()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()});
function autoAvailability(){$('distance-progress').disabled=reduced.matches;if(reduced.matches&&dialog.open)dialog.close();$('auto-play').disabled=reduced.matches;$('auto-speed').disabled=reduced.matches;if(reduced.matches)stopAuto()}
autoAvailability();
$('out').onclick=()=>{if(dir!=='out')build('out')};$('in').onclick=()=>{if(dir!=='in')build('in')};$('top').onclick=()=>{stopAuto();window.scrollTo({left:0,top:0,behavior:'auto'})};selector.onchange=()=>jump(selector.value==='finish'?'goal-end':'section-'+selector.value);
route.addEventListener('click',e=>{let b=e.target.closest('[data-skip]');if(b)jump('exit-'+b.dataset.skip);let j=e.target.closest('[data-jump]');if(j)jump(j.dataset.jump)});
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(schedule).observe(header)}
reduced.addEventListener?.('change',()=>{autoAvailability();route.classList.toggle('stage-static',reduced.matches);layoutDistance();schedule()});
build('out',false);
window.__hakone={get direction(){return dir},get stages(){return stages},get playing(){return autoRunning},sync,jump,jumpKm};
})();
