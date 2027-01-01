
// A single renderer also supports the standalone edition.
const entryRoute=window.ATLAS_ENTRY||'#/';
const directoryEdition=typeof window.ATLAS_ROOT==='string';
function routeDirectory(hash){
 const parts=hash.replace(/^#\/?/,'').split('/');
 if(parts[0]==='population')return parts[1]==='mergers'?'population/mergers/':parts[1]==='municipalities'?'population/municipalities/':parts[1]==='distribution'?'population/distribution/':'population/';
 if(parts[0]!=='climate')return '';
 if(parts[1]==='overview'||['compare','heat','quiz'].includes(parts[1]))return 'climate/rain_basic/';
 if(parts[1]==='appliedRain')return 'climate/rain_advanced/';
 return 'climate/';
}
function linkTo(hash){
 if(!directoryEdition||routeDirectory(hash)===routeDirectory(entryRoute))return hash;
 return window.ATLAS_ROOT+routeDirectory(hash)+'index.html'+hash;
}

let cities=baseCities,applied=false,regionFilter='all',cityQuery='';
const rainPath=()=>applied?'appliedRain':'overview',rainMax=()=>applied?800:350;
function scaleNote(){return '共通の目盛：気温 −10〜35℃ ｜ 月降水量 0〜'+rainMax()+'mm'+(applied?'（多雨地点の尾鷲なども含む）':'')}
function updateScaleNotes(){['listScale','quizScale'].forEach(id=>$(id).textContent=scaleNote());$('compareScale').textContent=compareModeScale()}
const groupName=c=>c.region.replace('の気候','');
function filteredCities(search=false){return cities.filter(c=>(!applied||regionFilter==='all'||c.group===+regionFilter)&&(!search||!applied||!cityQuery||[c.name,c.station,c.pref,c.region,c.hint].some(x=>x.toLowerCase().includes(cityQuery.toLowerCase())))).sort((a,b)=>a.group-b.group||b.lat-a.lat)}

const $=id=>document.getElementById(id),fmt=n=>n.toFixed(1),num=n=>n.toLocaleString('ja-JP',{minimumFractionDigits:1,maximumFractionDigits:1}),range=c=>Math.max(...c.t)-Math.min(...c.t);
let selected=0,month=0,heatMode='t',season='winter',paused=false;
const svgNS='http://www.w3.org/2000/svg';
const pinOffsets=[[18,-4],[-33,-15],[23,19],[-43,15],[-32,-15],[17,13]];
function appliedPins(){
 $('pins').innerHTML=cities.map((c,i)=>{let inset=c.group===5,x=inset?(c.lon-122)*10+21:(c.lon-128)*20.8+32,y=inset?(30.5-c.lat)*13+32:(46.2-c.lat)*23;let on=i===selected;return '<g class="pin extra-pin'+(on?' active':'')+'" data-city="'+i+'" role="button" tabindex="0" aria-label="'+c.name+'"><circle class="hit" cx="'+x+'" cy="'+y+'" r="10"/><circle cx="'+x+'" cy="'+y+'" r="'+(on?7:4.5)+'" fill="'+c.color+'"/>'+(on?'<text x="'+(x>340?x-9:x+9)+'" y="'+(y-9)+'" text-anchor="'+(x>340?'end':'start')+'">'+c.name+'</text>':'')+'</g>'}).join('');
 document.querySelectorAll('.extra-pin').forEach(el=>{el.onclick=()=>choose(+el.dataset.city);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(+el.dataset.city)}}});
}
function pins(){ if(applied){appliedPins();return} $('pins').innerHTML=cities.map((c,i)=>{let x=i===5?(c.lon-122)*10+21:(c.lon-128)*20.8+32,y=i===5?(30.5-c.lat)*13+32:(46.2-c.lat)*23;let [dx,dy]=pinOffsets[i];return '<g class="pin" data-city="'+i+'" role="button" tabindex="0" aria-label="'+c.name+' '+c.region+'"><line x1="'+x+'" y1="'+y+'" x2="'+(x+dx*.7)+'" y2="'+(y+dy*.7)+'"/><circle class="hit" cx="'+x+'" cy="'+y+'" r="15"/><circle class="outer" cx="'+x+'" cy="'+y+'" r="10"/><circle cx="'+x+'" cy="'+y+'" r="6.6" fill="'+c.color+'" stroke="#fff" stroke-width="1.4"/><text text-anchor="'+(dx<0?'end':'start')+'" x="'+(x+dx)+'" y="'+(y+dy+4)+'">'+c.name+'</text></g>'}).join('');document.querySelectorAll('.pin').forEach(el=>{el.addEventListener('click',()=>choose(+el.dataset.city));el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(+el.dataset.city)}})})}
let listEvidence=false,mapEvidence=true,mapSeason=false,compareMonth=-1,compareExtremes=true,compareSeason=false,compareMode='rain';
const extremes=c=>({cold:c.t.indexOf(Math.min(...c.t)),hot:c.t.indexOf(Math.max(...c.t))});
const winter=[11,0,1],summer=[5,6,7],autumn=[8,9],avg=(values,months)=>months.reduce((sum,m)=>sum+values[m],0)/months.length;
const seasonColors={win:'#b9d2e1',rain:'#a9d6c5',storm:'#e7c9a2'};
function seasonBands(c){
 const bands=[{months:winter,color:seasonColors.win,label:c.group===5?'冬（温暖）':'冬'}];
 if(c.group===5)bands.push({months:[4,5],color:seasonColors.rain,label:'梅雨の頃（5〜6月）'});
 else if(c.group!==0)bands.push({months:[5,6],color:seasonColors.rain,label:'梅雨の頃（6〜7月）'});
 bands.push({months:[6,7,8,9],color:seasonColors.storm,label:'台風が多い時期（7〜10月・全国の傾向）'});
 return bands;
}
function seasonLegend(c){return '<div class="season-key">'+seasonBands(c).map(b=>'<span class="season-chip"><i style="background:'+b.color+'"></i>'+b.label+'</span>').join('')+'</div><p class="layer-note">'+(c.group===0?'北海道は気象庁の梅雨発表の対象外。':c.group===5?'南西諸島では本州より梅雨が早い。':'梅雨の時期は地域や年により異なる。')+'秋雨・台風の影響は地域や年で異なり、色帯は観測された雨の内訳を表しません。</p>'}
function pointEvidence(c){
 const {cold,hot}=extremes(c);
 if(c.feature){
 const wet=c.p.indexOf(Math.max(...c.p)), dry=c.p.indexOf(Math.min(...c.p)), t=(m)=>fmt(c.t[m])+'℃', p=(m)=>fmt(c.p[m])+' mm';
 if(c.feature==='cold'||c.feature==='inland'||c.feature==='warm')return {t:[cold,hot],p:[],text:'最寒月 '+(cold+1)+'月 '+t(cold)+'、最暖月 '+(hot+1)+'月 '+t(hot)+'。年較差 '+fmt(range(c))+'℃。'};
 if(c.feature==='cool')return {t:[6,7],p:[],text:'7月 '+t(6)+'、8月 '+t(7)+'。夏の気温を他の都市と比べよう。'};
 if(c.feature==='winter')return {t:[],p:winter,text:'12月 '+p(11)+'、1月 '+p(0)+'、2月 '+p(1)+'。年間降水量 '+num(c.annualP)+' mm。'};
 if(c.feature==='pacific')return {t:[hot],p:[0,1,wet],text:'1月 '+p(0)+'、最多月 '+(wet+1)+'月 '+p(wet)+'。季節差に注目。'};
 if(c.feature==='wet')return {t:[],p:[wet],text:'年間降水量 '+num(c.annualP)+' mm。最多月は '+(wet+1)+'月 '+p(wet)+'。'};
 return {t:[],p:[dry,wet],text:'年間降水量 '+num(c.annualP)+' mm。最少月 '+(dry+1)+'月 '+p(dry)+'、最多月 '+(wet+1)+'月 '+p(wet)+'。'};
 }
 switch(c.name){
 case '札幌':return {t:c.t.map((v,m)=>v<0?m:-1).filter(m=>m>=0),p:[],text:'月平均気温が氷点下：'+c.t.map((v,m)=>v<0?(m+1)+'月 '+fmt(v)+'℃':null).filter(Boolean).join('、')+'。'};
 case '新潟':return {t:[],p:winter,text:'冬の降水量：12月 '+fmt(c.p[11])+'、1月 '+fmt(c.p[0])+'、2月 '+fmt(c.p[1])+' mm。冬にも降水が多い。'};
 case '東京':return {t:[],p:[0,1,8,9,11],text:'1月 '+fmt(c.p[0])+' mm に対し、10月 '+fmt(c.p[9])+' mm。冬と秋の降水量の違いに注目。'};
 case '松本':return {t:[cold,hot],p:[0,1,11],text:'年間降水量 '+num(c.annualP)+' mm、年較差 '+fmt(range(c))+'℃。最寒月と最暖月の差に注目。'};
 case '高松':return {t:[],p:[0,1,11],text:'年間降水量 '+num(c.annualP)+' mm。冬の少雨に加え、年間の合計を新潟などと比較しよう。'};
 default:return {t:[cold,hot],p:[],text:'最寒月（'+(cold+1)+'月）'+fmt(c.t[cold])+'℃、最暖月（'+(hot+1)+'月）'+fmt(c.t[hot])+'℃。年較差は '+fmt(range(c))+'℃。'};
 }
}
function evidenceNote(c){return '<div class="evidence-note"><strong>雨温図の見どころ</strong>'+pointEvidence(c).text+'</div>'}
function marks(c,e,xx,yt,yp,dx,B){if(!e)return '';return (e.p||[]).map(m=>'<rect class="reason-mark" x="'+(xx(m)-dx*.37)+'" y="'+(yp(c.p[m])-2)+'" width="'+(dx*.74)+'" height="'+(B-yp(c.p[m])+2)+'" rx="2"/>').join('')+(e.t||[]).map(m=>'<circle class="reason-mark" cx="'+xx(m)+'" cy="'+yt(c.t[m])+'" r="6"/>').join('')}
function chart(c,highlight=-1,opts={}){
 const W=400,H=228,L=40,R=356,T=21,B=194,dx=(R-L)/12,yyT=v=>B-(v+10)/45*(B-T),yyP=v=>B-v/rainMax()*(B-T),xx=i=>L+dx*(i+.5);
 let s='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="月別平均気温と降水量の雨温図">';
 s+='<text x="9" y="13">℃</text><text x="390" y="13" text-anchor="end">mm</text>';
 for(let k=0;k<=(applied?8:7);k++){let y=B-k*(B-T)/(applied?8:7);s+='<path class="grid" d="M'+L+' '+y+'H'+R+'"/><text x="'+(R+5)+'" y="'+(y+4)+'">'+k*(applied?100:50)+'</text>'}
 for(let k=-10;k<=35;k+=5){let y=yyT(k);s+='<text x="'+(L-5)+'" text-anchor="end" y="'+(y+4)+'">'+k+'</text>'}
 s+='<path class="axis" fill="none" d="M'+L+' '+T+'V'+B+'H'+R+'V'+T+'"/><path d="M'+L+' '+yyT(0)+'H'+R+'" stroke="#b4c4bd" stroke-dasharray="3 3"/>';
 if(opts.season)seasonBands(c).forEach((b,i)=>b.months.forEach(m=>s+='<rect x="'+(L+dx*m)+'" y="'+(T+i*5)+'" width="'+dx+'" height="5" fill="'+b.color+'"/>'));
 if(highlight>=0)s+='<rect x="'+(L+dx*highlight)+'" y="'+T+'" width="'+dx+'" height="'+(B-T)+'" fill="#e6eddf" opacity=".62"/>';
 for(let i=0;i<12;i++){let y=yyP(c.p[i]);s+='<rect x="'+(xx(i)-dx*.32)+'" y="'+y+'" width="'+(dx*.64)+'" height="'+(B-y)+'" rx="1.7" fill="#3d91af" opacity="'+(highlight<0||highlight===i?'.94':'.73')+'"/><text x="'+xx(i)+'" y="210" text-anchor="middle">'+(i+1)+'</text>'}
 s+='<path d="M'+c.t.map((v,i)=>xx(i)+','+yyT(v)).join(' L')+'" fill="none" stroke="#c3673b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
 c.t.forEach((v,i)=>s+='<circle cx="'+xx(i)+'" cy="'+yyT(v)+'" r="'+(highlight===i?4.5:3)+'" fill="#c3673b" stroke="#fffefa" stroke-width="1"/>');
 s+=marks(c,opts.evidence,xx,yyT,yyP,dx,B);
 if(opts.extremes){const {cold,hot}=extremes(c);[cold,hot].forEach(m=>s+='<circle class="extreme-mark" cx="'+xx(m)+'" cy="'+yyT(c.t[m])+'" r="4.8"/>')}
 s+='<text x="199" y="225" text-anchor="middle">月</text></svg>';return s
}
function miniChart(c){
 const W=220,H=156,L=28,R=189,T=19,B=128,dx=(R-L)/12,x=i=>L+dx*(i+.5),yt=v=>B-(v+10)/45*(B-T),yp=v=>B-v/rainMax()*(B-T);
 let o='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+c.name+'の雨温図"><g font-size="10"><text x="7" y="12">℃</text><text x="214" y="12" text-anchor="end">mm</text>';
 (applied?[0,200,400,600,800]:[0,100,200,300,350]).forEach(v=>{let y=yp(v);o+='<path class="grid" d="M'+L+' '+y+'H'+R+'"/><text x="'+(R+3)+'" y="'+(y+3)+'">'+v+'</text>'});
 [-10,0,10,20,30].forEach(v=>{o+='<text x="'+(L-3)+'" y="'+(yt(v)+3)+'" text-anchor="end">'+v+'</text>'});
 o+='<path class="axis" d="M'+L+' '+T+'V'+B+'H'+R+'V'+T+'" fill="none"/><path d="M'+L+' '+yt(0)+'H'+R+'" stroke="#b4c4bd" stroke-dasharray="2 2"/>';
 c.p.forEach((v,i)=>{o+='<rect x="'+(x(i)-dx*.34)+'" y="'+yp(v)+'" width="'+(dx*.68)+'" height="'+(B-yp(v))+'" rx="1" fill="#3d91af"/>';if(i%2===0||i===11)o+='<text x="'+x(i)+'" y="144" text-anchor="middle">'+(i+1)+'</text>'});
 o+='<path d="M'+c.t.map((v,i)=>x(i)+','+yt(v)).join(' L')+'" fill="none" stroke="#c3673b" stroke-width="2.3" stroke-linejoin="round"/>';c.t.forEach((v,i)=>o+='<circle cx="'+x(i)+'" cy="'+yt(v)+'" r="2.2" fill="#c3673b"/>');return o+(listEvidence?marks(c,pointEvidence(c),x,yt,yp,dx,B):'')+'</g></svg>'
}
function rainList(){
 const shown=applied?filteredCities(true):cities;let last=-1;
 $('rainGrid').innerHTML=shown.map(c=>{let i=cities.indexOf(c),head=applied&&last!==c.group?'<h3 class="group-title">'+c.region+'<span class="regional-count">'+shown.filter(x=>x.group===c.group).length+'地点</span></h3>':'';last=c.group;
 return head+'<a class="rain-mini" href="'+linkTo('#/climate/'+rainPath()+'/map/'+i)+'"><h3><i class="sw" style="background:'+c.color+'"></i>'+c.name+(applied&&i<6?'<span class="base-tag">基礎</span>':'')+'</h3><div class="mini-region">'+(applied?c.pref+' ｜ ':'')+c.region+'</div>'+miniChart(c)+'<div class="mini-annual"><span>年平均 <b>'+fmt(c.annualT)+'</b>℃</span><span>年降水 <b>'+num(c.annualP)+'</b>mm</span></div><p class="mini-hint">'+(listEvidence?pointEvidence(c).text:c.hint)+'</p></a>'}).join('')||'<p class="empty-list">該当する地点はありません。</p>';
 $('listCount').textContent=shown.length+' / '+cities.length+'地点';
}
function metrics(c){return '<div><label>年平均気温</label><div class="number">'+fmt(c.annualT)+'<small> ℃</small></div></div><div><label>年間降水量</label><div class="number">'+num(c.annualP)+'<small> mm</small></div></div><div><label>年較差</label><div class="number">'+fmt(range(c))+'<small> ℃</small></div></div>'}
function choose(i){if(!cities[i])i=0;selected=i;if(applied){$('mapCity').value=String(i);appliedPins()}const c=cities[i];$('cityName').textContent=c.name;$('stationName').textContent='気象観測地点：'+c.station+'（'+c.pref+'）';$('cityRegion').textContent=c.region;$('metrics').innerHTML=metrics(c);$('insight').innerHTML='<strong>気候の特徴</strong>'+c.desc;document.querySelectorAll('[data-city]').forEach(el=>{let on=+el.dataset.city===i;el.classList.toggle('active',on);el.setAttribute('aria-pressed',on)});$('monthlyTable').innerHTML='<table class="data-table"><thead><tr><th scope="col">月</th><th scope="col">平均気温（℃）</th><th scope="col">降水量（mm）</th></tr></thead><tbody>'+c.t.map((t,m)=>'<tr><th scope="row">'+(m+1)+'月</th><td>'+fmt(t)+'</td><td>'+fmt(c.p[m])+'</td></tr>').join('')+'</tbody></table>';drawMonth()}
function drawMonth(){const c=cities[selected];$('mainChart').innerHTML=chart(c,month,{evidence:mapEvidence?pointEvidence(c):null,season:mapSeason});$('mapLayers').innerHTML=(mapEvidence?evidenceNote(c):'')+(mapSeason?seasonLegend(c):'');$('monthLabel').textContent=(month+1)+'月';$('monthRead').textContent=(month+1)+'月　平均気温 '+fmt(c.t[month])+' ℃ ｜ 降水量 '+fmt(c.p[month])+' mm'}
function validCity(v){return /^\d+$/.test(v)&&+v<cities.length}

const comparePalette=['#286f9a','#bd633b','#477e61'];
const compareDashes=['','8 4','2 4'];
function compareModeScale(){return compareMode==='temp'?'共通の目盛：月平均気温 −10〜35℃':compareMode==='precip'?'共通の目盛：月降水量 0〜'+rainMax()+'mm'+(applied?'（尾鷲なども同じ目盛）':''):scaleNote()}
function comparisonOverlay(group,mode){
 const temp=mode==='temp',W=440,H=254,L=40,R=424,T=18,B=218,dx=(R-L)/12,xx=m=>L+dx*(m+.5),min=temp?-10:0,max=temp?35:rainMax(),y=v=>B-(v-min)/(max-min)*(B-T),key=temp?'t':'p',unit=temp?'℃':'mm';
 let o='<svg class="chart overlay-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+group.map(c=>c.name).join('、')+'の月別'+(temp?'平均気温比較':'降水量比較')+'">';
 if(compareMonth>=0)o+='<rect class="compare-overlay-highlight" x="'+(L+dx*compareMonth)+'" y="'+T+'" width="'+dx+'" height="'+(B-T)+'" rx="2" fill="#e6eddf"/>';
 const step=temp?5:applied?100:50;
 for(let v=min;v<=max;v+=step){o+='<path d="M'+L+' '+y(v)+'H'+R+'" stroke="'+(temp&&v===0?'#799497':'#dce4df')+'" stroke-width="'+(temp&&v===0?1.4:1)+'" '+(temp&&v===0?'stroke-dasharray="4 3"':'')+'/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>'}
 o+='<text x="4" y="11">'+unit+'</text><path d="M'+L+' '+T+'V'+B+'H'+R+'" fill="none" stroke="#819591"/>';
 group.forEach((c,i)=>{
  const color=comparePalette[i],dash=compareDashes[i];
  if(temp){
   o+='<path class="compare-series-line" data-series="'+i+'" d="M'+c.t.map((v,m)=>xx(m)+','+y(v)).join(' L')+'" fill="none" stroke="'+color+'" stroke-width="2.8" '+(dash?'stroke-dasharray="'+dash+'"':'')+' stroke-linecap="round" stroke-linejoin="round"/>';
   c.t.forEach((v,m)=>{let r=compareMonth===m?4.3:2.5;o+='<circle class="compare-series-point" cx="'+xx(m)+'" cy="'+y(v)+'" r="'+r+'" fill="'+color+'" stroke="#fffefa" stroke-width="0.8"><title>'+c.name+' '+(m+1)+'月 '+fmt(v)+'℃</title></circle>'});
   if(compareExtremes){const e=extremes(c);[e.cold,e.hot].forEach(m=>o+='<circle class="extreme-mark overlay-extreme" cx="'+xx(m)+'" cy="'+y(c.t[m])+'" r="6" style="stroke:'+color+';fill:none"><title>'+c.name+' '+(m===e.cold?'最寒月':'最暖月')+'</title></circle>')}
  }else{
   const bw=(dx*.84)/group.length;
   c.p.forEach((v,m)=>{const x=xx(m)-dx*.42+i*bw+.6,yp=y(v);o+='<rect class="compare-series-bar" data-series="'+i+'" x="'+x+'" y="'+yp+'" width="'+Math.max(1,bw-1.2)+'" height="'+(B-yp)+'" fill="'+color+'" rx="1"><title>'+c.name+' '+(m+1)+'月 '+fmt(v)+'mm</title></rect>'})
  }
 });
 for(let m=0;m<12;m++)o+='<text x="'+xx(m)+'" y="'+(B+17)+'" text-anchor="middle" '+(compareMonth===m?'style="fill:#1b514d;font-weight:800"':'')+'>'+(m+1)+'</text>';
 o+='<text x="'+((L+R)/2)+'" y="'+(H-3)+'" text-anchor="middle">月</text></svg>';
 return o;
}
function renderComparisonOverlay(group){
 const temp=compareMode==='temp',unit=temp?'℃':'mm',selectedMonth=compareMonth>=0;
 const summary=selectedMonth?(compareMonth+1)+'月の'+(temp?'平均気温':'降水量'):(temp?'年平均気温':'年間降水量');
 const cards=group.map((c,i)=>{
  const value=selectedMonth?(temp?c.t[compareMonth]:c.p[compareMonth]):temp?c.annualT:c.annualP;
  const swatch=temp?'<svg viewBox="0 0 32 12" aria-hidden="true"><path d="M2 6H30" fill="none" stroke="'+comparePalette[i]+'" stroke-width="3" '+(compareDashes[i]?'stroke-dasharray="'+compareDashes[i]+'"':'')+'/><circle cx="16" cy="6" r="3" fill="'+comparePalette[i]+'" stroke="white"/></svg>':'<svg viewBox="0 0 32 12" aria-hidden="true"><rect x="8" y="1" width="16" height="10" rx="1.5" fill="'+comparePalette[i]+'"/></svg>';
  const detail=temp&&compareExtremes?'<small>最寒月 '+(extremes(c).cold+1)+'月 '+fmt(c.t[extremes(c).cold])+'℃<br>最暖月 '+(extremes(c).hot+1)+'月 '+fmt(c.t[extremes(c).hot])+'℃</small>':'';
  return '<div class="overlay-value"><div class="overlay-key">'+swatch+'<b>'+('ABC'[i])+' '+c.name+'</b></div><strong>'+num(value)+' <small>'+unit+'</small></strong>'+detail+'</div>'
 }).join('');
 const season=compareSeason?'<div class="overlay-season"><h4>都市別の季節の注釈</h4>'+group.map(c=>'<div><b>'+c.name+'</b>'+seasonLegend(c)+'</div>').join('')+'</div>':'';
 return '<div class="card overlay-panel"><h3>'+(temp?'月平均気温を重ねて比較':'月降水量を並べて比較')+'</h3><div class="overlay-values '+(group.length===2?'two':'')+'"><p>'+summary+'</p>'+cards+'</div>'+comparisonOverlay(group,compareMode)+(temp&&compareExtremes?'<p class="caption overlay-footnote">大きな輪は各都市の最暖月・最寒月です。</p>':!temp?'<p class="caption overlay-footnote">各月の棒は左から都市'+(group.length===2?' A・B':' A・B・C')+' の順です。</p>':'')+season+'</div>';
}

function compare(){
 const ids=['a','b','c'], picked=ids.map(id=>$(id).value),used=new Set();
 for(let i=0;i<3;i++){let v=picked[i];if(i===2&&(!validCity(v)||used.has(v)))v='';else if(i<2&&(!validCity(v)||used.has(v)))v=cities.map((_,j)=>String(j)).find(x=>!used.has(x));picked[i]=v;$(ids[i]).value=v;if(v!=='')used.add(v)}
 ids.forEach((id,i)=>Array.from($(id).options).forEach(o=>o.disabled=o.value!==''&&picked.some((v,j)=>j!==i&&v===o.value)));
 const group=picked.filter(v=>v!=='').map(v=>cities[+v]);
 $('compareGrid').classList.toggle('three',group.length===3&&compareMode==='rain');$('compareGrid').classList.toggle('overlay-mode',compareMode!=='rain');
 $('compareModeRain').setAttribute('aria-pressed',compareMode==='rain');$('compareModeTemp').setAttribute('aria-pressed',compareMode==='temp');$('compareModePrecip').setAttribute('aria-pressed',compareMode==='precip');$('compareExtremes').hidden=compareMode==='precip';$('compareScale').textContent=compareModeScale();
 $('compareGrid').innerHTML=compareMode!=='rain'?renderComparisonOverlay(group):group.map(c=>'<div class="card"><div class="tag">'+c.region+'</div><h3>'+c.name+'</h3><div class="legend"><span><i></i>降水量</span><span><i class="linekey"></i>気温</span></div>'+chart(c,compareMonth,{extremes:compareExtremes,season:compareSeason})+(compareMonth>=0?'<div class="compare-month-value">'+(compareMonth+1)+'月 ｜ '+fmt(c.t[compareMonth])+'℃・'+fmt(c.p[compareMonth])+' mm</div>':'')+(compareExtremes?'<p class="caption">最寒月 '+(extremes(c).cold+1)+'月 '+fmt(c.t[extremes(c).cold])+'℃ ／ 最暖月 '+(extremes(c).hot+1)+'月 '+fmt(c.t[extremes(c).hot])+'℃</p>':'')+(compareSeason?seasonLegend(c):'')+'<div class="metrics">'+metrics(c)+'</div><p class="small">'+c.hint+'</p></div>').join('');
 $('compareStudy').textContent=compareMonth<0?'月を選ぶと全都市の同じ月が強調されます。':(compareMonth+1)+'月を同時に比較：最大と最小の'+(compareMode==='precip'?'降水量の差 '+fmt(Math.max(...group.map(c=>c.p[compareMonth]))-Math.min(...group.map(c=>c.p[compareMonth])))+'mm。':'気温差 '+fmt(Math.max(...group.map(c=>c.t[compareMonth]))-Math.min(...group.map(c=>c.t[compareMonth])))+'℃。');
 const rows=[['年平均気温（℃）',c=>c.annualT,fmt],['年間降水量（mm）',c=>c.annualP,num],['年較差（℃）',range,fmt]];
 $('compareFacts').innerHTML='<table><thead><tr><th scope="col">指標</th>'+group.map(c=>'<th scope="col">'+c.name+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([label,fn,f])=>'<tr><th scope="row">'+label+'</th>'+group.map(c=>'<td>'+f(fn(c))+'</td>').join('')+'</tr>').join('')+'</tbody></table><div class="insight"><strong>選択都市間の差</strong>年平均気温：'+fmt(Math.max(...group.map(c=>c.annualT))-Math.min(...group.map(c=>c.annualT)))+' ℃<br>年間降水量：'+num(Math.max(...group.map(c=>c.annualP))-Math.min(...group.map(c=>c.annualP)))+' mm</div>';
}
let rankMode='annualP';
function ranking(){
 const metric={annualP:[c=>c.annualP,'mm',applied?4000:2500,num,'年間降水量'],annualT:[c=>c.annualT,'℃',applied?30:25,fmt,'年平均気温'],range:[range,'℃',applied?35:30,fmt,'年較差']}[rankMode], [fn,unit,max,format,label]=metric;
 const sorted=filteredCities().sort((a,b)=>fn(b)-fn(a));
 $('ranking').innerHTML=sorted.map((c,i)=>'<div class="rank"><span class="rank-name"><small>'+ (i+1)+'</small>'+c.name+'</span><div class="barbg"><span style="width:'+fn(c)/max*100+'%;background:'+c.color+'"></span></div><strong>'+format(fn(c))+' '+unit+'</strong></div>').join('');
 $('rankAxis').innerHTML='<span>0</span><span>'+max+' '+unit+'</span>';
 $('rankHint').textContent=label+'が最も大きいのは'+sorted[0].name+'、小さいのは'+sorted[sorted.length-1].name+'。雨温図でその違いを確認しよう。';
 document.querySelectorAll('[data-rank]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rank===rankMode));
}
const colorsT=['#567dba','#a8c9dc','#f2ecd4','#e9ad70','#bc573b'],colorsP=['#eef3eb','#c0dcd4','#7db7c3','#438aa7','#205a78'];
function shade(v,type){let s=type==='t'?(v+(applied?10:5))/(applied?40:35):v/(applied?800:300);let colors=type==='t'?colorsT:colorsP;return [colors[Math.max(0,Math.min(4,Math.floor(s*5)))],s]}
function heat(){let out='<div></div>'+Array.from({length:12},(_,i)=>'<div class="htitle">'+(i+1)+'</div>').join('');let last=-1;filteredCities().forEach(c=>{let i=cities.indexOf(c);if(applied&&last!==c.group){out+='<div class="heat-group">'+c.region+'</div>';last=c.group}out+='<div class="htitle">'+c.name+'</div>';c[heatMode].forEach((v,m)=>{let [color,s]=shade(v,heatMode);let fg=(heatMode==='t'?(s<.2||s>=.8):s>=.6)?'#fff':'#183e41';out+='<button data-cell="'+i+','+m+'" style="background:'+color+';color:'+fg+'" aria-label="'+c.name+' '+(m+1)+'月 '+fmt(v)+(heatMode==='t'?'度':'ミリ')+'">'+(heatMode==='t'?v.toFixed(0):Math.round(v))+'</button>'})});$('heatGrid').innerHTML=out;$('heatGrid').classList.toggle('applied-heat',applied);$('scale').style.background='linear-gradient(to right,'+(heatMode==='t'?colorsT:colorsP).join(',')+')';$('scaleLabels').innerHTML=heatMode==='t'?'<span>'+(applied?'−10':'−5')+'℃</span><span>30℃</span>':'<span>0 mm</span><span>'+ (applied?800:300)+' mm</span>';$('heatHint').textContent=heatMode==='t'?'札幌の冬と那覇の冬を比べてみよう。夏より冬の気温差が大きいことが分かる。':'新潟の冬と東京の冬を比べよう。季節によって降水量の多い地域が変わる。';$('heatRead').textContent='マスを押すと小数第1位まで確認できます。';document.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-cell]').forEach(e=>e.classList.remove('selected'));b.classList.add('selected');let [i,m]=b.dataset.cell.split(',').map(Number);$('heatRead').textContent=cities[i].name+' '+(m+1)+'月：'+fmt(cities[i][heatMode][m])+(heatMode==='t'?' ℃':' mm')})}
let quizMode='city',order=[],qi=0,score=0,answered=false;
const cityQs=cities.map((c,i)=>({kind:'都市判別',prompt:'この雨温図はどの都市？',graphs:[i],anonymous:true,options:cities.map(c=>c.name+'｜'+c.region),correct:i,explain:c.desc+' '+pointEvidence(c).text, evidence:[pointEvidence(c)]}));
const readQs=[
 {kind:'資料読解',prompt:'1月の降水量が多いのはどちら？',graphs:[1,2],options:['新潟','東京'],correct:0,explain:'新潟は '+fmt(cities[1].p[0])+' mm、東京は '+fmt(cities[2].p[0])+' mm。冬の降水量に大きな差がある。',evidence:[{p:[0]},{p:[0]}]},
 {kind:'資料読解',prompt:'年較差（最暖月と最寒月の気温差）が小さいのは？',graphs:[0,5],options:['札幌','那覇'],correct:1,explain:'札幌の年較差は '+fmt(range(cities[0]))+'℃、那覇は '+fmt(range(cities[5]))+'℃。',evidence:[{t:[extremes(cities[0]).cold,extremes(cities[0]).hot]},{t:[extremes(cities[5]).cold,extremes(cities[5]).hot]}]},
 {kind:'資料読解',prompt:'松本で月降水量が最も多いのは何月？',graphs:[3],options:['1月','6月','9月','12月'],correct:2,explain:'9月が '+fmt(Math.max(...cities[3].p))+' mm で、12か月の中で最も多い。',evidence:[{p:[8]}]},
 {kind:'資料読解',prompt:'8月の平均気温が高いのはどちら？',graphs:[3,4],options:['松本','高松'],correct:1,explain:'松本 '+fmt(cities[3].t[7])+'℃、高松 '+fmt(cities[4].t[7])+'℃。同じ月の折れ線の高さを比べよう。',evidence:[{t:[7]},{t:[7]}]},
 {kind:'資料読解',prompt:'東京で月降水量が最も多いのは？',graphs:[2],options:['2月','6月','8月','10月'],correct:3,explain:'10月は '+fmt(cities[2].p[9])+' mm で最も多い。',evidence:[{p:[9]}]}
];
const whyQs=[
 {kind:'理由理解',prompt:'新潟で冬にも降水量が多い主な理由は？',graphs:[1],options:['北西の季節風が日本海から水蒸気を運ぶため','南東の季節風が太平洋から水蒸気を運ぶため','梅雨前線が冬に日本海側に停滞するため'],correct:0,explain:'大陸からの季節風が日本海を渡り、水蒸気を含む。山地で上昇し、雪や雨になる。',evidence:[{p:winter}]},
 {kind:'理由理解',prompt:'那覇の冬が比較的温暖なのはなぜ？',graphs:[5,0],options:['高い標高の場所にあるため','低緯度で暖かい海に囲まれているため','内陸にあり海からの風を受けにくいため'],correct:1,explain:'那覇は札幌より低緯度にあり、温暖な海の影響も受ける。冬の気温差や年較差に注目。',evidence:[{t:winter},{t:winter}]},
 {kind:'理由理解',prompt:'高松で年間降水量が比較的少ない理由の一つは？',graphs:[4,1],options:['南からの湿った風が高松で山地にぶつかるため','北西の季節風が日本海から水蒸気を直接運ぶため','中国山地と四国山地が湿った風の影響を弱めるため'],correct:2,explain:'周囲の山地が湿った風の影響を弱める。高松の年間降水量は '+num(cities[4].annualP)+' mm、新潟は '+num(cities[1].annualP)+' mm。',evidence:[{p:winter},{p:winter}]},
 {kind:'理由理解',prompt:'松本と東京の気温の違いにはどんな条件が関係している？',graphs:[3,2],options:['松本の標高の高さと、海から離れた内陸の位置','東京の標高の高さと、海から離れた内陸の位置','松本が東京より低緯度で、海に近いこと'],correct:0,explain:'松本は内陸にあり標高が高い。東京との気温差には地形や海からの距離など複数の条件が関わる。',evidence:[{t:[0,7]},{t:[0,7]}]}
];
function appliedCityQuestions(){return allCities.slice(6).map((c,j)=>{let i=j+6,other=[...baseCities.filter(x=>x.group!==c.group),baseCities[c.group]];let options=[c,other[(j+1)%5],other[(j+3)%5],baseCities[c.group]];let shift=j%4;options=options.slice(shift).concat(options.slice(0,shift));return {kind:'都市判別',prompt:'この雨温図はどの都市？',graphs:[i],anonymous:true,options:options.map(x=>x.name+'｜'+x.region),correct:options.indexOf(c),explain:c.desc+' '+pointEvidence(c).text,evidence:[pointEvidence(c)]}})}
function appliedReadQuestions(){
 const pairs=[[18,4,'annualP'],[6,8,'summer'],[24,23,'summer'],[10,1,'winter'],[25,27,'annualP'],[28,5,'annualT'],[7,0,'annualP'],[20,19,'annualP']];
 return pairs.map(([a,b,key])=>{const x=allCities[a],y=allCities[b],fn=key==='annualP'?c=>c.annualP:key==='annualT'?c=>c.annualT:key==='summer'?c=>c.t[7]:c=>c.p[0],label={annualP:'年間降水量',annualT:'年平均気温',summer:'8月の平均気温',winter:'1月の降水量'}[key],u=key==='annualP'||key==='winter'?' mm':'℃',mark=c=>key==='summer'?{t:[7]}:key==='winter'?{p:[0]}:key==='annualP'?{p:[c.p.indexOf(Math.max(...c.p))]}:{t:[extremes(c).cold,extremes(c).hot]};
 return {kind:'資料読解',prompt:label+'が大きいのはどちら？',graphs:[a,b],options:[x.name,y.name],correct:fn(x)>fn(y)?0:1,explain:x.name+' '+num(fn(x))+u+'、'+y.name+' '+num(fn(y))+u+'。'+(key==='annualP'?'12か月の合計（比較値は年の公表値）で判断する。':key==='annualT'?'年間の平均値で判断する。':'同じ月を比較する。'),evidence:[mark(x),mark(y)],showAnnual:key==='annualP'||key==='annualT'}});
}
const appliedWhy=[{kind:'理由理解',prompt:'尾鷲で雨が多い理由の一つとして適切なのは？',graphs:[18,4],options:['湿った太平洋からの風が山地に当たり上昇する','四国山地の北側にあり、湿った風が遮られる','日本海側で冬の季節風による雪が特に多い'],correct:0,explain:'紀伊半島の太平洋側では湿った空気が山地の風上側で上昇し、降水が増えやすい。梅雨前線や台風なども関わる。',evidence:[pointEvidence(allCities[18]),pointEvidence(allCities[4])]}, {kind:'理由理解',prompt:'軽井沢の夏の気温が甲府より低いことに関係する条件は？',graphs:[24,23],options:['軽井沢は標高が高い','軽井沢は甲府より海に近い','甲府は軽井沢より標高が高い'],correct:0,explain:'軽井沢は標高が高く、一般に標高が高いほど気温は低くなる。両地点の夏を比較しよう。',evidence:[{t:[6,7]},{t:[6,7]}]}];
function shuffled(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function regionQuestions(){
 const ids=applied?[6,11,16,23,26,28]:[0,1,2,3,4,5];
 return ids.map(i=>{const c=cities[i],ev=pointEvidence(c);return {kind:'気候区分判別',prompt:'この雨温図はどの気候区分の代表例？',graphs:[i],anonymous:true,options:baseCities.map(x=>x.region),correct:c.group,explain:c.name+'は学校地理の代表的な分類では'+c.region+'。'+ev.text,evidence:[ev]}})
}
function matchingQuestions(){
 const sets=applied?[[6,8,0],[10,11,16],[18,4,24],[23,25,28]]:[[0,2,5],[1,3,4],[1,2,5]];
 return sets.map(set=>{let ids=shuffled(set),names=ids.map(i=>cities[i].name),perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],opts=shuffled(perms.map(p=>({text:p.map((k,j)=>'ABC'[j]+'：'+names[k]).join(' ／ '),ok:p.every((k,j)=>k===j)}))),ev=ids.map(i=>pointEvidence(cities[i]));return {kind:'組み合わせ',prompt:'雨温図 A・B・C と都市の正しい組み合わせは？',graphs:ids,anonymous:true,match:true,showAnnual:true,options:opts.map(o=>o.text),correct:opts.findIndex(o=>o.ok),explain:names.map((n,j)=>'ABC'[j]+'：'+n+'。'+ev[j].text).join(' '),evidence:ev}})
}
function reset(){const cq=applied?appliedCityQuestions():cityQs,rq=applied?appliedReadQuestions():readQs,wq=(applied?[...whyQs,...appliedWhy]:whyQs).map(q=>{const opts=shuffled(q.options.map((t,i)=>({t,ok:i===q.correct})));return {...q,options:opts.map(o=>o.t),correct:opts.findIndex(o=>o.ok)}}),gq=regionQuestions(),mq=matchingQuestions();order=[...(quizMode==='city'?cq:quizMode==='read'?rq:quizMode==='why'?wq:quizMode==='region'?gq:quizMode==='match'?mq:[...cq,...rq,...wq,...gq,...mq])];for(let i=order.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}qi=0;score=0;question();document.querySelectorAll('[data-quizmode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.quizmode===quizMode))}
function quizGraphs(q,reveal=false){return '<div class="legend"><span><i></i>降水量（mm）</span><span><i class="linekey"></i>平均気温（℃）</span></div><div class="'+(q.match?'quiz-pair quiz-triple':q.graphs.length>1?'quiz-pair':'')+'">'+q.graphs.map((i,j)=>'<div>'+(q.match?'<h4>雨温図 '+'ABC'[j]+(reveal?' ｜ '+cities[i].name:'')+'</h4>':(!q.anonymous||reveal)?'<h4>'+cities[i].name+'</h4>':'')+chart(cities[i],-1,{evidence:reveal?q.evidence[j]:null})+(q.showAnnual?'<p class="caption">年平均気温 '+fmt(cities[i].annualT)+'℃ ／ 年降水量 '+num(cities[i].annualP)+' mm</p>':'')+'</div>').join('')+'</div>'+(reveal?'<div class="quiz-evidence"><strong>金色の囲みが答えの根拠</strong>棒の高さ・折れ線の位置を確かめよう。</div>':'')}
function question(){answered=false;const q=order[qi];$('quizProgress').textContent=q.kind+' '+(qi+1)+' / '+order.length;$('score').textContent='正解 '+score+' 問';$('quizChart').innerHTML=quizGraphs(q);$('quizPrompt').textContent=q.prompt;$('quizOptions').innerHTML=q.options.map((opt,i)=>'<button data-answer="'+i+'">'+(q.match?'<div class="quiz-match-choice">'+opt.split(' ／ ').join('<br>')+'</div>':opt.split('｜').join('<span>')+(opt.includes('｜')?'</span>':''))+'</button>').join('');$('quizPrompt').hidden=false;$('feedback').hidden=true;$('nextQuiz').disabled=true;$('nextQuiz').textContent=qi===order.length-1?'結果を見る':'次の問題';document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(+b.dataset.answer))}
function answer(i){if(answered)return;const q=order[qi];if(!Number.isInteger(i)||i<0||i>=q.options.length)return;answered=true;const ok=i===q.correct;if(ok)score++;document.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(+b.dataset.answer===q.correct)b.classList.add('good');else if(+b.dataset.answer===i)b.classList.add('bad')});$('score').textContent='正解 '+score+' 問';$('quizChart').innerHTML=quizGraphs(q,true);$('feedback').innerHTML='<strong>'+(ok?'正解！':'正解：'+q.options[q.correct])+'</strong>'+q.explain;$('feedback').hidden=false;$('nextQuiz').disabled=false}
$('nextQuiz').onclick=()=>{if(!answered)return;if(qi<order.length-1){qi++;question()}else{$('quizProgress').textContent='全'+order.length+'問終了';$('quizChart').innerHTML='<div style="text-align:center;padding:22px 0"><div class="number">'+score+' / '+order.length+'</div><p>正解数</p></div>';$('quizOptions').innerHTML='';$('quizPrompt').hidden=true;$('feedback').textContent='都市比較で、もう一度気候の特徴を確認してみよう。';$('nextQuiz').disabled=true}};$('resetQuiz').onclick=reset;
document.querySelectorAll('[data-quizmode]').forEach(b=>b.onclick=()=>{quizMode=b.dataset.quizmode;reset()});
$('cityButtons').innerHTML=cities.map((c,i)=>'<button class="city" data-city="'+i+'"><i class="sw" style="background:'+c.color+'"></i>'+c.name+'<span>'+c.region+'</span></button>').join('');document.querySelectorAll('.city').forEach(b=>b.onclick=()=>choose(+b.dataset.city));pins();$('month').oninput=e=>{month=+e.target.value-1;drawMonth()};
['a','b','c'].forEach((id,i)=>{$(id).innerHTML=(id==='c'?'<option value="">追加しない</option>':'')+cities.map((c,j)=>'<option value="'+j+'">'+c.name+'</option>').join('');$(id).value=['0','5',''][i];$(id).onchange=compare});document.querySelectorAll('[data-rank]').forEach(b=>b.onclick=()=>{rankMode=b.dataset.rank;ranking()});document.querySelectorAll('[data-heat]').forEach(b=>b.onclick=()=>{heatMode=b.dataset.heat;document.querySelectorAll('[data-heat]').forEach(x=>x.setAttribute('aria-pressed',x===b));heat()});

$('listEvidence').onclick=()=>{listEvidence=!listEvidence;$('listEvidence').setAttribute('aria-pressed',listEvidence);rainList()};
$('mapEvidence').onclick=()=>{mapEvidence=!mapEvidence;$('mapEvidence').setAttribute('aria-pressed',mapEvidence);drawMonth()};
$('mapSeason').onclick=()=>{mapSeason=!mapSeason;$('mapSeason').setAttribute('aria-pressed',mapSeason);drawMonth()};
$('compareMonth').innerHTML='<option value="-1">全月</option>'+Array.from({length:12},(_,i)=>'<option value="'+i+'">'+(i+1)+'月</option>').join('');$('compareMonth').value='-1';$('compareMonth').onchange=()=>{compareMonth=+$('compareMonth').value;compare()};
[['compareModeRain','rain'],['compareModeTemp','temp'],['compareModePrecip','precip']].forEach(([id,mode])=>$(id).onclick=()=>{compareMode=mode;compare()});
$('compareExtremes').onclick=()=>{compareExtremes=!compareExtremes;$('compareExtremes').setAttribute('aria-pressed',compareExtremes);compare()};
$('compareSeason').onclick=()=>{compareSeason=!compareSeason;$('compareSeason').setAttribute('aria-pressed',compareSeason);compare()};
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{const [a,bv,m]=b.dataset.preset.split(',');$('a').value=a;$('b').value=bv;$('c').value='';compareMonth=+m;$('compareMonth').value=m;compare()});
rainList();ranking();
$('sourceList').innerHTML=allCities.map(c=>'<li><a target="_blank" rel="noopener noreferrer" href="https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_ym.php?prec_no='+c.prec+'&block_no='+c.block+'&year=&month=&day=&view=p1">'+c.name+(c.name!==c.station?'（観測地点：'+c.station+'）':'')+'の平年値</a></li>').join('');
choose(0);compare();heat();reset();

const genreIcons={
climate:'<circle cx="16" cy="13" r="6"/><path d="M16 2v3M16 21v3M5 13H2m28 0h-4M8 5l2 3m12 10 3 3M25 5l-3 3"/><path d="M12 31h20a7 7 0 0 0 0-14 9 9 0 0 0-16 1 6 6 0 0 0-4 13Z" fill="#f3f7ef"/>',
land:'<path d="M5 8l11-4 10 4 10-4v28l-10 4-10-4-11 4Z M16 4v28m10-24v28"/>',
terrain:'<path d="M2 32 15 10l8 12 6-10 11 20Z M10 18l5-8 5 8-5-2Z"/>',
population:'<circle cx="20" cy="10" r="5"/><circle cx="7" cy="16" r="3.8"/><circle cx="33" cy="16" r="3.8"/><path d="M13 32v-9a7 7 0 0 1 14 0v9M2 32v-7a5 5 0 0 1 9-3m18 0a5 5 0 0 1 9 3v7"/>',
agriculture:'<path d="M20 37V4m0 13C10 17 6 12 7 5c9 0 13 5 13 12Zm0 8C30 25 34 20 33 13c-9 0-13 5-13 12ZM20 32C9 32 6 27 6 20c8 0 14 4 14 12Z"/>',
fishery:'<path d="M3 20C13 8 25 9 31 20c-6 11-18 12-28 0Zm28 0 8-9v18Z"/><circle cx="12" cy="18" r="1.5" fill="currentColor"/>',
forestry:'<path d="M17 3 6 17h5L2 29h14v8m2-8h13L22 17h5L17 3Zm17 10-5 11h4v8"/>',
industry:'<path d="M3 35V17l11 6V13l11 6V8l10 1 3 26ZM9 28h3m7 0h3m7 0h3"/>',
energy:'<path d="M23 2 9 22h11l-3 16 15-22H21Z"/>',
trade:'<path d="M2 26h36l-7 10H9ZM10 26V13h20v13M20 13V4m-7 15h5m4 0h5"/><path d="M3 39h34"/>',
transport:'<rect x="9" y="3" width="22" height="29" rx="5"/><path d="M9 20h22M13 32l-5 6m19-6 5 6M12 10h16m-15 16h3m8 0h3"/>',
environment:'<path d="M20 3 35 9v11c0 8-6 14-15 18C11 34 5 28 5 20V9Z"/><path d="m13 19 5 5 10-11"/>',
regions:'<path d="M20 37S8 24 8 15a12 12 0 0 1 24 0c0 9-12 22-12 22Z"/><circle cx="20" cy="15" r="4"/>',
statistics:'<path d="M5 4v32h32M11 29V18h5v11m5 0V11h5v18m5 0V5h5v24"/>'
};
const genres=[['climate','気候編','気候 気象 気温 降水量 雨温図'],['population','人口・都市編','人口 人口密度 面積 都道府県 国勢調査']];
const levels={basic:'基礎',applied:'応用'};
const content=[
{id:'overview',title:'日本の6つの気候',level:'basic',desc:'代表6都市のコラム・雨温図・比較・クイズ',keys:'気候区分 雨温図 札幌 新潟 東京 松本 高松 那覇 北海道 日本海 太平洋 瀬戸内 中央高地 南西諸島 年間降水量 ランキング 都市比較 ヒートマップ 年較差 日較差 温帯 冷帯 亜寒帯 亜熱帯 季節風 モンスーン からっ風 海流 黒潮 親潮 クイズ 月別 受験 判別',art:'<path d="M48 5 57 12 48 19 47 27 42 30 39 41 26 49 18 48 13 55 7 51 14 42 24 40 33 31 37 24 41 14Z" fill="#9ebaa9"/><circle cx="48" cy="12" r="3" fill="#749abc"/><circle cx="41" cy="28" r="3" fill="#467e9f"/><circle cx="26" cy="43" r="3" fill="#d2a050"/><path d="M9 11v15h21" stroke="#78988e" fill="none"/><path d="M12 22h3V17h3v5h3V12h3v10h3" stroke="#4589ab" fill="none"/>'},
 {id:'appliedRain',title:'全国30都市の雨温図',level:'applied',desc:'全国30都市の発見コラム・比較・クイズ',keys:'雨温図 全国 30都市 比較 ヒートマップ ランキング '+allCities.map(c=>c.name+' '+c.pref+' '+c.station).join(' '),art:'<path d="M8 7v44h54" fill="none" stroke="#78988e"/><path d="M14 50V35m9 15V22m9 28V14m9 36V31m9 19V8m9 42V28" stroke="#408eae" stroke-width="6"/><path d="M14 35 23 29 32 19 41 12 50 17 59 30" stroke="#c3673b" stroke-width="2" fill="none"/>'},
];
const levelTag=l=>'<span class="level '+l+'">'+levels[l]+'</span>';
const icon=id=>'<svg viewBox="0 0 42 42" aria-hidden="true">'+genreIcons[id]+'</svg>';
function genreTile(g){if(g[0]==='population')return '<a href="'+linkTo('#/population')+'" class="genre available">'+icon(g[0])+'<div><strong>'+g[1]+'</strong><span class="availability">3 コンテンツ</span><p class="genre-summary">人口と人口密度・市区町村の人口分布・平成の大合併</p></div></a>';return '<a href="'+linkTo('#/climate')+'" class="genre available">'+icon(g[0])+'<div><strong>'+g[1]+'</strong><span class="availability">'+content.length+' コンテンツ</span><p class="genre-summary">日本の6つの気候・全国30都市の雨温図</p></div></a>'}
function contentTile(c){return '<a class="content-tile" href="'+linkTo('#/climate/'+c.id)+'"><svg viewBox="0 0 70 60" aria-hidden="true">'+c.art+'</svg><div class="tile-text">'+levelTag(c.level)+'<strong>'+c.title+'</strong><p>'+c.desc+'</p></div><span aria-hidden="true" class="tile-arrow">›</span></a>'}
let levelFilter='all';
function listContent(){ $('contentGrid').innerHTML=content.filter(c=>levelFilter==='all'||c.level===levelFilter).map(contentTile).join('')||'<p class="lead">該当するコンテンツはありません。</p>';document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.level===levelFilter))}
$('genreGrid').innerHTML=genres.map(genreTile).join('');
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{levelFilter=b.dataset.level;listContent()});
function searchNow(){const q=$('search').value.trim().normalize('NFKC').toLowerCase();$('clearSearch').hidden=!q;$('genreArea').hidden=!!q;$('searchArea').hidden=!q;if(!q)return;
const terms=q.split(/\s+/).filter(Boolean),match=v=>terms.every(t=>v.normalize('NFKC').toLowerCase().includes(t));
const cityHits=allCities.map((c,i)=>({c,i})).filter(({c})=>match([c.name,c.pref,c.station,c.region].join(' ')));
const cs=content.filter(c=>match('気候編 '+c.title+' '+c.desc+' '+c.keys+' '+levels[c.level]+' '+(c.id==='overview'?basicStories:discoveryStories).map(s=>s.title+' '+s.body).join(' ')));
const gs=genres.filter(g=>match(g[1]+' '+g[2]));
const cityRows=cityHits.map(({c,i})=>{
 const base=i<6,path='#/climate/'+(base?'overview':'appliedRain')+'/map/'+i;
 const observation=c.station!==c.name?' ｜ 観測地点：'+c.station:'';
 return '<div class="result city-result"><a class="result-city-main" href="'+linkTo(path)+'"><div class="tile-text"><p>都市・観測地点 ｜ '+c.pref+observation+'</p><strong>'+c.name+'</strong><p>'+c.region+' ｜ 年平均 '+fmt(c.annualT)+'℃・年間 '+num(c.annualP)+'mm</p></div><span class="tile-arrow">›</span></a><div class="city-result-links">'+(base?'<a href="'+linkTo('#/climate/overview/map/'+i)+'">基礎</a>':'')+'<a href="'+linkTo('#/climate/appliedRain/map/'+i)+'">応用</a></div></div>';
}).join('');
const prefHits=popData.filter(c=>match(c.name+' '+c.short+' '+c.region));
const munTheme=match('市区町村から見る人口分布 人口集中 県庁所在地 ツリーマップ 市町村 比較 応用');
const munHits=munIds.flatMap(id=>munCities[id].filter(c=>match(c.name)||(terms.length>1&&match(munPrefData(id).name+' '+c.name))).map(c=>({id,c})));
const popTheme=match('47都道府県の人口と人口密度 人口分布 面積 人口比較 散布図 地図 国勢調査 ランキング クイズ コラム');
const munStoryHits=munStories.filter(s=>match('人口・都市編 コラム '+s.title+' '+s.body()));
const popStoryHits=popStories.filter(s=>match('人口・都市編 コラム '+s.title+' '+s.body+' '+s.keys));
const popLearnHit=match('人口分布 三大都市圏 東京圏 名古屋圏 大阪圏 平野 盆地 地方中枢都市 政令指定都市 過密 過疎 ドーナツ化 都心回帰 Uターン Iターン 少子化 高齢化 少子高齢化 人口ピラミッド つぼ型 富士山型 つりがね型 人口減少');
const mergeHit=match('平成の大合併 市町村合併 市町村数 行政区域 佐渡市 さいたま市 浜松市 山口村 上九一色村 桐生市 対馬市 壱岐市 新潟市 南アルプス市 矢祭町 飛び地 サンキー図 人口 ツリーマップ');
let hits=(mergeHit?1:0)+munStoryHits.length+(munTheme?1:0)+munHits.length+cityHits.length+cs.length+gs.length+prefHits.length+popStoryHits.length+(popTheme?1:0)+(popLearnHit?1:0);$('searchHeading').textContent='検索結果（'+hits+'件）';
let results=cityHits.length?'<h4 class="result-group">都市・観測地点（'+cityHits.length+'件）</h4>'+cityRows:'';
if(prefHits.length)results+='<h4 class="result-group">都道府県（人口編）</h4>'+prefHits.map(c=>'<a class="result" href="'+linkTo('#/population/distribution/map/'+c.id)+'"><div class="tile-text"><p>人口・都市編 ｜ '+c.region+'</p><strong>'+c.name+'</strong><p>人口 '+popNum(c.p)+'人 ｜ 人口密度 '+popNum(c.d)+'人/km²</p></div><span class="tile-arrow">›</span></a>').join('');
if(munStoryHits.length)results+='<h4 class="result-group">市区町村の人口分布コラム</h4>'+munStoryHits.map(s=>'<a class="result" href="'+linkTo('#/population/municipalities/stories/'+s.id)+'"><div class="tile-text"><p>人口・都市編 ｜ 応用コラム</p><strong>'+s.title+'</strong></div><span class="tile-arrow">›</span></a>').join('');
if(popStoryHits.length)results+='<h4 class="result-group">人口・都市編のコラム</h4>'+popStoryHits.map(s=>'<a class="result" href="'+linkTo('#/population/distribution/read/'+s.id)+'"><div class="tile-text"><p>人口・都市編 ｜ コラム</p><strong>'+s.title+'</strong></div><span class="tile-arrow">›</span></a>').join('');
if(cs.length||gs.length||popTheme||popLearnHit)results+='<h4 class="result-group">テーマ・ジャンル</h4>';
if(mergeHit)results+='<a class="result" href="'+linkTo('#/population/mergers')+'"><div class="tile-text"><p>人口・都市編 ｜ 応用</p><strong>平成の大合併</strong><p>市町村数の推移・合併前後の人口分布</p></div><span class="tile-arrow">›</span></a>';
if(munTheme)results+='<a class="result" href="'+linkTo('#/population/municipalities/tree')+'"><div class="tile-text"><p>人口・都市編 ｜ 応用</p><strong>市区町村から見る人口分布</strong></div><span class="tile-arrow">›</span></a>';
if(munHits.length)results+='<h4 class="result-group">市町村（人口編）</h4>'+munHits.map(({id,c})=>'<a class="result" href="'+linkTo('#/population/municipalities/tree/'+id+'/'+c.id)+'"><div class="tile-text"><p>'+munPrefData(id).name+'</p><strong>'+c.name+'</strong><p>'+popNum(c.p)+'人</p></div><span class="tile-arrow">›</span></a>').join('');
if(popLearnHit)results+='<a class="result" href="'+linkTo('#/population/distribution/map/learn')+'"><div class="tile-text"><p>人口・都市編 ｜ 基礎知識</p><strong>人口分布・三大都市圏・過密と過疎</strong></div><span class="tile-arrow">›</span></a>';
if(popTheme)results+='<a class="result" href="'+linkTo('#/population/distribution/map')+'"><div class="tile-text"><p>人口・都市編 ｜ 基礎</p><strong>47都道府県の人口と人口密度</strong></div><span class="tile-arrow">›</span></a>';
results+=cs.map(c=>{let reason=match(c.title+' '+c.desc)?'タイトル・概要に該当':match(c.keys)?'収録都市・学習キーワードに該当':'コラム・学習内容に該当';return '<a class="result" href="'+linkTo('#/climate/'+c.id)+'"><div class="tile-text"><p>気候編　'+levelTag(c.level)+'</p><strong>'+c.title+'</strong><p>'+reason+'</p></div><span class="tile-arrow">›</span></a>'}).join('');
results+=gs.map(g=>'<a class="result" href="'+linkTo('#/'+g[0])+'"><div class="tile-text"><p>ジャンル ｜ 学習キーワードに該当</p><strong>'+g[1]+'</strong></div><span class="tile-arrow">›</span></a>').join('');
$('searchResults').innerHTML=results||'<p class="small" style="padding:8px 0">一致するテーマがありません。別の言葉で検索してください。</p>'}
$('search').oninput=searchNow;$('clearSearch').onclick=()=>{$('search').value='';searchNow();$('search').focus()};
function switchScope(next){
 if(next===applied)return;applied=next;cities=applied?allCities:baseCities;selected=0;regionFilter='all';cityQuery='';$('cityQuery').value='';compareMonth=-1;compareMode='rain';$('compareMonth').value='-1';quizMode='city';
 const options='<option value="all">すべての気候区分</option>'+baseCities.map((c,i)=>'<option value="'+i+'">'+c.region+'</option>').join('');
 ['regionList','regionRank','regionHeat'].forEach(id=>{$(id).innerHTML=options;$(id).value='all'});
 const selectOptions=cities.map((c,i)=>'<option value="'+i+'">'+c.name+'</option>').join('');
 ['a','b','c'].forEach((id,i)=>{$(id).innerHTML=(id==='c'?'<option value="">追加しない</option>':'')+selectOptions;$(id).value=['0','5',''][i]});
 $('mapCity').innerHTML=selectOptions;$('cityButtons').hidden=applied;$('appliedMapTools').hidden=!applied;$('appliedPresets').hidden=!applied;$('appliedListTools').hidden=!applied;$('rankFilterWrap').hidden=!applied;$('heatFilterWrap').hidden=!applied;
 $('rainTitle').textContent=applied?'全国30都市の雨温図':'日本の6つの気候';$('rainSubtitle').textContent=(applied?'30観測地点（代表6都市を含む）':'代表6都市')+'｜1991〜2020年平年値';
 $('rankTitle').textContent=(applied?'30都市':'6都市')+'のランキング';$('rankCaption').textContent=applied?'収録地点内での比較。':'代表6都市内での比較。';$('mapCaption').textContent=applied?'30地点の都市のおおよその位置。点または都市選択で詳細へ。':'学校地理で扱う6区分の代表地点。';
 document.querySelectorAll('[data-rain]').forEach(a=>a.href=linkTo('#/climate/'+rainPath()+'/'+a.dataset.rain));
 const qlabels={city:applied?'都市判別 24問':'都市判別 6問',read:applied?'資料読解 8問':'資料読解 5問',why:applied?'理由理解 6問':'理由理解 4問',region:'気候区分 6問',match:applied?'組み合わせ 4問':'組み合わせ 3問',all:applied?'全48問':'全24問'};document.querySelectorAll('[data-quizmode]').forEach(b=>b.textContent=qlabels[b.dataset.quizmode]);
 pins();choose(0);rainList();compare();ranking();heat();reset();
}
$('mapCity').onchange=()=>choose(+$('mapCity').value);
$('cityQuery').oninput=()=>{cityQuery=$('cityQuery').value.trim();rainList()};
['regionList','regionRank','regionHeat'].forEach(id=>$(id).onchange=()=>{regionFilter=$(id).value;['regionList','regionRank','regionHeat'].forEach(o=>$(o).value=regionFilter);rainList();ranking();heat()});

const climateFAQ=[["降水量に雪も含まれる？","含まれます。雪やあられなどは水に換算して降水量として扱います。雨温図のmmは積雪の深さ（cm）とは異なります。"],["北海道には梅雨がない？","気象庁は北海道を梅雨入り・梅雨明けの発表対象にしていません。ただし初夏に雨や曇りの日が続くことはあります。北海道内でも地域差があります。"],["年較差とは何？","一年で最も気温の高い月と最も低い月の平均気温の差です。1日の最高気温と最低気温の差（日較差）とは異なります。"],["瀬戸内地方では雨が少ないのはなぜ？","中国山地や四国山地が湿った風の影響を弱めるため、降水量は比較的少なくなります。ただし梅雨や台風では大雨となることもあります。"],["標高が高いと気温はどうなる？","一般に標高が高くなると気温は下がります。ただし気温は緯度、海からの距離、風や地形にも左右されます。松本・甲府・軽井沢を比べてみましょう。"],["平年値とは何？","この図鑑では1991〜2020年の30年間の平均を基準にしています。ある年の気温や降水量は平年値と異なることがあり、今日の天気の予報でもありません。"]];

const storyMetric={
 janT:{label:'1月の平均気温',unit:'℃',value:c=>c.t[0]},
 augT:{label:'8月の平均気温',unit:'℃',value:c=>c.t[7]},
 janP:{label:'1月の降水量',unit:'mm',value:c=>c.p[0]},
 octP:{label:'10月の降水量',unit:'mm',value:c=>c.p[9]},
 annualP:{label:'年間降水量',unit:'mm',value:c=>c.annualP},
 range:{label:'気温の年較差',unit:'℃',value:range}
};
function storyNumber(k,c){let m=storyMetric[k];return num(m.value(c))}
function storyCompare(s){return linkTo('#/climate/'+rainPath()+'/compare/'+(s.compare||s.cities).join(',')+'/'+s.month)}
function renderRead(){
 $('readHeading').textContent=applied?'気候の違いを発見する':'6つの気候をめぐる旅';
 $('readLead').textContent=applied?'同じ日本でも、海や山、緯度の違いによって気候はさまざま。気になる疑問を選び、雨温図を比べて確かめよう。':'雪の街、内陸の盆地、温暖な南の島。6つの風景をたどり、気温と降水量から土地の特徴を読み解こう。';
 $('storyGrid').innerHTML=(applied?discoveryStories:basicStories).map(s=>{
 const m=storyMetric[s.metric], group=(s.cities||[]).map(i=>allCities[i]), c=allCities[s.city];
 let top=s.art;
 let detail=applied?'<div class="story-comparison '+(group.length===2?'two':'')+'"><div class="story-metric-title">'+m.label+'（'+m.unit+'）</div>'+group.map(c=>'<div class="story-value"><span>'+c.name+'</span><b>'+storyNumber(s.metric,c)+'</b></div>').join('')+'</div>':'<div class="story-fact">'+m.label+'<strong>'+storyNumber(s.metric,c)+'</strong> '+m.unit+'</div>';
 let cityLabel=applied?'':c.region;
 let actions=(applied?'':'<a class="primary" href="'+linkTo('#/climate/'+rainPath()+'/map/'+s.city)+'">雨温図を見る ›</a>')+'<a class="'+(applied?'primary':'')+'" href="'+storyCompare(s)+'">雨温図で比べる ›</a>';
 return '<article class="story-card" id="story-'+s.id+'">'+top+'<div class="story-main">'+(cityLabel?'<div class="story-kicker">'+cityLabel+'</div>':'')+'<h3>'+s.title+'</h3><p>'+s.body+'</p>'+detail+'<p class="story-focus">'+s.focus+'</p>'+ (s.source?'<div class="story-source"><a href="'+s.source+'" target="_blank" rel="noopener noreferrer">関連する気象庁の解説 ↗</a></div>':'')+'<div class="story-actions">'+actions+'</div></div></article>';
 }).join('');
 $('readNote').textContent=applied?'風景は気候の違いを伝えるためのオリジナル模式イラストです。掲載値：1991〜2020年の平年値。30か所の観測地点の値です。都市名と観測地点名が異なることがあります。':'風景は気候の特徴を伝えるためのオリジナル模式イラストです。掲載値：1991〜2020年平年値。';
 $('faqGrid').innerHTML=climateFAQ.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('');
 $('readEnd').innerHTML='<a class="choice" href="'+linkTo('#/climate/'+rainPath()+'/list')+'">雨温図一覧を見る ›</a><a class="choice" href="'+linkTo('#/climate/'+(applied?'overview':'appliedRain')+'/read')+'">'+(applied?'日本の6つの気候へ':'全国30都市の雨温図へ')+' ›</a>';
}
function storyPreset(bits){
 const ids=(bits[3]||'').split(',');if(ids.length<2||ids.length>3||ids.some(x=>!/^\d+$/.test(x)||!validCity(x))||new Set(ids).size!==ids.length)return;
 ['a','b','c'].forEach((id,i)=>$(id).value=ids[i]||'');
 compareMode='rain';const m=Number(bits[4]);compareMonth=Number.isInteger(m)&&m>=-1&&m<=11?m:-1;$('compareMonth').value=String(compareMonth);compare();
}

const rainViews={read:'rainRead',list:'rainList',map:'overview',compare:'compare',heat:'heat',rank:'rainRank',quiz:'quiz'};


const popById=id=>popData.find(c=>c.id===+id);
const popNum=v=>Number(v).toLocaleString('ja-JP',{maximumFractionDigits:1});
const popMetric={
 p:{label:'人口',unit:'人',bins:[1000000,2000000,4000000,8000000],labels:['100万未満','100〜200万','200〜400万','400〜800万','800万以上'],val:v=>popNum(v),display:v=>popNum(v/10000)+'万'},
 d:{label:'人口密度',unit:'人/km²',bins:[100,300,500,1000],labels:['100未満','100〜300','300〜500','500〜1,000','1,000以上'],val:v=>v.toLocaleString('ja-JP',{minimumFractionDigits:1,maximumFractionDigits:1}),display:v=>popNum(v)},
 a:{label:'面積',unit:'km²',bins:[3000,5000,8000,12000],labels:['3千未満','3〜5千','5〜8千','8千〜1.2万','1.2万以上'],val:v=>v.toLocaleString('ja-JP',{minimumFractionDigits:2,maximumFractionDigits:2}),display:v=>popNum(v)}
};
const popColors=['#edf2d9','#c5dcb4','#87bd9e','#458f82','#1e5b61'];
const popSeries=['#377f7c','#b77845','#7887ae'];
let popSelected=13,popMapMode='d',popRankMode='p',popRankRegion='all',popRankOrder='desc';
const popColor=(c,k)=>popColors[popMetric[k].bins.filter(v=>c[k]>=v).length];
const popRankOf=(c,k)=>1+popData.filter(d=>d[k]>c[k]).length;
const popOptions=(empty=false)=> (empty?'<option value="">追加しない</option>':'')+[...new Set(popData.map(c=>c.region))].map(r=>'<optgroup label="'+r+'">'+popData.filter(c=>c.region===r).map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')+'</optgroup>').join('');
function popDensityNote(ids){const has=id=>ids.includes(id);return (has(1)||has(32))?'※ 人口密度は国勢調査の公表値。'+(has(1)?'北海道は北方領土の面積を除いた面積で計算。':'')+(has(32)?'島根県は竹島の面積を除いた面積で計算。':'')+' 表示の総面積をそのまま分母にした値とは異なります。':''}
function popDetail(c){return '<div class="pop-detail"><h3>'+c.name+' <small>'+c.region+'</small></h3><div class="pop-metrics">'+['p','d','a'].map(k=>'<div><span>'+popMetric[k].label+'（'+popMetric[k].unit+'）</span><strong>'+popMetric[k].display(c[k])+'</strong><small>全国 '+popRankOf(c,k)+'位</small></div>').join('')+'</div><p class="caption">人口 '+popNum(c.p)+'人 ｜ 面積 '+popMetric.a.val(c.a)+'km² ｜ 全国人口の '+(c.p/122972528*100).toFixed(2)+'％</p>'+(popDensityNote([c.id])?'<p class="caption">'+popDensityNote([c.id])+'</p>':'')+'</div>'}
function popSelect(id){
 const c=popById(id);if(!c)return;popSelected=c.id;$('popSelect').value=String(c.id);
 $('popDetail').innerHTML=popDetail(c);$('popScatterDetail').innerHTML=popDetail(c);
 document.querySelectorAll('[data-pref]').forEach(el=>{el.classList.toggle('sel',+el.dataset.pref===c.id);el.setAttribute('aria-pressed',+el.dataset.pref===c.id?'true':'false')});
 document.querySelectorAll('[data-scatter-pref]').forEach(el=>el.classList.toggle('sel',+el.dataset.scatterPref===c.id));
}
function popDrawMap(){
 const k=popMapMode,m=popMetric[k];document.querySelectorAll('[data-mapmetric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mapmetric===k?'true':'false'));
 let svg='<svg viewBox="0 0 500 408" role="group" aria-label="日本の都道府県別'+m.label+'"><defs><clipPath id="popMainClip"><rect x="0" y="0" width="500" height="408"/></clipPath><clipPath id="popInsetClip"><rect x="10" y="8" width="155" height="127" rx="4"/></clipPath></defs><rect width="500" height="408" fill="#eaf1ed"/><path d="M0 100H500M0 200H500M0 300H500" stroke="#d6e4df" stroke-dasharray="3 5"/><g clip-path="url(#popMainClip)">';
 const shape=c=>'<path data-pref="'+c.id+'" class="'+(c.id===popSelected?'sel':'')+'" tabindex="0" role="button" aria-pressed="'+(c.id===popSelected)+'" aria-label="'+c.name+' '+m.val(c[k])+m.unit+'" fill="'+popColor(c,k)+'" d="'+popPaths[c.id]+'"><title>'+c.name+'：'+m.val(c[k])+m.unit+'</title></path>';
 svg+=popData.filter(c=>c.id!==47).map(shape).join('')+'</g><rect x="10" y="8" width="155" height="127" rx="4" fill="#e6efeb" stroke="#adcbc1"/><g clip-path="url(#popInsetClip)">'+shape(popById(47))+'</g><text x="20" y="25" font-size="12" fill="#4e7771">沖縄（別枠）</text><text x="181" y="156" font-size="15" fill="#7b9a92" letter-spacing="2">日本海</text><text x="300" y="347" font-size="15" fill="#7b9a92" letter-spacing="2">太平洋</text><text x="477" y="18" font-size="12" fill="#4e7771">N</text><path d="M480 23v29m-6-21 6-8 6 8" stroke="#4e7771" stroke-width="1.5" fill="none"/></svg>';
 $('popMap').innerHTML=svg;$('popLegend').innerHTML=m.labels.map((v,i)=>'<div><i style="background:'+popColors[i]+'"></i>'+v+'</div>').join('');
 $('popLegend').setAttribute('aria-label',m.label+'の凡例（'+m.unit+'）');$('popLegendTitle').textContent=m.label+'の凡例（'+m.unit+'）';
 document.querySelectorAll('[data-pref]').forEach(el=>{el.onclick=()=>popSelect(el.dataset.pref);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();popSelect(el.dataset.pref)}}});
 popSelect(popSelected);
}


let popRankView='bar';
const popVisualTitles={p:'人口の割合をツリーマップで見る',d:'同じ広さに何人住んでいる？',a:'都道府県の大きさを比べる'};
const popVisualNotes={p:'四角形の面積は人口に比例します。地方を選ぶとその地方内の割合で表示します。タップすると正確な人口と全国に占める割合がわかります。',d:'各枠は同じ1km²のイメージ。人物1体は約65人（最も近い整数に丸めた模式図）。正確な人口密度は下の数値で確認できます。',a:'Natural Earthの輪郭を簡略化し、総面積に比例するように図形の面積を調整しています。遠くの離島などは省略した模式図です。'};
const popRankTier=n=>n<=3?'top3':n<=10?'top10':'rest';
function popRankArt(c,k){
 const ink='#397f76';
 if(k==='a')return '<svg viewBox="0 0 120 98" aria-hidden="true"><path d="'+popSilhouettes[c.id]+'" fill="'+ink+'" fill-rule="evenodd" stroke="none"/></svg>';
 const n=Math.round(c.d/65);
 let s='<svg viewBox="0 0 120 98" aria-hidden="true"><rect x="12" y="1" width="96" height="96" rx="5" fill="#e9f0e6" stroke="#ccdbd0"/>';
 for(let i=0;i<n;i++){
  let x=17+(i%10)*9.55,y=5+Math.floor(i/10)*9.55;
  s+='<g transform="translate('+x+','+y+')" fill="'+ink+'"><circle cy="1.6" r="1.55"/><path d="M-1.7 3.5H1.7L2.9 6H1.2V8.4H-1.2V6H-2.9Z"/></g>';
 }
 return s+'</svg>';
}
// Squarified layout using a fixed coordinate plane, preserving exact population shares.
let popTreeSelected=13;
const popTreeW=360,popTreeH=450;
function popTreeLayout(cities,W=popTreeW,H=popTreeH){
 const total=cities.reduce((s,c)=>s+c.p,0);if(!total)return [];
 const todo=cities.map(c=>({c,a:c.p/total*W*H})),out=[];
 let x=0,y=0,w=W,h=H,row=[];
 const sum=r=>r.reduce((s,v)=>s+v.a,0);
 const worst=(r,side)=>{if(!r.length||side<=0)return Infinity;const s=sum(r),a=r.map(v=>v.a);return Math.max(side*side*Math.max(...a)/(s*s),s*s/(side*side*Math.min(...a)))};
 function place(){
  const s=sum(row);if(!row.length)return;
  if(w>=h){
   const strip=s/h;let yy=y;
   row.forEach(v=>{const hh=v.a/strip;out.push({c:v.c,x,y:yy,w:strip,h:hh});yy+=hh});
   x+=strip;w=Math.max(0,w-strip);
  }else{
   const strip=s/w;let xx=x;
   row.forEach(v=>{const ww=v.a/strip;out.push({c:v.c,x:xx,y,w:ww,h:strip});xx+=ww});
   y+=strip;h=Math.max(0,h-strip);
  }
  row=[];
 }
 while(todo.length){
  const n=todo[0],side=Math.min(w,h);
  if(!row.length||worst([...row,n],side)<=worst(row,side)){row.push(todo.shift())}
  else place();
 }
 place();return out;
}
function popTreeDetail(shown,id){
 const c=shown.find(c=>c.id===+id)||shown[0];if(!c)return;
 popTreeSelected=c.id;const total=shown.reduce((s,v)=>s+v.p,0);
 $('popTreeSelect').value=String(c.id);
 $('popTreeDetail').innerHTML='<div class="pop-tree-detail-top"><span><b>'+popRankOf(c,'p')+'位</b> '+c.name+'</span><a href="'+linkTo('#/population/distribution/map/'+c.id)+'">地図で見る ›</a></div><div><a href="'+linkTo('#/population/municipalities/tree/'+c.id)+'">市区町村の人口を見る ›</a></div><div class="pop-tree-detail-values"><div><small>人口</small><strong>'+popNum(c.p)+'<small> 人</small></strong></div><div><small>全国に占める割合</small><strong>'+(c.p/122972528*100).toFixed(2)+'<small> %</small></strong></div>'+(shown.length!==47?'<div><small>表示範囲内の割合</small><strong>'+(c.p/total*100).toFixed(2)+'<small> %</small></strong></div>':'')+'</div>';
 document.querySelectorAll('[data-tree-pref]').forEach(b=>{const yes=+b.dataset.treePref===c.id;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',String(yes))});
}
function popRenderTree(shown){
 const total=shown.reduce((s,c)=>s+c.p,0);
 const items=popTreeLayout(shown),pct=(v,max)=>(100*v/max).toFixed(6)+'%';
 const cards=items.map(({c,x,y,w,h})=>{
  const rank=popRankOf(c,'p'),tier=popRankTier(rank),share=(c.p/122972528*100).toFixed(2),big=w>=69&&h>=52,medium=w>=41&&h>=32;
  // All cells are labeled with short names where space permits; exact data is available on selection.
  const name=big?c.name:c.short;
  return '<button class="pop-tree-cell '+tier+(big?' big':medium?' medium':' small')+'" data-tree-pref="'+c.id+'" aria-label="'+c.name+' 全国'+rank+'位 人口 '+popNum(c.p)+'人 全国の'+share+'%" aria-pressed="false" style="left:'+pct(x,popTreeW)+';top:'+pct(y,popTreeH)+';width:'+pct(w,popTreeW)+';height:'+pct(h,popTreeH)+'"><span class="pop-tree-cellname">'+name+'</span>'+(big?'<span class="pop-tree-cellvalue">約'+Math.round(c.p/10000).toLocaleString('ja-JP')+'万人</span>':'')+'</button>';
 }).join('');
 return '<div class="pop-treemap" role="group" aria-label="人口ツリーマップ">'+cards+'</div><div class="pop-tree-caption"><span>表示合計 '+popNum(total)+'人</span><span>全国の '+(total/122972528*100).toFixed(1)+'%</span></div><label class="pop-tree-picker">都道府県を選ぶ<select class="select" id="popTreeSelect">'+shown.map(c=>'<option value="'+c.id+'">'+popRankOf(c,'p')+'位 '+c.name+'</option>').join('')+'</select></label><div id="popTreeDetail" class="pop-tree-detail" aria-live="polite"></div>';
}

function popDrawRanks(){
 const k=popRankMode,m=popMetric[k],shown=popData.filter(c=>popRankRegion==='all'||c.region===popRankRegion).sort((a,b)=>popRankOrder==='desc'?b[k]-a[k]:a[k]-b[k]),max=Math.max(...popData.map(c=>c[k]));
 const before=new Map();
 document.querySelectorAll('[data-rank-pref]').forEach(b=>{if(b.getBoundingClientRect)before.set(b.dataset.rankPref,b.getBoundingClientRect())});
 document.querySelectorAll('[data-rankmetric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rankmetric===k?'true':'false'));
 document.querySelectorAll('[data-rankview]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.rankview===popRankView?'true':'false');if(b.dataset.rankview==='visual')b.textContent={p:'ツリーマップ',d:'人物イラスト',a:'シルエット'}[k]});
 const visual=popRankView==='visual';
 $('popRankNote').textContent=m.label+'（'+m.unit+'）｜'+shown.length+'都道府県・順位は全国順位。'+(visual?'':'棒の長さは全国最大を基準。')+(k==='d'&&popDensityNote(shown.map(c=>c.id))?' '+popDensityNote(shown.map(c=>c.id)):'');
 $('popRankVisualInfo').hidden=!visual;
 $('popRankArtTitle').textContent=popVisualTitles[k];$('popRankArtNote').textContent=popVisualNotes[k];
 const box=$('popRanking');
 const tree=visual&&k==='p';
 box.classList.toggle('pop-rank-visual',visual&&!tree);
 box.classList.toggle('pop-rank-tree',tree);
 if(tree){
  box.innerHTML=popRenderTree(shown);
  $('popTreeSelect').onchange=()=>popTreeDetail(shown,$('popTreeSelect').value);
  document.querySelectorAll('[data-tree-pref]').forEach(b=>b.onclick=()=>popTreeDetail(shown,b.dataset.treePref));
  popTreeDetail(shown,popTreeSelected);
  return;
 }
 box.innerHTML=shown.map(c=>{
  const rank=popRankOf(c,k),tier=popRankTier(rank),label=c.name+' '+m.val(c[k])+m.unit+' 地図で見る';
  if(visual)return '<button class="pop-art-card '+tier+'" data-rank-pref="'+c.id+'" aria-label="'+label+'"><span class="pop-art-head"><span class="pop-art-rank">'+rank+'位</span><strong>'+c.name+'</strong></span>'+popRankArt(c,k)+'<span class="pop-art-value">'+m.val(c[k])+'<small>'+m.unit+'</small></span></button>';
  return '<button class="pop-row '+tier+'" data-rank-pref="'+c.id+'" aria-label="'+label+'"><span class="num">'+rank+'</span><span class="pop-row-name">'+c.name+'</span><span class="pop-track"><i style="width:'+(c[k]/max*100)+'%"></i></span><b>'+m.val(c[k])+'</b></button>';
 }).join('');
 document.querySelectorAll('[data-rank-pref]').forEach(b=>{
  b.onclick=()=>{popSelected=+b.dataset.rankPref;location.hash='#/population/distribution/map/'+popSelected};
  if(!b.getBoundingClientRect||!b.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const prev=before.get(b.dataset.rankPref),now=b.getBoundingClientRect();
  if(prev&&prev.width&&now.width){const dx=prev.left-now.left,dy=prev.top-now.top;if(Math.abs(dx)+Math.abs(dy)>2&&Math.abs(dy)<1600)b.animate([{transform:'translate('+dx+'px,'+dy+'px)',opacity:.8},{transform:'translate(0,0)',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.8,.2,1)'});}
 });
}

function popDrawCompare(){
 const sels=['popA','popB','popC'].map($),seen=new Set();
 sels.forEach((s,i)=>{let id=+s.value;if(!popById(id)||seen.has(id)){s.value=i===2?'':String(popData.find(c=>!seen.has(c.id)).id);id=+s.value}if(id)seen.add(id)});
 const g=sels.map(s=>popById(s.value)).filter(Boolean);
 sels.forEach(s=>Array.from(s.options).forEach(o=>o.disabled=!!o.value&&seen.has(+o.value)&&o.value!==s.value));
 $('popCompare').innerHTML=['p','a','d'].map(k=>{const m=popMetric[k],max=Math.max(...g.map(c=>c[k]));return '<div class="pop-compare-block"><h4>'+m.label+'（'+m.unit+'）</h4>'+g.map((c,i)=>'<div class="pop-comp-row"><span>'+c.name+'</span><span class="pop-track"><i style="width:'+(c[k]/max*100)+'%;background:'+popSeries[i]+'"></i></span><strong>'+m.val(c[k])+'</strong></div>').join('')+'</div>'}).join('')+'<div class="pop-conclusion">'+g.slice(1).map(c=>g[0].name+'は'+c.name+'の人口の約<strong>'+(g[0].p/c.p).toFixed(1)+'倍</strong>、人口密度は約<strong>'+(g[0].d/c.d).toFixed(1)+'倍</strong>。').join('<br>')+'</div>'+(popDensityNote(g.map(c=>c.id))?'<p class="caption">'+popDensityNote(g.map(c=>c.id))+'</p>':'');
}
function popDrawScatter(){
 const W=450,H=310,L=53,R=432,T=16,B=260,x=v=>L+(Math.log10(v)-Math.log10(500000))/(Math.log10(20000000)-Math.log10(500000))*(R-L),y=v=>B-(Math.log10(v)-Math.log10(50))/(Math.log10(10000)-Math.log10(50))*(B-T);
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="都道府県別人口と人口密度の散布図">';
 [50,100,300,1000,3000,10000].forEach(v=>{s+='<path d="M'+L+' '+y(v)+'H'+R+'" stroke="#d9e4dc"/><text x="'+(L-5)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" fill="#506a66">'+popNum(v)+'</text>'});
 [500000,1000000,3000000,10000000,20000000].forEach(v=>{s+='<path d="M'+x(v)+' '+T+'V'+B+'" stroke="#d9e4dc"/><text x="'+x(v)+'" y="'+(B+18)+'" text-anchor="middle" font-size="11" fill="#506a66">'+v/10000+'万</text>'});
 s+='<path d="M'+L+' '+T+'V'+B+'H'+R+'" stroke="#77928b" fill="none"/><text x="4" y="12" font-size="11" fill="#506a66">人/km²</text><text x="'+((L+R)/2)+'" y="302" text-anchor="middle" font-size="12" fill="#506a66">人口（人）</text>';
 s+=popData.map(c=>'<circle class="pop-scatter-point'+(c.id===popSelected?' sel':'')+'" data-scatter-pref="'+c.id+'" tabindex="0" role="button" aria-label="'+c.name+' 人口 '+popNum(c.p)+'人、人口密度 '+popNum(c.d)+'人/km²" cx="'+x(c.p)+'" cy="'+y(c.d)+'" r="5" fill="'+popColor(c,'d')+'"><title>'+c.name+'</title></circle>').join('');
 [13,27,1,37,31].forEach(id=>{const c=popById(id);s+='<text pointer-events="none" x="'+(x(c.p)+(id===13||id===27?-8:8))+'" y="'+(y(c.d)-7)+'" text-anchor="'+(id===13||id===27?'end':'start')+'" font-size="11" font-weight="700" fill="#254e4c">'+c.short+'</text>'});
 $('popScatter').innerHTML=s+'</svg>';
 document.querySelectorAll('[data-scatter-pref]').forEach(el=>{el.onclick=()=>popSelect(el.dataset.scatterPref);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();popSelect(el.dataset.scatterPref)}}});popSelect(popSelected)
}
const popQ=[
 ['2025年国勢調査で、最も人口が多い都道府県は？',[13,14,27,23],13,'東京都は約1,424万人。全国の1割以上を占めています。'],
 ['人口が最も少ない都道府県は？',[31,32,39,36],31,'鳥取県は523,073人です。'],
 ['最も人口密度が高い都道府県は？',[13,27,14,11],13,'東京都は6,471.4人/km²です。'],
 ['人口密度が最も低い都道府県は？',[1,3,5,39],1,'北海道は63.5人/km²。人口は多い方ですが、面積が広いことが重要です。人口密度は北方領土の面積を除いた公表値です。'],
 ['面積が最も小さい都道府県は？',[37,27,13,47],37,'香川県は1,876.83km²。大阪府よりもわずかに小さいです。'],
 ['人口が同じなら、人口密度が高くなるのは？',['面積の狭い地域','面積の広い地域','どちらも同じ'], '面積の狭い地域','人口密度は人口を面積で割った値なので、同じ人口なら狭い方が高くなります。'],
 ['人口2,000人、面積10km²の地域の人口密度は？',['20人/km²','200人/km²','2,000人/km²','20,000人/km²'],'200人/km²','2,000 ÷ 10 ＝ 200人/km²です。'],
 ['香川県と長野県を比べると、人口密度が高いのは？',[37,20],37,'香川県483.2人/km²、長野県144.1人/km²。長野県は人口が多いのに面積も広いため、密度は低くなります。'],
 ['北海道と東京都。面積が大きいのはどちら？',[1,13],1,'北海道の面積は約8.3万km²、東京都は約2,200km²です。'],
 ['人口密度の高い地域について必ず言えることは？',['1km²あたり平均人数が多い','どこでも同じ人数が住む','必ず人口が最も多い'],'1km²あたり平均人数が多い','人口密度は平均です。都道府県の中でも住民の分布は均一ではありません。'],
 ["人口が集まりやすい地形はどれ？",["平野・盆地","険しい山の尾根","海の上"],"平野・盆地","平らな土地は住宅や交通網を整えやすく、街が発達しやすい傾向があります。"],
 ["三大都市圏の中心となる都市の組み合わせは？",["東京・名古屋・大阪","札幌・仙台・福岡","広島・京都・神戸"],"東京・名古屋・大阪","それぞれの都市と周辺地域を合わせて三大都市圏と呼びます。"],
 ["東京圏に含まれる都県の組み合わせは？",["東京・神奈川・埼玉・千葉","東京・茨城・栃木・群馬","東京・愛知・大阪"],"東京・神奈川・埼玉・千葉","ここでは住民基本台帳人口移動報告の三大都市圏の定義を使っています。"],
 ["人口が狭い場所に集中し、混雑などの問題が起きる状態は？",["過密","過疎","少子化"],"過密","過密地域では交通混雑、住宅やごみなどに関する課題が生じる場合があります。"],
 ["人口の減少が進み、生活に必要なサービスを維持しにくくなる状態は？",["過疎","過密","都心回帰"],"過疎","人口密度だけでなく、人口の動きや地域サービスの維持にも注目します。"],
 ["都心に住む人が減り、郊外に住む人が増える現象は？",["ドーナツ化現象","都心回帰","高齢化"],"ドーナツ化現象","都市の中心部から周辺部へ居住地が広がる動きです。"],
 ["地方から都市に移り、再び出身地へ戻って暮らすのは？",["Uターン","Iターン","都心回帰"],"Uターン","出身地以外の地方への移住はIターンなどと呼ばれます。"],
 ["年齢別・男女別の人口構成を表すグラフは？",["人口ピラミッド","雨温図","人口密度地図"],"人口ピラミッド","人口の年齢構成を比べるためのグラフです。"],
 ["子どもの割合が小さく、底が細い人口ピラミッドの型は？",["つぼ型","富士山型","つりがね型"],"つぼ型","少子高齢化が進むと、若い年齢層の割合が小さくなることがあります。"],
 ["人口に占める高齢者の割合が高くなることを何という？",["高齢化","過疎","少子化"],"高齢化","少子化は生まれる子どもの数が減る傾向、高齢化は高齢者割合の上昇です。"]
];
let popQi=0,popScore=0,popAnswered=false;
function popQuiz(){popAnswered=false;$('popNext').hidden=true;$('popFeedback').textContent='';$('popQuizProgress').textContent= Math.min(popQi+1,popQ.length)+' / '+popQ.length+'問';
 if(popQi>=popQ.length){$('popQuestion').innerHTML='<h2>'+popScore+' / '+popQ.length+'問 正解</h2><p>地図とグラフを見直して、地域の違いを確かめよう。</p>';$('popAnswers').innerHTML='';return}
 const q=popQ[popQi],options=q[1].slice();
 // Deterministic rotate: answer position varies by question.
 options.push(...options.splice(0,popQi%options.length));
 $('popQuestion').innerHTML='<h3>'+q[0]+'</h3>';
 $('popAnswers').innerHTML=options.map((v,i)=>'<button data-pop-answer="'+i+'">'+(typeof v==='number'?popById(v).name:v)+'</button>').join('');
 document.querySelectorAll('[data-pop-answer]').forEach(b=>b.onclick=()=>{
 if(popAnswered)return;popAnswered=true;const ok=options[+b.dataset.popAnswer]===q[2];if(ok)popScore++;
 document.querySelectorAll('[data-pop-answer]').forEach(el=>{el.disabled=true;el.classList.toggle('correct',options[+el.dataset.popAnswer]===q[2]);el.classList.toggle('wrong',el===b&&!ok)});
 $('popFeedback').innerHTML='<strong>'+(ok?'正解！':'もう一度確かめよう。')+'</strong><p>'+q[3]+'</p>';$('popNext').hidden=false;
 });
}
const popMetroGroups=[{n:'東京圏',ids:[13,14,11,12],color:'#367e76'},{n:'名古屋圏',ids:[23,21,24],color:'#c5ab71'},{n:'大阪圏',ids:[27,28,26,29],color:'#849fa9'}];
function popMetroData(){
 const a=popMetroGroups.map(g=>({...g,p:g.ids.reduce((s,id)=>s+popById(id).p,0)}));
 const sum=a.reduce((s,g)=>s+g.p,0);
 return [...a,{n:'その他',ids:[],p:popData.reduce((s,c)=>s+c.p,0)-sum,color:'#dbe4db'}];
}
function popRenderMetro(){
 const a=popMetroData(),total=a.reduce((s,g)=>s+g.p,0),combined=a.slice(0,3).reduce((s,g)=>s+g.p,0);
 const pct=p=>(100*p/total).toFixed(1);
 let offset=0;
 const ring=a.map(g=>{const share=g.p/total*100,o=offset;offset+=share;return '<circle cx="110" cy="110" r="83" pathLength="100" fill="none" stroke="'+g.color+'" stroke-width="38" stroke-dasharray="'+share+' '+(100-share)+'" stroke-dashoffset="'+(-o)+'" transform="rotate(-90 110 110)"/>'}).join('');
 const chart='<svg viewBox="0 0 220 220" role="img" aria-label="三大都市圏の人口割合 '+pct(combined)+'%">'+ring+'<text x="110" y="87" text-anchor="middle" font-size="12" fill="#416861">三大都市圏</text><text x="110" y="120" text-anchor="middle" font-size="29" font-weight="bold" fill="#235953">'+pct(combined)+'%</text><text x="110" y="141" text-anchor="middle" font-size="11" fill="#416861">全国の人口に占める割合</text></svg>';
 $('popMetroChart').innerHTML='<div class="pop-metro-grid">'+chart+'<div class="pop-metro-legend">'+a.map(g=>'<div><i style="background:'+g.color+'"></i><span>'+g.n+'<small>'+popNum(g.p)+'人</small></span><b>'+pct(g.p)+'%</b></div>').join('')+'</div></div>';
}

function popInit(){
 $('popSelect').innerHTML=popOptions();['popA','popB','popC'].forEach((id,i)=>{$(id).innerHTML=popOptions(i===2);$(id).value=['13','1',''][i];$(id).onchange=popDrawCompare});
 $('popRegion').innerHTML='<option value="all">すべて</option>'+[...new Set(popData.map(c=>c.region))].map(r=>'<option>'+r+'</option>').join('');
 $('popRegion').value='all';$('popOrder').value='desc';
 $('popSelect').onchange=()=>popSelect($('popSelect').value);
 $('popRegion').onchange=()=>{popRankRegion=$('popRegion').value;popDrawRanks()};$('popOrder').onchange=()=>{popRankOrder=$('popOrder').value;popDrawRanks()};
 document.querySelectorAll('[data-mapmetric]').forEach(b=>b.onclick=()=>{popMapMode=b.dataset.mapmetric;popDrawMap()});
 document.querySelectorAll('[data-rankmetric]').forEach(b=>b.onclick=()=>{popRankMode=b.dataset.rankmetric;popDrawRanks()});
 document.querySelectorAll('[data-rankview]').forEach(b=>b.onclick=()=>{popRankView=b.dataset.rankview;popDrawRanks()});
 document.querySelectorAll('[data-pop-preset]').forEach(b=>b.onclick=()=>{const ids=b.dataset.popPreset.split(',');['popA','popB','popC'].forEach((id,i)=>$(id).value=ids[i]||'');popDrawCompare()});
 $('popNext').onclick=()=>{if(popAnswered){popQi++;popQuiz()}};$('popReset').onclick=()=>{popQi=0;popScore=0;popQuiz()};
 popDrawMap();popDrawRanks();popDrawCompare();popDrawScatter();popRenderMetro();popQuiz();
}


function popRenderStories(){
 $('popStoryGrid').innerHTML=popStories.map(s=>{
  const c=popById(s.primary),others=s.ids.map(popById);
  const data=[['人口',popNum(c.p),'人'],['面積',popNum(c.a),'km²'],['人口密度',popNum(c.d),'人/km²']];
  return '<article class="story-card pop-story-card" id="pop-story-'+s.id+'">'+s.art+'<div class="story-main"><h3>'+s.title+'</h3><p>'+s.body+'</p><div class="pop-story-data"><div class="pop-story-data-title">'+c.name+'のデータ</div>'+data.map(([k,v,u])=>'<div class="pop-story-value"><span>'+k+'</span><strong>'+v+'</strong><small>'+u+'</small></div>').join('')+'</div><p class="story-focus">'+s.focus+'</p><div class="story-actions"><a href="'+linkTo('#/population/distribution/map/'+s.primary)+'">地図で見る ›</a><a class="primary" href="'+linkTo('#/population/distribution/compare/'+s.ids.join(','))+'"> '+others.map(c=>c.short).join('・')+'を比較 ›</a></div></div></article>';
 }).join('');
}
function popStoryPreset(raw){
 const ids=String(raw||'').split(',').filter(x=>/^\d+$/.test(x)).map(Number);
 if(ids.length<2||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!popById(id)))return;
 ['popA','popB','popC'].forEach((id,i)=>$(id).value=ids[i]?String(ids[i]):'');
 popDrawCompare();
}


const munIds=Object.keys(munRaw).map(Number);
const munCities=Object.fromEntries(munIds.map(id=>[id,munRaw[id].map(([name,p])=>({name,p})).sort((a,b)=>b.p-a.p).map((c,i)=>({...c,id:i,rank:i+1}))]));
let munPref=26,munA=26,munB=8,munSelected=0;
const munPct=(n,total)=>(100*n/total).toFixed(1)+'%';
const munMan=n=>n>=10000?'約'+(n/10000).toFixed(n>=100000?0:1)+'万人':popNum(n)+'人';
const munPrefData=id=>popData.find(p=>p.id===+id);
function munStats(id){const rows=munCities[id];if(!rows)return null;const tokyo=+id===13,total=rows.reduce((s,r)=>s+r.p,0),capital=tokyo?{name:'東京23区',p:rows.filter(c=>c.name.endsWith('区')).reduce((n,c)=>n+c.p,0),rank:1}:rows.find(r=>r.name===munCapital[id]);const classRows=tokyo?[capital,...rows.filter(c=>!c.name.endsWith('区'))].sort((a,b)=>b.p-a.p):rows,first=classRows[0],top3=classRows.slice(0,3).reduce((s,r)=>s+r.p,0);return {rows,classRows,total,first,capital,top3,tokyo}}
function munIsCapital(s,c){return s.tokyo?c.name.endsWith('区'):c===s.capital}
function munLocation(s){return s.tokyo?'東京23区':'都道府県庁所在地'}
function munTop3(s){return s.tokyo?'上位3地域':'上位3市区町村'}
function munTokyoNote(s){return s.tokyo?'<p class="caption">※ 東京23区を類型判定・集中度では合算し、ツリーマップと個別ランキングでは区別に表示します。</p>':''}
function munOptions(all=true){return popOptions(false)}

const munTypes=[
 {id:'single',name:'一極集中型',color:'#29666a',rule:'最大都市が40%以上',desc:'最大の都市が県人口の4割以上を占める。'},
 {id:'quasi',name:'準一極集中型',color:'#4b787c',rule:'最大都市が30%以上40%未満、ただし二極集中型の条件を満たさない',desc:'一つの都市が大きな割合を占め、次の都市との差もある。'},
 {id:'dual',name:'二極集中型',color:'#9b703c',rule:'上位2都市の合計35%以上、かつ両方15%以上',desc:'2つの大きな都市に人口が集まる。'},
 {id:'multi',name:'多極型',color:'#697ca0',rule:'上位3都市の合計40%以上、または最大都市20%以上',desc:'いくつかの都市に人口が集まり、最大都市の割合は3割未満。'},
 {id:'spread',name:'分散型',color:'#5c8460',rule:'上記のいずれにも該当しない',desc:'人口が多くの自治体に分かれている。'}
];
function munClassify(s){
 const a=s.classRows[0].p/s.total,b=(s.classRows[1]?.p||0)/s.total,c=s.top3/s.total;
 const dual=a+b>=.35&&a>=.15&&b>=.15;
 return munTypes[a>=.4?0:a>=.3&&!dual?1:dual?2:c>=.4||a>=.2?3:4];
}
function munTypeBadge(s){const t=munClassify(s);return '<span class="mun-type-label" style="--type:'+t.color+'">'+t.name+'</span>'}
function munTypePanel(s){const t=munClassify(s);return '<div class="mun-type-panel" style="--type:'+t.color+'"><strong>'+t.name+'</strong><p>'+t.desc+'</p><p>最大都市 '+munPct(s.first.p,s.total)+'　上位2 '+munPct(s.classRows.slice(0,2).reduce((n,c)=>n+c.p,0),s.total)+'　上位3 '+munPct(s.top3,s.total)+'</p><p class="caption">アトラス独自の仮分類 · <a href="'+linkTo('#/population/municipalities/types')+'">判定基準を見る ›</a></p>'+munTokyoNote(s)+'</div>'}
const munGroupOrder={single:'最大都市の割合が高い順',quasi:'最大都市の割合が高い順',dual:'上位2都市の合計割合が高い順',multi:'上位3都市の合計割合が高い順',spread:'最大都市の割合が低い順'};
function munGroupScore(s,type){return (type==='dual'?s.classRows.slice(0,2).reduce((n,c)=>n+c.p,0):type==='multi'?s.top3:s.first.p)/s.total}
function munGroupIds(type){return munIds.filter(id=>munClassify(munStats(id)).id===type).sort((a,b)=>{const A=munStats(a),B=munStats(b);return (type==='spread'?1:-1)*(munGroupScore(A,type)-munGroupScore(B,type))||(type==='spread'?A.top3/A.total-B.top3/B.total:0)||a-b})}
const munStoryStats=id=>munStats(id);
const munStoryPct=(id,i=0)=>{const s=munStats(id);return munPct(s.classRows[i].p,s.total)};
const munStorySum=(id,n)=>{const s=munStats(id);return munPct(s.classRows.slice(0,n).reduce((sum,c)=>sum+c.p,0),s.total)};
const munStories=[
 {id:'kyoto-miyagi',title:'京都・宮城｜府県の人口の約半分が一つの街に',ids:[26,4],body:()=> '京都府では京都市が'+munStoryPct(26)+'、宮城県では仙台市が'+munStoryPct(4)+'を占める。どちらも一極集中型だ。国全体の人口ランキングでは見えにくい、府県の中での都市の存在感が分かる。残りの自治体を合わせた割合と、最大都市の割合を見比べてみよう。'},
 {id:'okayama-tottori',title:'岡山・鳥取｜二つの街が主役になる県',ids:[33,31],body:()=> '岡山市と倉敷市を合わせると岡山県の'+munStorySum(33,2)+'。鳥取県でも鳥取市と米子市に'+munStorySum(31,2)+'が集まる。県全体の人口は大きく違っても、割合で見ると似た形が浮かび上がる。'},
 {id:'ibaraki',title:'茨城｜つくばと水戸、人口は各地に分かれる',ids:[8,4],body:()=> '茨城県で最多のつくば市は'+munStoryPct(8)+'、県庁所在地の水戸市は'+munStoryPct(8,1)+'。どちらも県全体の1割に満たず、上位3市でも'+munStorySum(8,3)+'だ。一極集中型の宮城県と並べると、分散型の特徴がよく見える。'},
 {id:'shizuoka-gunma',title:'静岡・群馬｜県庁所在地が人口1位とは限らない',ids:[22,10],body:()=> '静岡県では浜松市が'+munStoryPct(22)+'、静岡市が'+munStoryPct(22,1)+'。群馬県でも高崎市が'+munStoryPct(10)+'、前橋市が'+munStoryPct(10,1)+'。県庁のある街と人口が最も多い街は同じとは限らない。地図で覚えた県庁所在地を、人口という別の視点から見直そう。'},
 {id:'kanagawa-saitama',title:'神奈川・埼玉｜東京の隣でも違う街の集まり方',ids:[14,11],body:()=> '東京に隣接する神奈川県と埼玉県。神奈川県では横浜市が'+munStoryPct(14)+'、川崎市が'+munStoryPct(14,1)+'を占め、2市を合わせると'+munStorySum(14,2)+'になる。一方、埼玉県で最も人口の多いさいたま市は'+munStoryPct(11)+'。川口市や川越市などにも人口が分かれる。どちらも首都圏にあるが、県内の都市の人口割合は対照的だ。'},
 {id:'fukushima-yamaguchi',title:'福島・山口｜三つの街に分かれる人口の中心',ids:[7,35],body:()=> '福島県の郡山市・いわき市・福島市はそれぞれ'+munStoryPct(7)+'、'+munStoryPct(7,1)+'、'+munStoryPct(7,2)+'。3市の人口割合が近く、合わせると'+munStorySum(7,3)+'になる。山口県も下関市・山口市・宇部市が'+munStoryPct(35)+'、'+munStoryPct(35,1)+'、'+munStoryPct(35,2)+'。ただし本アトラスの仮分類では、福島県は上位2市が合わせて'+munStorySum(7,2)+'で二極集中型、山口県は上位2市が'+munStorySum(35,2)+'で多極型。福島市の割合も上位2市に近く、類型だけでなく実際の割合を比べると分布の特徴が見えてくる。'}
];
function munStoryBar(id){const s=munStats(id),pref=munPrefData(id),rows=s.classRows.slice(0,3),rest=s.total-s.top3,colors=['#29666a','#a16c39','#697ca0','#dee8dc'],parts=[...rows,{name:'その他',p:rest}];return '<div class="mun-story-bar"><div class="mun-story-barhead"><strong>'+pref.name+'</strong>'+munTypeBadge(s)+'</div><div class="mun-story-track" aria-label="'+parts.map(c=>c.name+' '+munPct(c.p,s.total)).join('、')+'">'+parts.map((c,i)=>'<span style="width:'+100*c.p/s.total+'%;background:'+colors[i]+'"></span>').join('')+'</div><div class="mun-story-key">'+parts.map((c,i)=>'<span><i style="background:'+colors[i]+'"></i>'+c.name+' <b>'+munPct(c.p,s.total)+'</b></span>').join('')+'</div></div>'}
function munRenderStories(){$('munStories').innerHTML=munStories.map(s=>'<article class="mun-story-card" id="mun-story-'+s.id+'"><h3>'+s.title+'</h3><p>'+s.body()+'</p><figure>'+s.ids.map(munStoryBar).join('')+'<figcaption>各都道府県の人口を100%として比較</figcaption></figure><div class="mun-story-links">'+s.ids.map(id=>'<a href="'+linkTo('#/population/municipalities/tree/'+id)+'">'+munPrefData(id).name+'を見る ›</a>').join('')+'<a href="'+linkTo('#/population/municipalities/compare/'+s.ids.join(','))+'">2県を比較する ›</a></div></article>').join('')}

function munRules(){
 const ids=['single','dual','quasi','multi','spread'];
 const notes={single:'1位が40%以上',dual:'1位・2位がそれぞれ15%以上、かつ合計35%以上',quasi:'1位が30%以上（前の条件に該当しない場合）',multi:'1〜3位の合計が40%以上、または1位が20%以上',spread:'いずれにも該当しない'};
 return '<details class="mun-rules" open><summary>5類型の判定基準</summary><p>県の人口を100%として、人口の多い市区町村の割合を求めます。県庁所在地かどうかではなく、人口順位で判定します。</p><table class="mun-rule-table"><thead><tr><th scope="col">判定順</th><th scope="col">条件（上から順に確認）</th></tr></thead><tbody>'+ids.map((id,i)=>{const t=munTypes.find(t=>t.id===id);return '<tr><th scope="row">'+(i+1)+'. <span class="mun-type-label" style="--type:'+t.color+'">'+t.name+'</span></th><td>'+notes[id]+'</td></tr>'}).join('')+'</tbody></table><p class="caption">最初に当てはまる類型で判定します。東京23区は合算。境界の数値は学習用の目安で、公的な区分ではありません。</p></details>';
}
function munRenderTypes(){
 const shape=c=>{const st=munStats(c.id),t=st?munClassify(st):null;return '<path data-mun-pref="'+c.id+'" tabindex="0" role="button" aria-label="'+c.name+' '+(t?t.name:'未収録')+'" fill="'+(t?t.color:'#d9ded9')+'" d="'+popPaths[c.id]+'"><title>'+c.name+'：'+(t?t.name:'未収録')+'</title></path>'};
 const map='<svg class="mun-type-map" viewBox="0 0 500 408" role="group" aria-label="都道府県別人口分布類型"><defs><clipPath id="munMapInset"><rect x="10" y="8" width="155" height="127" rx="4"/></clipPath></defs><rect width="500" height="408" fill="#eaf1ed"/>'+popData.filter(c=>c.id!==47).map(shape).join('')+'<rect x="10" y="8" width="155" height="127" rx="4" fill="#e6efeb" stroke="#adcbc1"/><g clip-path="url(#munMapInset)">'+shape(munPrefData(47))+'</g><text x="20" y="25" font-size="12" fill="#4e7771">沖縄（別枠）</text></svg>';
 const legend='<div class="mun-legend">'+munTypes.map(t=>'<span><i style="background:'+t.color+'"></i>'+t.name+'</span>').join('')+'</div>';
 const types='<div class="mun-type-list">'+munTypes.map(t=>{const ids=munGroupIds(t.id);return '<div><span class="mun-type-label" style="--type:'+t.color+'">'+t.name+'</span> '+ids.length+'都道府県<p class="caption">'+t.rule+'<br>'+munGroupOrder[t.id]+'</p>'+(ids.length?'<div class="mun-group-items">'+ids.map(id=>'<a class="mun-group-item" href="'+linkTo('#/population/municipalities/tree/'+id)+'"><span>'+munPrefData(id).name+'</span><b>'+ (100*munGroupScore(munStats(id),t.id)).toFixed(1)+'% ›</b></a>').join('')+'</div>':'<span class="caption">該当なし</span>')+'</div>'}).join('')+'</div>';

 const rank=munIds.slice().sort((a,b)=>munStats(b).capital.p/munStats(b).total-munStats(a).capital.p/munStats(a).total);
 const table='<h3>都道府県庁所在地への人口集中度</h3><p class="caption">47都道府県。東京は23区合計。県庁所在地が人口1位でない県には★を表示。</p><table class="mun-type-table"><thead><tr><th>所在地・地域</th><th>都道府県内割合</th><th>人口順位</th></tr></thead><tbody>'+rank.map(id=>{const s=munStats(id);return '<tr><td><a href="'+linkTo('#/population/municipalities/tree/'+id)+'">'+s.capital.name+'</a>（'+munPrefData(id).short+'）'+(s.first!==s.capital?' ★':'')+'</td><td>'+munPct(s.capital.p,s.total)+'</td><td>'+s.capital.rank+'位</td></tr>'}).join('')+'</tbody></table>';
 $('munTypes').innerHTML=legend+map+munRules()+types+table;
 document.querySelectorAll('[data-mun-pref]').forEach(g=>{const act=()=>{location.href=linkTo('#/population/municipalities/tree/'+g.dataset.munPref)};g.onclick=act;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}}});
}
// Cell labels choose the largest fitting one- or multi-line layout. A fixed 100% area scale is retained.
function munLabel(name,w,h){
 const chars=Array.from(name),limit=16,maxLines=Math.min(3,chars.length);let best=null;
 for(let n=1;n<=maxLines;n++){
  const size=Math.ceil(chars.length/n),lines=[];
  for(let i=0;i<chars.length;i+=size)lines.push(chars.slice(i,i+size).join(''));
  if(name==='つくばみらい市'&&n===2){lines.splice(0,lines.length,'つくば','みらい市')}
  const fs=Math.min(limit,(w-4)/Math.max(...lines.map(x=>Array.from(x).length))*0.98,(h-4)/(lines.length*1.13));
  if(fs>=9&&(!best||fs>best.fs+.5))best={fs,lines};
 }
 return best;
}

function munSVG(id,interactive=false,selected=0){
 const s=munStats(id);if(!s)return '';const W=360,H=interactive?520:400;
 return '<svg class="mun-tree" viewBox="0 0 '+W+' '+H+'" role="'+(interactive?'group':'img')+'" aria-label="'+munPrefData(id).name+'の市区町村別人口割合">'+popTreeLayout(s.rows,W,H).map(({c,x,y,w,h})=>{
 const cap=munIsCapital(s,c),fill=cap?'#a87b40':c.rank<=3?'#32736e':c.rank<=10?'#96bba5':(c.rank%2?'#c4dbca':'#dfebda'),fg=cap||c.rank<=3?'#fff':'#173f3d';
 const label=munLabel(c.name,w,h),second=label&&label.lines.length===1&&w>=52&&h>=38;
 const name=label?'<text aria-label="'+c.name+'" x="'+(x+w/2)+'" text-anchor="middle" fill="'+fg+'" font-size="'+label.fs.toFixed(2)+'">'+label.lines.map((line,i)=>'<tspan x="'+(x+w/2)+'" y="'+(y+h/2+(i-(label.lines.length-1)/2)*label.fs*1.13+(second?-6:0))+'" dominant-baseline="middle">'+line+'</tspan>').join('')+'</text>':'';
 return '<g '+(interactive?'data-mun-city="'+c.id+'" tabindex="0" role="button" aria-pressed="'+(selected===c.id)+'" aria-label="'+c.name+' '+popNum(c.p)+'人" class="'+(selected===c.id?'is-selected':'')+'"':'')+'><title>'+c.name+' '+popNum(c.p)+'人（'+munPct(c.p,s.total)+'）</title><rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+fill+'" stroke="#fffdf7" stroke-width="1"/>'+name+(second?'<text x="'+(x+w/2)+'" y="'+(y+h/2+11)+'" text-anchor="middle" dominant-baseline="middle" font-size="'+Math.min(11,w/6)+'" fill="'+fg+'">'+munPct(c.p,s.total)+'</text>':'')+'</g>'
 }).join('')+'</svg>'
}
const munLegend='<div class="mun-legend"><span><i style="background:#a87b40"></i>都道府県庁所在地（東京23区）</span><span><i style="background:#32736e"></i>人口上位3</span><span><i style="background:#96bba5"></i>4〜10位</span><span><i style="background:#c4dbca"></i>11位以下</span></div>';
function munInsight(s){if(s.tokyo)return '東京23区には都人口の'+munPct(s.capital.p,s.total)+'が暮らしています。各区の中では'+s.rows[0].name+'が最多です。';return s.first===s.capital?s.capital.name+'には県人口の'+munPct(s.capital.p,s.total)+'が暮らしています。上位3市町村で'+munPct(s.top3,s.total)+'を占めます。': '県庁所在地は'+s.capital.name+'（'+s.capital.rank+'位）ですが、最も人口が多いのは'+s.first.name+'です。上位3市町村で'+munPct(s.top3,s.total)+'を占めます。'}
function munDetail(n){const s=munStats(munPref);if(!s)return;const c=s.rows[n]||s.rows[0];munSelected=c.id;$('munCity').value=String(c.id);$('munCityDetail').innerHTML='<strong>'+c.name+'</strong> <span class="caption">'+c.rank+'位'+(munIsCapital(s,c)?(s.tokyo?'・特別区':'・都道府県庁所在地'):'')+'</span><div>'+popNum(c.p)+'人　県内の'+munPct(c.p,s.total)+'</div>';document.querySelectorAll('[data-mun-city]').forEach(g=>{const active=+g.dataset.munCity===c.id;g.classList.toggle('is-selected',active);g.setAttribute('aria-pressed',String(active))})}
function munRenderMain(){const s=munStats(munPref);$('munPref').value=String(munPref);if(!s){$('munMain').innerHTML='<div class="mun-pending"><h3>'+munPrefData(munPref).name+'</h3><p>市区町村データは未収録です。別の都道府県を選んでください。</p></div>';return}
 $('munMain').innerHTML='<div class="mun-kpis"><div><small>総人口</small><strong>'+munMan(s.total)+'</strong><span>'+s.rows.length+'市区町村</span></div><div><small>'+munLocation(s)+'の割合</small><strong>'+munPct(s.capital.p,s.total)+'</strong><span>'+s.capital.name+'</span></div><div><small>'+munTop3(s)+'</small><strong>'+munPct(s.top3,s.total)+'</strong><span>人口の割合</span></div></div>'+munTypePanel(s)+'<h3>'+munPrefData(munPref).name+'の人口ツリーマップ</h3><p class="caption">面積が大きいほど人口が多い。四角形をタップすると詳細が表示されます。</p>'+munLegend+munSVG(munPref,true,munSelected)+'<p class="caption">小さな区画はラベルが省略される場合があります。市区町村選択またはランキングで確認できます。</p><div class="mun-insight">'+munInsight(s)+'</div><label>市区町村を選ぶ<select class="select" id="munCity">'+s.rows.map(c=>'<option value="'+c.id+'">'+c.rank+'位 '+c.name+'</option>').join('')+'</select></label><div id="munCityDetail" class="mun-detail" aria-live="polite"></div><details><summary>全'+s.rows.length+'市区町村の人口ランキング</summary><table class="mun-table"><thead><tr><th>順位</th><th>市区町村</th><th>人口（人）</th><th>割合</th></tr></thead><tbody>'+s.rows.map(c=>'<tr class="'+(munIsCapital(s,c)?'mun-cap':'')+'"><td>'+c.rank+'</td><td>'+c.name+(munIsCapital(s,c)?' ★':'')+'</td><td>'+popNum(c.p)+'</td><td>'+munPct(c.p,s.total)+'</td></tr>').join('')+'</tbody></table></details>';
 $('munCity').onchange=()=>munDetail(+$('munCity').value);document.querySelectorAll('[data-mun-city]').forEach(g=>{g.onclick=()=>munDetail(+g.dataset.munCity);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();munDetail(+g.dataset.munCity)}}});munDetail(munSelected)}
function munRenderCompare(){const a=munStats(munA),b=munStats(munB);$('munA').value=String(munA);$('munB').value=String(munB);if(!a||!b)return;const both=[[munA,a],[munB,b]];const bar=(label,get)=>'<h4>'+label+'</h4>'+both.map(([id,s])=>'<div class="mun-share"><strong>'+munPrefData(id).name+'　'+munPct(get(s),s.total)+'</strong><div class="mun-share-track"><span style="width:'+(get(s)/s.total*100)+'%"></span></div></div>').join('');$('munCompare').innerHTML='<p class="caption">それぞれの県人口を100%とした比較です。県の総人口が違っても、四角形全体は同じ大きさです。</p>'+munLegend+'<div class="mun-compare-grid">'+both.map(([id,s])=>'<div><h4>'+munPrefData(id).name+'</h4>'+munTypeBadge(s)+'<p class="caption">'+munMan(s.total)+'</p>'+munSVG(id)+'<p class="caption">最多：'+s.first.name+' '+munPct(s.first.p,s.total)+'</p><a href="'+linkTo('#/population/municipalities/tree/'+id)+'">詳細を見る ›</a></div>').join('')+'</div>'+((a.tokyo||b.tokyo)?munTokyoNote(a.tokyo?a:b):'')+'<div class="mun-insight">都道府県庁所在地（東京は23区）の人口割合は'+(Math.abs(a.capital.p/a.total-b.capital.p/b.total)*100).toFixed(1)+'ポイントの差があります。人口上位3地域の割合も比べてみましょう。</div>'+bar('都道府県庁所在地の人口割合',s=>s.capital.p)+bar('上位3地域の人口割合',s=>s.top3)}
function munRoute(bits){const compare=bits[2]==='compare',types=bits[2]==='types',stories=bits[2]==='stories';['home','climateHome','contentRoute','sources','popHome','popPage'].forEach(id=>$(id).hidden=true);$('munPage').hidden=false;$('munTreePane').hidden=compare||types||stories;$('munStoriesPane').hidden=!stories;$('munComparePane').hidden=!compare;$('munTypesPane').hidden=!types;$('header').classList.toggle('compact',true);$('headerSub').textContent='人口・都市編';$('breadcrumb').hidden=false;$('breadcrumb').classList.toggle('content-crumb',true);$('breadcrumb').innerHTML='<a href="'+linkTo('#/')+'">アトラス</a><span>›</span><a href="'+linkTo('#/population')+'">人口・都市編</a><span>›</span><span>市区町村の人口分布</span>';document.title='市区町村から見る人口分布｜日本地理アトラス';document.querySelectorAll('[data-mun-tab]').forEach(a=>{if(a.dataset.munTab===(stories?'stories':types?'types':compare?'compare':'tree'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(stories)munRenderStories();else if(types)munRenderTypes();else if(compare){const pair=(bits[3]||'').split(',').map(Number);if(pair.length===2&&pair.every(id=>munPrefData(id))&&pair[0]!==pair[1])[munA,munB]=pair;munRenderCompare()}else{if(munPrefData(bits[3])){munPref=+bits[3];munSelected=Number(bits[4])||0}munRenderMain()}munRelated(stories?'stories':types?'types':compare?'compare':'tree');window.scrollTo(0,0);if(stories&&munStories.some(s=>s.id===bits[3]))$('mun-story-'+bits[3])?.scrollIntoView?.({block:'start'})}
function munInit(){$('munPref').innerHTML=munOptions();['munA','munB'].forEach(id=>$(id).innerHTML=munOptions(false));$('munPref').onchange=()=>{munPref=+$('munPref').value;munSelected=0;location.hash='#/population/municipalities/tree/'+munPref};$('munA').onchange=()=>{munA=+$('munA').value;munRenderCompare()};$('munB').onchange=()=>{munB=+$('munB').value;munRenderCompare()};document.querySelectorAll('[data-mun-pair]').forEach(b=>b.onclick=()=>{[munA,munB]=b.dataset.munPair.split(',').map(Number);munRenderCompare()})}

function populationRoute(bits){
 const isHome=bits[1]!=='distribution',tab=['read','map','rank','compare','scatter','quiz'].includes(bits[2])?bits[2]:'map';
 $('home').hidden=true;$('climateHome').hidden=true;$('contentRoute').hidden=true;$('sources').hidden=true;$('popHome').hidden=!isHome;$('popPage').hidden=isHome;
 $('header').classList.toggle('compact',true);$('headerSub').textContent='人口・都市編';$('breadcrumb').hidden=false;$('breadcrumb').classList.toggle('content-crumb',!isHome);
 $('breadcrumb').innerHTML='<a href="'+linkTo('#/')+'">アトラス</a><span>›</span>'+(isHome?'<span>人口・都市編</span>':'<a href="'+linkTo('#/population')+'">人口・都市編</a><span>›</span><span>人口と人口密度</span>');
 document.title=(isHome?'人口・都市編':'47都道府県の人口と人口密度')+'｜日本地理アトラス';
 const ids={read:'popReadPane',map:'popMapPane',rank:'popRankPane',compare:'popComparePane',scatter:'popScatterPane',quiz:'popQuizPane'};
 Object.entries(ids).forEach(([k,id])=>$(id).hidden=k!==tab);
 document.querySelectorAll('[data-pop-tab]').forEach(a=>{if(a.dataset.popTab===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(tab==='map'&&popById(bits[3]))popSelect(bits[3]);
 if(tab==='compare'&&bits[3])popStoryPreset(bits[3]);
 if(tab==='read')popRenderStories();
 window.scrollTo(0,0);
 if(tab==='map'&&bits[3]==='learn')$('popLearning')?.scrollIntoView?.({block:'start'});
 if(tab==='read'&&popStories.some(s=>s.id===bits[3]))$('pop-story-'+bits[3])?.scrollIntoView?.({block:'start'});
}


let mergePref=15,mergeA=15,mergeB=27,mergeYear=2025,mergeOrder='rate',mergeTreePref=15;
const mergeYears=mergeData.years,mergeNum=n=>n.toLocaleString('ja-JP'),mergeCount=(id,y)=>id?mergeData.counts[y][id-1]:mergeData.counts[y].reduce((a,b)=>a+b,0),mergeDrop=(id,y=2025)=>mergeCount(id,1999)-mergeCount(id,y),mergeRate=(id,y=2025)=>100*mergeDrop(id,y)/mergeCount(id,1999),mergePct=n=>n.toFixed(1)+'%',mergeName=id=>id?popData.find(c=>c.id===id).name:'全国';
const mergeDate=y=>y===2000||y===2025?y+'年10月1日':y+'年3月31日';
function mergeSelect(id,val){return '<select id="'+id+'" class="select">'+popData.map(c=>'<option value="'+c.id+'" '+(c.id===val?'selected':'')+'>'+c.name+'</option>').join('')+'</select>'}
function mergeStats(id,y=2025){return '<div class="merge-stats"><span>1999年<strong>'+mergeNum(mergeCount(id,1999))+'</strong></span><span>'+y+'年<strong>'+mergeNum(mergeCount(id,y))+'</strong></span><span>純減率<strong>'+mergePct(mergeRate(id,y))+'</strong></span></div>'}
function mergeChart(ids,relative=false){const W=360,H=215,L=39,R=12,T=18,B=33,iw=W-L-R,ih=H-T-B,max=relative?105:Math.ceil(Math.max(...ids.map(id=>mergeCount(id,1999)))/ (ids[0]===0?1000:50))*(ids[0]===0?1000:50),x=y=>L+(y-1999)/26*iw,y=v=>T+ih-v/max*ih,colors=['#29666a','#a87b40'];let z='<svg class="merge-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="市町村数の推移グラフ">';for(let i=0;i<=4;i++){let v=max*i/4;z+='<path d="M'+L+' '+y(v)+'H'+(W-R)+'" stroke="#dbe3d8"/><text x="'+(L-5)+'" y="'+(y(v)+3)+'" text-anchor="end" font-size="9" fill="#576f65">'+Math.round(v)+(relative?'%':'')+'</text>'}for(const yr of [1999,2005,2010,2015,2025])z+='<text x="'+x(yr)+'" y="'+(H-12)+'" font-size="9" text-anchor="middle" fill="#576f65">'+yr+'</text>';z+='<rect x="'+x(1999)+'" y="'+T+'" width="'+(x(2010)-x(1999))+'" height="'+ih+'" fill="#a87b40" opacity=".07"/>';ids.forEach((id,i)=>{let points=mergeYears.map(yr=>[x(yr),y(relative?100*mergeCount(id,yr)/mergeCount(id,1999):mergeCount(id,yr))]);z+='<polyline points="'+points.slice(0,-1).map(a=>a.join(',')).join(' ')+'" stroke="'+colors[i]+'" fill="none" stroke-width="2.5" stroke-linejoin="round"/><path d="M'+points.at(-2).join(' ')+'L'+points.at(-1).join(' ')+'" stroke="'+colors[i]+'" stroke-width="2" stroke-dasharray="4 4" fill="none"/>'+points.map((a,j)=>'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="2.8" fill="'+colors[i]+'"><title>'+mergeDate(mergeYears[j])+'：'+mergeCount(id,mergeYears[j])+'市町村</title></circle>').join('')});return z+'</svg><div class="merge-legend">'+ids.map((id,i)=>'<span><i style="background:'+colors[i]+'"></i>'+mergeName(id)+'</span>').join('')+'<span>破線：観測点の間隔が長い区間</span></div>'}
function mergeOverview(){let a=mergeCount(0,1999),b=mergeCount(0,2025);return '<div class="card"><div class="merge-hero"><h3>市町村の数は約半分に</h3><div class="merge-big"><div><small>1999年3月</small><strong>'+mergeNum(a)+'</strong>市町村</div><div class="merge-arrow">→</div><div><small>2025年10月</small><strong>'+mergeNum(b)+'</strong>市町村</div></div><div class="merge-stats"><span>減少数<strong>'+mergeNum(a-b)+'</strong></span><span>純減率<strong>'+mergePct(100*(a-b)/a)+'</strong></span></div></div><h3>合併が集中した時期</h3>'+mergeChart([0])+'<p>2005年3月から2006年3月までの1年間で、全国の市町村数は700減少しました。平成の大合併によって、市町村の数が大きく減った時期です。</p><div class="merge-callout"><strong>なぜ合併したの？</strong><p>人口減少や行政サービスの広域化などを背景に、複数の市町村が一つの自治体になる動きが進みました。合併した地域だけでなく、自治体の規模や地域の事情にも目を向けましょう。</p></div><h3>市町村の内訳</h3>'+'<p class="caption">全ての年を1999年の3,232市町村と同じ尺度で比較します。</p><div class="merge-total-scale"><span>0</span><span>1,616</span><span>3,232市町村</span></div>'+[1999,2005,2006,2010,2013,2025].map(yr=>{let total=mergeCount(0,yr),city=mergeData.cities[yr];return '<div class="merge-stack-row"><div class="merge-stack-label"><strong>'+yr+'年　計 '+mergeNum(total)+'</strong><span>市 '+mergeNum(city)+' ／ 町・村 '+mergeNum(total-city)+'</span></div><div class="merge-stack-track" role="img" aria-label="'+yr+'年、'+mergeNum(total)+'市町村"><span style="background:#29666a;width:'+100*city/a+'%"></span><span style="background:#a7c5ae;width:'+100*(total-city)/a+'%"></span></div></div>'}).join('')+'<div class="merge-legend"><span><i style="background:#29666a"></i>市</span><span><i style="background:#a7c5ae"></i>町・村</span></div><details><summary>市町村数のデータを見る</summary><ul class="merge-small-list">'+mergeYears.map(yr=>'<li><span>'+mergeDate(yr)+'</span><strong>'+mergeNum(mergeCount(0,yr))+'</strong></li>').join('')+'</ul></details></div>'}
const mergeColors=['#e6eee4','#c2d8c8','#8db8a5','#548c80','#245a5c'];
function mergeColor(rate){return mergeColors[rate<10?0:rate<30?1:rate<50?2:rate<70?3:4]}
function mergeMap(){const shape=c=>'<path class="'+(c.id===mergePref?'selected':'')+'" tabindex="0" role="button" data-merge-pref="'+c.id+'" aria-label="'+c.name+' '+mergePct(mergeRate(c.id,mergeYear))+'" fill="'+mergeColor(mergeRate(c.id,mergeYear))+'" d="'+popPaths[c.id]+'"><title>'+c.name+'：'+mergeCount(c.id,mergeYear)+'市町村</title></path>';return '<div class="card" id="mergeMapTop"><h3>市町村数はどれだけ減った？</h3><p class="caption">1999年3月を基準にした市町村数の純減率。年代を動かし、都道府県をタップして比較。</p><div class="merge-year"><input type="range" id="mergeYear" min="0" max="'+(mergeYears.length-1)+'" value="'+mergeYears.indexOf(mergeYear)+'" aria-label="年代"><strong>'+mergeDate(mergeYear)+'</strong></div><p class="caption">全国 '+mergeNum(mergeCount(0,mergeYear))+'市町村</p><svg class="merge-map" viewBox="0 0 500 408" role="group" aria-label="都道府県別市町村数純減率"><rect width="500" height="408" fill="#eaf1ed"/>'+popData.filter(c=>c.id!==47).map(shape).join('')+'<rect x="10" y="8" width="155" height="127" fill="#e6efeb" stroke="#adcbc1" rx="4"/>'+shape(popData.find(c=>c.id===47))+'<text x="20" y="25" font-size="12" fill="#4e7771">沖縄（別枠）</text></svg><div class="merge-legend">'+['10%未満','10〜30%未満','30〜50%未満','50〜70%未満','70%以上'].map((v,i)=>'<span><i style="background:'+mergeColors[i]+'"></i>'+v+'</span>').join('')+'</div><label>都道府県を選ぶ'+mergeSelect('mergePref',mergePref)+'</label><h3>'+mergeName(mergePref)+'</h3>'+mergeStats(mergePref,mergeYear)+mergeChart([mergePref])+'<a href="'+linkTo('#/population/mergers/tree/'+mergePref)+'">合併前後の人口分布を見る ›</a></div>'}
function mergeRank(){let rows=popData.slice().sort((a,b)=>mergeOrder==='rate'?mergeRate(b.id)-mergeRate(a.id):mergeDrop(b.id)-mergeDrop(a.id)),max=mergeOrder==='rate'?100:Math.max(...rows.map(c=>mergeDrop(c.id)));return '<div class="card"><h3>47都道府県の市町村数の減少</h3><div class="merge-controls"><label>指標<select id="mergeOrder" class="select"><option value="rate" '+(mergeOrder==='rate'?'selected':'')+'>純減率</option><option value="count" '+(mergeOrder==='count'?'selected':'')+'>減少数</option></select></label></div><p class="caption">1999年3月31日 → 2025年10月1日。市町村数の純減であり、合併件数ではありません。県名から都道府県別、比較ボタンから2県比較へ移動できます。</p>'+rows.map((c,i)=>{let val=mergeOrder==='rate'?mergeRate(c.id):mergeDrop(c.id);return '<div class="merge-rank '+(i<3?'top':i<10?'mid':'')+'"><b>'+(i+1)+'</b><div class="merge-rank-name"><a href="'+linkTo('#/population/mergers/map/'+c.id)+'">'+c.name+'</a><button class="merge-choose" data-merge-choose="'+c.id+'" aria-label="'+c.name+'を比較に追加">比較</button></div><div><div class="merge-track"><b style="width:'+100*val/max+'%"></b></div><span class="caption">'+mergeCount(c.id,1999)+' → '+mergeCount(c.id,2025)+'</span></div><strong>'+(mergeOrder==='rate'?mergePct(val):mergeNum(val))+'</strong></div>'}).join('')+'</div>'}
function mergeCompare(){return '<div class="card"><h3>2つの都道府県を比べる</h3><div class="merge-preset"><button data-merge-pair="15,27">新潟 × 大阪</button><button data-merge-pair="1,38">北海道 × 愛媛</button><button data-merge-pair="34,13">広島 × 東京</button></div><div class="merge-controls"><label>都道府県 A'+mergeSelect('mergeA',mergeA)+'</label><label>都道府県 B'+mergeSelect('mergeB',mergeB)+'</label></div><div class="merge-compare-grid">'+[mergeA,mergeB].map(id=>'<div><h4>'+mergeName(id)+'</h4>'+mergeStats(id)+'</div>').join('')+'</div><h3>市町村数の推移</h3>'+mergeMeasureNav()+mergeChart([mergeA,mergeB],mergeRelative)+'<p>'+(mergeRelative?'初めの市町村数が違っても、減り方を同じ基準で比較できます。':'市町村数そのものを同じ尺度で比較します。')+'</p><div class="merge-compare-grid">'+[mergeA,mergeB].map(id=>'<a href="'+linkTo('#/population/mergers/tree/'+id)+'">'+mergeName(id)+'の人口分布 ›</a>').join('')+'</div></div>'}
function mergeTreeSvg(rows,era){const total=rows.reduce((n,c)=>n+c[1],0),sorted=rows.map((c,i)=>({name:c[0],p:c[1],id:i,rank:i+1})).sort((a,b)=>b.p-a.p);sorted.forEach((c,i)=>c.rank=i+1);return '<svg class="merge-tree" viewBox="0 0 360 390" role="group" aria-label="'+era+'年区分の人口分布">'+popTreeLayout(sorted.filter(c=>c.p>0),360,390).map(({c,x,y,w,h})=>{let dark=c.rank<=3,fill=dark?'#32736e':c.rank<=10?'#96bba5':c.rank%2?'#c4dbca':'#dfebda',fg=dark?'#fff':'#173f3d',show=w>=c.name.length*6+2&&h>=13,second=show&&w>=44&&h>=35,fs=Math.min(14,Math.max(7,w/(c.name.length+.6)));return '<g tabindex="0" role="button" data-mtree="'+era+','+c.id+'" aria-label="'+c.name+' '+mergeNum(c.p)+'人"><title>'+c.name+' '+mergeNum(c.p)+'人</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#fffdf7" stroke-width=".8"/>'+(show?'<text x="'+(x+w/2)+'" y="'+(y+h/2-(second?5:0))+'" text-anchor="middle" dominant-baseline="middle" font-size="'+fs+'" fill="'+fg+'">'+c.name+'</text>':'')+(second?'<text x="'+(x+w/2)+'" y="'+(y+h/2+10)+'" text-anchor="middle" font-size="10" fill="'+fg+'">'+mergePct(100*c.p/total)+'</text>':'')+'</g>'}).join('')+'</svg>'}
function mergeTree(){let old=mergeData.old[mergeTreePref],now=munRaw[mergeTreePref],name=mergeName(mergeTreePref);return '<div class="card"><h3>合併前後で人口の見え方は変わる？</h3><div class="merge-hero"><strong>同じ2025年人口を、異なる市町村区分で見る</strong><p>左（上）は2000年10月の区分、右（下）は2025年10月の区分。人口移動の比較ではなく、自治体の境界や集計単位の変化を見ます。</p></div><label>都道府県を選ぶ'+mergeSelect('mergeTreePref',mergeTreePref)+'</label><h3>'+name+'</h3><div class="merge-tree-grid">'+[[2000,old],[2025,now]].map(([yr,rows])=>'<div><h4>'+yr+'年の区分</h4><p class="caption">'+rows.length+'市区町村・'+mergeNum(rows.reduce((n,r)=>n+r[1],0))+'人</p>'+mergeTreeSvg(rows,yr)+'<div class="merge-tree-info" id="mergeTreeInfo'+yr+'">四角形をタップすると人口と割合が表示されます。</div><details><summary>全市区町村の人口</summary><ul class="merge-small-list">'+rows.slice().sort((a,b)=>b[1]-a[1]).map(c=>'<li><span>'+c[0]+'</span><b>'+mergeNum(c[1])+'人</b></li>').join('')+'</ul></details></div>').join('')+'</div><p class="caption">面積は各時点の区分における2025年人口に比例。東京23区は個別表示。長野県・岐阜県は県境変更により合計人口が異なります。</p><a href="'+linkTo('#/population/municipalities/tree/'+mergeTreePref)+'">現在の人口分布の類型を見る ›</a></div>'}
const mergeCases=[{title:'佐渡島 ― 10市町村が一つに',date:'2004年3月1日',names:['両津市','相川町','佐和田町','金井町','新穂村','畑野町','真野町','小木町','羽茂町','赤泊村'],to:'佐渡市',pref:15,body:'佐渡島では、島内の10市町村が一つの佐渡市になりました。島という地理的なまとまりと自治体の範囲が重なる例です。'},{title:'さいたま ― 県庁所在地の誕生',date:'2001年5月1日・2005年4月1日',names:['浦和市','大宮市','与野市'],to:'さいたま市',extra:'岩槻市',pref:11,body:'浦和・大宮・与野の3市が合併し、さいたま市が誕生。2003年に政令指定都市となり、2005年には岩槻市が加わりました。'},{title:'浜松 ― 海から山へ広がる市',date:'2005年7月1日',names:['浜松市','浜北市','天竜市','舞阪町','雄踏町','細江町','引佐町','三ヶ日町','春野町','佐久間町','水窪町','龍山村'],to:'浜松市',pref:22,body:'遠州灘の海岸や浜名湖周辺から天竜川上流の山間部まで、12市町村が合併しました。一つの市の中に多様な地形が含まれるようになった例です。'}];
function mergeFlow(c){let h=Math.max(150,c.names.length*23+30),mid=h/2,x=c.extra?190:253;return '<svg class="merge-flow" viewBox="0 0 360 '+h+'" role="img" aria-label="'+c.names.join('、')+'から'+c.to+'へ">'+c.names.map((n,i)=>{let yy=18+i*23;return '<path d="M108 '+yy+' C145 '+yy+' 150 '+mid+' '+x+' '+mid+'" fill="none" stroke="#8ca99b" stroke-width="1.5"/><rect x="12" y="'+(yy-10)+'" width="96" height="20" rx="3" fill="#dce8da"/><text x="60" y="'+(yy+4)+'" font-size="11" text-anchor="middle" fill="#24565a">'+n+'</text>'}).join('')+'<rect x="'+x+'" y="'+(mid-16)+'" width="'+(c.extra?76:96)+'" height="32" rx="4" fill="#29666a"/><text x="'+(x+(c.extra?38:48))+'" y="'+(mid+4)+'" fill="white" font-size="11" text-anchor="middle">'+c.to+'</text>'+(c.extra?'<path d="M266 '+mid+'H280 M266 '+(mid+55)+'Q280 '+(mid+55)+' 280 '+mid+'" stroke="#a87b40" fill="none" stroke-width="2"/><rect x="190" y="'+(mid+44)+'" width="76" height="22" rx="3" fill="#eadcca"/><text x="228" y="'+(mid+58)+'" text-anchor="middle" font-size="11" fill="#684b2a">岩槻市</text><rect x="280" y="'+(mid-16)+'" width="74" height="32" rx="4" fill="#29666a"/><text x="317" y="'+(mid+4)+'" fill="#fff" text-anchor="middle" font-size="10">さいたま市</text>':'')+'</svg>'}
function mergeStories(){return '<div class="card"><h3>合併の系譜</h3><p>一つの市になるまでの道のりを、3つの地域から見る。</p>'+mergeCases.map(c=>'<article class="merge-story"><h3>'+c.title+'</h3><p class="caption">'+c.date+'</p>'+mergeFlow(c)+'<p>'+c.body+'</p><a href="'+linkTo('#/population/mergers/tree/'+c.pref)+'">都道府県の人口分布を比較する ›</a></article>').join('')+'<div class="merge-callout"><strong>合併した数と人口集中は別の話</strong><p>市町村を統合すると、人口が移動しなくても、集計上は大きな都市が生まれます。少子高齢化や都市への人口集中とは分けて考えましょう。</p></div></div>'}
function mergeRender(tab){$('mergeBody').innerHTML=({overview:mergeOverview,map:mergeMap24,rank:mergeRank24,compare:mergeCompare24,tree:mergeMapTree24,sankey:mergeSankey22,stories:mergeStories23}[tab]||mergeOverview)();let bind=(id,fn)=>{let el=$(id);if(el)el.onchange=fn};bind('mergePref',()=>{mergePref=+$('mergePref').value;mergeRender(tab)});bind('mergeOrder',()=>{mergeOrder=$('mergeOrder').value;mergeRender('rank')});bind('mergeA',()=>{mergeA=+$('mergeA').value;mergeRender('compare')});bind('mergeB',()=>{mergeB=+$('mergeB').value;mergeRender('compare')});bind('mergeTreePref',()=>{mergeTreePref=+$('mergeTreePref').value;location.hash='#/population/mergers/tree/'+mergeTreePref});if(tab==='map'||tab==='tree'){let slider=$('mergeYear');slider.onchange=()=>{mergeYear=mergeYears[+slider.value];mergeRender(tab);$('mergeYear').focus()};document.querySelectorAll('[data-merge-pref]').forEach(el=>{let fn=()=>{mergePref=+el.dataset.mergePref;mergeRender(tab)};el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}})}document.querySelectorAll('[data-merge-pair]').forEach(el=>el.onclick=()=>{[mergeA,mergeB]=el.dataset.mergePair.split(',').map(Number);mergeRender('compare')});document.querySelectorAll('[data-mtree]').forEach(el=>{let fn=()=>{let [yr,i]=el.dataset.mtree.split(',').map(Number),rows=yr===2000?mergeData.old[mergeTreePref]:munRaw[mergeTreePref],c=rows[i];$('mergeTreeInfo'+yr).innerHTML='<strong>'+c[0]+'</strong><div>'+mergeNum(c[1])+'人 ｜ '+mergePct(100*c[1]/rows.reduce((n,r)=>n+r[1],0))+'</div>'};el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}})}
// 2000–2025 administrative correspondence, with 2025 population in both partitions.
const mergeGroups=Object.create(null),mergeOldIndex=Object.create(null),mergeNowCodes=Object.create(null);
for(const [pref,rows] of Object.entries(mergeData.old)){
 const names=Object.create(null);rows.forEach(r=>names[r[0]]=(names[r[0]]||0)+1);
 rows.forEach(([name,p],i)=>{const [code,dest]=mergeData.links[pref][i],n=mergeData.dest[dest];const item={name,p,code,dest,pref:+pref,label:names[name]>1?name+'（'+code+'）':name};(mergeGroups[dest]||=[]).push(item);mergeOldIndex[code]=item;});
}
for(const [code,[name,p]] of Object.entries(mergeData.dest)){const pref=+code.slice(0,2);(mergeNowCodes[pref]||=Object.create(null))[name]=code;}
function mergeGroupKind(code){const row=mergeGroups[code],name=mergeData.dest[code][0];return row.length>1?'merged':row[0].name!==name?'renamed':'same'}
function mergeOldKind(item){const kind=mergeGroupKind(item.dest);return item.name===mergeData.dest[item.dest][0]?(kind==='merged'?'expanded':'same'):(kind==='merged'?'gone':'renamed')}
const mergeStatus={gone:['#b7763c','名称が残らない旧自治体'],expanded:['#29756f','同じ名称の合併先'],merged:['#29756f','複数の旧自治体を統合'],renamed:['#8675a2','名称・市町村種別の変更'],same:['#dbe6d9','名称・集計単位に大きな変化なし']};
function mergeDestName(code,pref){const [name]=mergeData.dest[code];return (+code.slice(0,2)!==pref?mergeName(+code.slice(0,2))+' ':'')+name}
function mergeTreeRows(era,pref){return (era===2000?mergeData.old[pref]:munRaw[pref]).map(([name,p],i)=>{const code=era===2000?mergeData.links[pref][i][0]:mergeNowCodes[pref][name];const old=mergeOldIndex[code];const dest=era===2000?old.dest:code;const kind=era===2000?mergeOldKind(old):mergeGroupKind(dest);return {name:era===2000?old.label:name,p,code,dest,kind,id:i}})}
function mergeLegendTree(era){return '<div class="merge-legend">'+(era===2000?['gone','expanded','renamed','same']:['merged','renamed','same']).map(k=>'<span><i style="background:'+mergeStatus[k][0]+'"></i>'+mergeStatus[k][1]+'</span>').join('')+'</div>'}
function mergeTreeSvg22(rows,era){const total=rows.reduce((n,c)=>n+c.p,0),sorted=rows.slice().sort((a,b)=>b.p-a.p);return '<svg class="merge-tree" viewBox="0 0 360 390" role="group" aria-label="'+era+'年区分の人口分布">'+popTreeLayout(sorted.filter(c=>c.p>0),360,390).map(({c,x,y,w,h})=>{const fill=mergeStatus[c.kind][0],fg=c.kind==='same'?'#173f3d':'#fff',show=w>=c.name.length*6+2&&h>=13,second=show&&w>=44&&h>=35,fs=Math.min(14,Math.max(7,w/(c.name.length+.6)));return '<g tabindex="0" role="button" data-mtree22="'+era+','+c.code+'" data-merge-dest="'+c.dest+'" aria-label="'+c.name+' '+mergeNum(c.p)+'人"><title>'+c.name+' '+mergeNum(c.p)+'人 → '+(c.dest.includes(',')?'甲府市・富士河口湖町':mergeDestName(c.dest,mergeTreePref))+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#fffdf7" stroke-width=".8"/>'+(show?'<text x="'+(x+w/2)+'" y="'+(y+h/2-(second?5:0))+'" text-anchor="middle" dominant-baseline="middle" font-size="'+fs+'" fill="'+fg+'">'+c.name+'</text>':'')+(second?'<text x="'+(x+w/2)+'" y="'+(y+h/2+10)+'" text-anchor="middle" font-size="10" fill="'+fg+'">'+mergePct(100*c.p/total)+'</text>':'')+'</g>'}).join('')+'</svg>'}
let mergeSelectedDest='',mergeSankeyFilter='changed',mergeSankeyQuery='';
function mergeTree22(){const older=mergeTreeRows23(2000,mergeTreePref),newer=mergeTreeRows23(2025,mergeTreePref);return '<div class="card"><h3>合併前後で人口の見え方は変わる？</h3><div class="merge-hero"><strong>同じ2025年人口を、異なる市町村区分で見る</strong><p>消えた自治体名は茶色、名称が残る合併先は緑。四角形をタップすると、合併先と旧自治体が両方の図で強調されます。</p></div><label>都道府県を選ぶ'+mergeSelect('mergeTreePref',mergeTreePref)+'</label><h3>'+mergeName(mergeTreePref)+'</h3><div class="merge-stats"><span>名称が残らない旧自治体<strong>'+older.filter(c=>c.kind==='gone').length+'</strong></span><span>合併後の自治体<strong>'+newer.filter(c=>c.kind==='merged').length+'</strong></span></div><div class="merge-tree-grid">'+[[2000,older],[2025,newer]].map(([era,rows])=>'<div><h4>'+era+'年の区分</h4><p class="caption">'+rows.length+'市区町村・'+mergeNum(rows.reduce((n,r)=>n+r.p,0))+'人</p>'+mergeLegendTree(era)+mergeTreeSvg22(rows,era)+'<details><summary>全市区町村の人口</summary><ul class="merge-small-list">'+rows.slice().sort((a,b)=>b.p-a.p).map(c=>'<li><button type="button" class="merge-list-link" data-mtree22="'+era+','+c.code+'" data-merge-dest="'+c.dest+'"><i style="background:'+mergeStatus[c.kind][0]+'"></i>'+c.name+'</button><b>'+mergeNum(c.p)+'人</b></li>').join('')+'</ul></details></div>').join('')+'</div><div id="mergeTreeLinked" class="merge-tree-info" aria-live="polite">四角形を選ぶと合併関係が表示されます。</div><p class="caption">茶色は名称が現在の合併先に残らない旧自治体。緑は名称が残る合併先、紫は1対1の名称・市町村種別変更。法律上の新設・編入の別は示していません。面積は各区分の2025年人口に比例します。</p><a class="merge-sankey-link" href="'+linkTo('#/population/mergers/map/'+mergeTreePref)+'">この都道府県のサンキー図を見る ›</a></div>'}
function mergeTreeDetail22(era,code){const dest=era===2000?mergeOldIndex[code].dest:code,rows=mergeGroups[dest],n=mergeData.dest[dest],item=era===2000?mergeOldIndex[code]:null;mergeSelectedDest=dest;document.querySelectorAll('[data-merge-dest]').forEach(g=>{g.classList.toggle('merge-selected',g.dataset.mergeDest.split(',').includes(dest));g.classList.toggle('merge-muted',!g.dataset.mergeDest.split(',').includes(dest))});$('mergeTreeLinked').innerHTML='<strong>'+ (item?item.label+' → ':'')+mergeDestName(dest,mergeTreePref)+'</strong><p>'+mergeNum(n[1])+'人 ｜ '+rows.length+'の旧市区町村</p><div class="merge-chip-list">'+rows.map(r=>'<span>'+r.label+' <b>'+mergeNum(r.p)+'人</b></span>').join('')+'</div><a class="merge-sankey-link" href="'+linkTo('#/population/mergers/map/'+mergeTreePref+'/'+dest)+'">この合併の流れを見る ›</a>'}
function mergeRelevantGroups(pref){return Object.keys(mergeGroups).filter(c=>+c.slice(0,2)===pref||mergeGroups[c].some(r=>r.pref===pref)).sort((a,b)=>mergeData.dest[b][1]-mergeData.dest[a][1]||a.localeCompare(b))}
function mergeSankeyGraph(codes,pref){if(!codes.length)return '<p class="merge-callout">条件に合う自治体がありません。</p>';let maxPop=Math.max(...codes.map(c=>mergeData.dest[c][1])),maxSource=Math.max(...codes.flatMap(c=>mergeGroups[c].map(r=>r.p))),scale=Math.min(90/maxPop,20/maxSource),height=0;const layouts=codes.map(c=>{let rows=mergeGroups[c].slice().sort((a,b)=>b.p-a.p),h=Math.max(70,rows.length*28+24),top=height;height+=h;return {c,rows,h,top}});const W=360,L=107,R=248;let svg='<svg class="merge-sankey" viewBox="0 0 '+W+' '+height+'" role="group" aria-label="旧市区町村から現在の市区町村への人口サンキー図">';for(const {c,rows,h,top} of layouts){const name=mergeDestName(c,pref),total=mergeData.dest[c][1],mid=top+h/2;let target=mid-total*scale/2;svg+='<g class="merge-sankey-group" tabindex="0" role="button" data-sankey-target="'+c+'" aria-label="'+name+' '+rows.length+'自治体"><title>'+name+' '+mergeNum(total)+'人</title><rect class="merge-sankey-bg" x="0" y="'+(top+1)+'" width="360" height="'+(h-3)+'" rx="5" fill="'+(mergeGroupKind(c)==='merged'?'#f0f4eb':'#f7f7f1')+'"/>';for(let i=0;i<rows.length;i++){const r=rows[i],y=top+12+14+28*i,b=r.p*scale,y0=y-b/2,y1=y+b/2,t0=target,t1=target+b;target=t1;const color=mergeStatus[mergeOldKind(r)][0];svg+='<path d="M'+L+' '+y0+' C155 '+y0+' 195 '+t0+' '+R+' '+t0+' L'+R+' '+t1+' C195 '+t1+' 155 '+y1+' '+L+' '+y1+' Z" fill="'+color+'" fill-opacity=".72"><title>'+r.label+' → '+name+' '+mergeNum(r.p)+'人</title></path><rect x="'+(L-5)+'" y="'+y0+'" width="5" height="'+b+'" fill="'+color+'"/><text x="98" y="'+(y-2)+'" text-anchor="end" font-size="'+Math.min(10.5,94/r.label.length)+'" fill="#244a49">'+r.label+'</text><text x="98" y="'+(y+9)+'" text-anchor="end" font-size="8.4" fill="#657b72">'+mergeNum(r.p)+'人</text>'}svg+='<rect x="'+R+'" y="'+(mid-total*scale/2)+'" width="6" height="'+(total*scale)+'" fill="'+mergeStatus[mergeGroupKind(c)][0]+'"/><text x="259" y="'+(mid-7)+'" font-size="'+(name.length>8?9:11)+'" font-weight="700" fill="#214f50">'+name+'</text><text x="259" y="'+(mid+6)+'" font-size="9" fill="#526d64">'+mergeNum(total)+'人</text><text x="259" y="'+(mid+18)+'" font-size="8.5" fill="#526d64">'+rows.length+'旧自治体</text></g>'}return svg+'</svg>'}
function mergeSankey22(){const all=mergeRelevantGroups(mergeTreePref),q=mergeSankeyQuery.trim();let eligible=all.filter(c=>mergeSankeyFilter==='all'||mergeGroupKind(c)!=='same');let visible=eligible.filter(c=>!q||mergeDestName(c,mergeTreePref).includes(q)||mergeGroups[c].some(r=>r.name.includes(q)));if(mergeSelectedDest&&all.includes(mergeSelectedDest))visible=[mergeSelectedDest];const opt=all.map(c=>'<option value="'+c+'" '+(mergeSelectedDest===c?'selected':'')+'>'+mergeDestName(c,mergeTreePref)+'（'+mergeGroups[c].length+'）</option>').join('');return '<div class="card" id="mergeMapSankey"><h3>'+mergeName(mergeTreePref)+'の合併の流れ</h3><p class="lead">2000年の市区町村から2025年の市区町村へ。帯の太さは2025年の人口に比例します。</p><div class="merge-controls"><label>表示範囲<select class="select" id="mergeSankeyFilter"><option value="changed" '+(mergeSankeyFilter==='changed'?'selected':'')+'>合併・名称変更のみ</option><option value="all" '+(mergeSankeyFilter==='all'?'selected':'')+'>すべての自治体</option></select></label><label>現在の自治体を選ぶ<select class="select" id="mergeSankeyDest"><option value="">一覧表示</option>'+opt+'</select></label></div><label>旧・現在の自治体名で絞り込む<input id="mergeSankeyQuery" class="merge-query" type="search" placeholder="市町村名" value="'+mergeSankeyQuery.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'"></label><div class="merge-stats"><span>複数の旧自治体を統合<strong>'+all.filter(c=>mergeGroupKind(c)==='merged').length+'</strong></span><span>表示中の合併先<strong id="mergeSankeyCount">'+visible.length+'</strong></span></div>'+mergeLegendTree(2000)+'<div class="merge-sankey-label"><b>2000年の区分</b><b>2025年の区分</b></div>'+'<div id="mergeSankeyGraphMount">'+mergeSankeyGraph(visible,mergeTreePref)+'</div><p class="caption">帯の太さは表示中で共通尺度（選択・絞り込み後は再計算）。行政区域の統合を示すもので人口移動ではありません。現在の市区町村単位に集約。県境を越えた旧山口村は長野県・岐阜県双方の合併図で確認できます。</p><a href="'+linkTo('#/population/mergers/tree/'+mergeTreePref)+'">合併前後の人口分布を見る ›</a></div>'}
function mergeBind22(tab){if(tab==='tree'){document.querySelectorAll('[data-mtree22]').forEach(el=>{let fn=()=>{let [yr,c]=el.dataset.mtree22.split(',');mergeTreeDetail23(+yr,c)};el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}});if(mergeSelectedDest&&mergeRelevantGroups(mergeTreePref).includes(mergeSelectedDest)){mergeTreeDetail23(2025,mergeSelectedDest)}}else if(tab==='map'){$('mergeSankeyFilter').onchange=()=>{mergeSelectedDest='';mergeSankeyFilter=$('mergeSankeyFilter').value;mergeRender('map')};$('mergeSankeyDest').onchange=()=>{mergeSelectedDest=$('mergeSankeyDest').value;mergeSankeyQuery='';mergeRender('map')};$('mergeSankeyQuery').oninput=()=>{mergeSelectedDest='';$('mergeSankeyDest').value='';mergeSankeyQuery=$('mergeSankeyQuery').value;let q=mergeSankeyQuery.trim(),visible=mergeRelevantGroups(mergeTreePref).filter(c=>(mergeSankeyFilter==='all'||mergeGroupKind(c)!=='same')&&(!q||mergeDestName(c,mergeTreePref).includes(q)||mergeGroups[c].some(r=>r.name.includes(q))));$('mergeSankeyCount').textContent=visible.length;$('mergeSankeyGraphMount').innerHTML=mergeSankeyGraph(visible,mergeTreePref);bindSankeyGroups()};bindSankeyGroups()}}
function bindSankeyGroups(){document.querySelectorAll('[data-sankey-target]').forEach(el=>{let fn=()=>{mergeSelectedDest=el.dataset.sankeyTarget;mergeRender('map');$('mergeSankeyDest').focus()};el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}})}

// Map and population flow are one continuous view.
let mergeMapLastPref=null,mergeMapSubview='flow';
function mergeTreeRows23(era,pref){const rows=mergeTreeRows(era,pref);if(era!==2000||pref!==19)return rows;const parts=rows.filter(r=>r.code.startsWith('19341-'));const merged={name:'上九一色村',p:parts.reduce((s,r)=>s+r.p,0),code:'19341',dest:parts.map(r=>r.dest).join(','),kind:'gone',id:parts[0].id};return [...rows.filter(r=>!r.code.startsWith('19341-')),merged]}
function mergeTreeDetail23(era,code){if(era===2000&&code==='19341'){const parts=['19341-19430','19341-19201'].map(c=>mergeOldIndex[c]),dest=parts.map(c=>c.dest);mergeSelectedDest='';document.querySelectorAll('[data-merge-dest]').forEach(g=>{let selected=g.dataset.mergeDest.split(',').some(c=>dest.includes(c));g.classList.toggle('merge-selected',selected);g.classList.toggle('merge-muted',!selected)});$('mergeTreeLinked').innerHTML='<strong>上九一色村 → 2つの自治体へ</strong><p>'+mergeNum(parts.reduce((s,r)=>s+r.p,0))+'人（2025年組替人口）</p><div class="merge-chip-list">'+parts.map(r=>'<span>'+r.name+' → '+mergeDestName(r.dest,19)+' <b>'+mergeNum(r.p)+'人</b></span>').join('')+'</div><a class="merge-sankey-link" href="'+linkTo('#/population/mergers/map/19/19341')+'">分村の流れを見る ›</a>';return}mergeTreeDetail22(era,code)}
const mergeColumns=[
 {title:'山口村 ― 県境を越えた合併',area:'長野県・岐阜県',date:'2005年2月13日',kind:'cross',body:'木曽路の馬籠宿がある長野県山口村は、岐阜県中津川市に編入されました。平成の大合併で県境を越えた唯一の市町村合併です。県境と日常生活圏は、必ずしも一致しないことが分かります。',note:'2000年区分の人口1,483人（2025年組替値）は長野県側から岐阜県側へ。',links:[[20,'21206','長野県側'],[21,'21206','岐阜県側']],sources:[['e-Stat 廃置分合等情報','https://www.e-stat.go.jp/municipalities/cities/absorption-separation-of-municipalities/21206'],['中津川市・山口地区の記念広報','https://www.city.nakatsugawa.lg.jp/material/files/group/17/kouhouyamaguchi202503.pdf']]},
 {title:'上九一色村 ― 二つに分かれた村',area:'山梨県',date:'2006年3月1日',kind:'split',body:'上九一色村は北部の梯・古関が甲府市へ、南部の精進・本栖・富士ヶ嶺が富士河口湖町へ編入されました。一つの自治体が二つの自治体へ分かれる珍しい例です。',note:'2025年組替人口：北部162人、南部800人。2000年の市町村数では1村と数えます。',links:[[19,'19341','分村の流れ']],sources:[['e-Stat 廃置分合等情報','https://www.e-stat.go.jp/municipalities/cities/absorption-separation-of-municipalities/19430']]},
 {title:'桐生市 ― なぜ飛び地があるのか',area:'群馬県',date:'2005年6月13日',kind:'isolate',body:'桐生市は新里村・黒保根村と合併し、市域が離れた二つの部分に分かれています。その間にあるのはみどり市です。自治体の行政区域は必ずしも一続きとは限りません。',note:'図は位置関係を示す模式図であり、実際の境界ではありません。',links:[[10,'10203','桐生市の合併']],sources:[['桐生市・市のすがた','https://www.city.kiryu.lg.jp/kids/1012167/1013929/index.html']]},
 {title:'佐渡・対馬・壱岐 ― 島が一つの市に',area:'新潟県・長崎県',date:'2004年3月1日',kind:'islands',body:'佐渡島の10市町村、対馬の6町、壱岐の4町が、それぞれ合併して一つの市となりました。海に囲まれた島では、島という地理的なまとまりと行政区域が重なることがあります。',links:[[15,'15224','佐渡市'],[42,'42209','対馬市'],[42,'42210','壱岐市']],sources:[['佐渡市','https://www.city.sado.niigata.jp/soshiki/2002/2359.html'],['長崎県 市町村合併一覧','https://www.pref.nagasaki.jp/uploads/2025/06/1750842472.pdf'],['壱岐市','https://www.city.iki.nagasaki.jp/soshiki/somuka/soumuhan/shokai/index.html']]},
 {title:'新潟市 ― 15市町村が一つに',area:'新潟県',date:'2001〜2005年',kind:'niigata',body:'新潟市は2001年に黒埼町、2005年3月に12市町村、同年10月に巻町を編入。旧新潟市を含む15市町村が一つになり、2007年には本州の日本海側で初の政令指定都市となりました。',links:[[15,'15100','新潟市の合併']],sources:[['新潟市 合併のあゆみ','https://www.city.niigata.lg.jp/shisei/gaiyo/gaikaku/gappeisiryoukan/index.html'],['新潟市 合併の概要','https://www.4894.call.city.niigata.jp/Faq/B0001210']]},
 {title:'浜松市 ― 海から山まで一つの市に',area:'静岡県',date:'2005年7月1日',kind:'hamamatsu',body:'浜松市、浜北市、天竜市など12市町村が合併しました。遠州灘や浜名湖に面する地域と、天竜川上流の山間部が同じ市に含まれます。一つの市の中で自然環境や暮らしが大きく異なる例です。',links:[[22,'22130','浜松市の合併']],sources:[['浜松市 合併の経緯','https://www.city.hamamatsu.shizuoka.jp/shiminkyodo/kaigi/chiikikyougikai/ground/index.html']]},
 {title:'南アルプス市 ― 新しい地名の誕生',area:'山梨県',date:'2003年4月1日',kind:'alps',body:'八田村、白根町、芦安村、若草町、櫛形町、甲西町の6町村が合併。従来の自治体名ではなく、地域を特徴づける山地の名称を冠した市が誕生しました。',links:[[19,'19208','南アルプス市の合併']],sources:[['南アルプス市 合併までの沿革','https://www.city.minami-alps.yamanashi.jp/docs/1917.html']]},
 {title:'矢祭町 ― 合併しないという選択',area:'福島県',date:'2001年10月31日',kind:'alone',body:'平成の大合併が進む中、矢祭町議会は合併をしない方針を宣言しました。人口規模や行政効率だけでなく、地域の自治や住民の意向も合併を考えるうえで大切な視点です。',links:[[7,'07482','矢祭町の変化']],sources:[['矢祭町 合併をしない宣言','https://www.town.yamatsuri.fukushima.jp/page/page000157.html']]},
 {title:'さいたま市 ― 県庁所在地から大都市へ',area:'埼玉県',date:'2001年5月1日・2005年4月1日',kind:'saitama',body:'浦和・大宮・与野の3市が合併してさいたま市が誕生。2003年に政令指定都市となり、2005年には岩槻市が加わりました。都市が段階的に大きくなる例です。',links:[[11,'11100','さいたま市の合併']],sources:[['さいたま市','https://www.city.saitama.lg.jp/006/012/001/007/p015749.html']]}
];
function mergeColumnVisual(c){let flow=(parts)=>'<div class="merge-column-flow">'+parts.map(([a,b])=>'<div><span>'+a+'</span><b>→</b><strong>'+b+'</strong></div>').join('')+'</div>';if(c.kind==='cross')return '<svg class="merge-column-art" viewBox="0 0 360 108" role="img" aria-label="県境を越えた山口村"><rect x="7" y="8" width="166" height="91" rx="9" fill="#dce8d9"/><rect x="187" y="8" width="166" height="91" rx="9" fill="#c2d8d2"/><path d="M180 4v100" stroke="#a87b40" stroke-dasharray="4 4" stroke-width="2"/><text x="90" y="29" text-anchor="middle" font-size="13" fill="#315e58">長野県</text><text x="270" y="29" text-anchor="middle" font-size="13" fill="#315e58">岐阜県</text><rect x="39" y="44" width="102" height="36" rx="6" fill="#b7763c"/><text x="90" y="66" fill="#fff" font-size="14" text-anchor="middle">山口村</text><path d="M145 62h66l-10 -8m10 8l-10 8" stroke="#82623a" stroke-width="2" fill="none"/><rect x="218" y="44" width="105" height="36" rx="6" fill="#29666a"/><text x="270" y="66" fill="#fff" font-size="14" text-anchor="middle">中津川市</text></svg>';
if(c.kind==='split')return '<svg class="merge-column-art" viewBox="0 0 360 120" role="img" aria-label="上九一色村から二つの自治体へ分村"><rect x="10" y="40" width="106" height="40" rx="6" fill="#b7763c"/><text x="63" y="65" text-anchor="middle" font-size="13" fill="#fff">上九一色村</text><path d="M118 60 C158 60 166 29 222 29 M118 60 C158 60 166 91 222 91" stroke="#a87b40" stroke-width="2.5" fill="none"/><text x="165" y="28" font-size="10" fill="#6d6045">北部</text><text x="165" y="99" font-size="10" fill="#6d6045">南部</text><rect x="222" y="12" width="127" height="34" rx="5" fill="#29666a"/><rect x="222" y="74" width="127" height="34" rx="5" fill="#29666a"/><text x="285" y="33" text-anchor="middle" font-size="13" fill="#fff">甲府市</text><text x="285" y="95" text-anchor="middle" font-size="13" fill="#fff">富士河口湖町</text></svg>';
if(c.kind==='isolate')return '<svg class="merge-column-art" viewBox="0 0 360 110" role="img" aria-label="桐生市の飛び地の模式図"><path d="M12 15H116L130 35 114 98H12Z" fill="#72a394"/><path d="M130 15H221L234 51 219 98H127L142 35Z" fill="#e5d5b6"/><path d="M234 15H348V98H231L246 51Z" fill="#72a394"/><text x="66" y="49" text-anchor="middle" font-size="13" fill="#173f3d">桐生市</text><text x="66" y="67" text-anchor="middle" font-size="11" fill="#173f3d">旧桐生市</text><text x="179" y="58" text-anchor="middle" font-size="13" fill="#765a35">みどり市</text><text x="290" y="45" text-anchor="middle" font-size="13" fill="#173f3d">桐生市</text><text x="290" y="64" text-anchor="middle" font-size="11" fill="#173f3d">新里・黒保根</text></svg>';
if(c.kind==='islands')return flow([['佐渡・10市町村','佐渡市'],['対馬・6町','対馬市'],['壱岐・4町','壱岐市']]);
if(c.kind==='niigata')return flow([['旧新潟市＋黒埼町','2001年'],['＋12市町村','2005年3月'],['＋巻町','2005年10月']]);
if(c.kind==='hamamatsu')return flow([['浜松・浜北・天竜など','12市町村 → 浜松市']]);
if(c.kind==='alps')return flow([['4町・2村','南アルプス市']]);
if(c.kind==='alone')return flow([['2000年 矢祭町','2025年 矢祭町']]);
return flow([['浦和・大宮・与野','2001年 さいたま市'],['＋岩槻市','2005年 さいたま市']])}
function mergeStories23(){return '<div class="card"><h3>合併で変わった日本のかたち</h3><p>地域の地形や暮らし、自治の選択から、平成の大合併を読み解きます。</p>'+mergeColumns.map(c=>'<article class="merge-story merge-column"><p class="caption">'+c.area+' ｜ '+c.date+'</p><h3>'+c.title+'</h3>'+mergeColumnVisual(c)+'<p>'+c.body+'</p>'+(c.note?'<p class="caption">'+c.note+'</p>':'')+'<div class="merge-column-links">'+c.links.map(([p,d,n])=>'<a href="'+linkTo('#/population/mergers/map/'+p+'/'+d)+'">'+n+'を見る ›</a>').join('')+'</div><details class="merge-column-source"><summary>出典</summary>'+c.sources.map(([n,u])=>'<a href="'+u+'" target="_blank" rel="noopener">'+n+'</a>').join('')+'</details></article>').join('')+'</div>'}


let mergeRelative=true,mergeLastTab='';
function mergeSubNav(items,active,id=''){return '<nav class="merge-subnav" '+(id?'id="'+id+'"':'')+' aria-label="表示の切り替え">'+items.map(([key,label,path])=>'<a href="'+linkTo(path)+'" '+(active===key?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'}
function mergeMap24(mode='map'){
 const prefix=mergeMap().replace('<a href="'+linkTo('#/population/mergers/tree/'+mergePref)+'">合併前後の人口分布を見る ›</a>','<a href="#mergeSubview" data-merge-subjump>合併の詳細を見る ↓</a>');
 const tabs=mergeSubNav([['map','合併の流れ（サンキー図）','#/population/mergers/map/'+mergePref],['tree','人口分布の変化','#/population/mergers/tree/'+mergePref]],mode,'mergeSubview');
 return prefix+tabs+(mode==='tree'?mergeTree22().replace('<label>都道府県を選ぶ'+mergeSelect('mergeTreePref',mergeTreePref)+'</label>',''):mergeSankey22())
}
function mergeMapTree24(){return mergeMap24('tree')}
function mergeCompareNav(active){return mergeSubNav([['rank','ランキング','#/population/mergers/rank'],['compare','2県を比較','#/population/mergers/compare']],active)}
function mergeRank24(){return mergeCompareNav('rank')+mergeRank()}
function mergeCompare24(){return mergeCompareNav('compare')+mergeCompare()}
function mergeMeasureNav(){return '<div class="merge-subnav"><button data-merge-measure="relative" aria-pressed="'+mergeRelative+'">1999年＝100%</button><button data-merge-measure="absolute" aria-pressed="'+!mergeRelative+'">実際の市町村数</button></div>'}

const mergeRender21=mergeRender;mergeRender=function(tab){if(tab==='map'||tab==='tree'){if(mergeMapLastPref!==null&&mergeMapLastPref!==mergePref){mergeSelectedDest='';mergeSankeyQuery='';mergeSankeyFilter='changed';}mergeMapLastPref=mergePref;mergeTreePref=mergePref;}mergeRender21(tab);mergeBind22(tab);mergeRelated(tab);document.querySelectorAll('[data-merge-subjump]').forEach(a=>a.onclick=e=>{e.preventDefault();$('mergeSubview')?.scrollIntoView?.({behavior:'smooth',block:'start'})});document.querySelectorAll('[data-merge-choose]').forEach(el=>el.onclick=()=>{mergeA=+el.dataset.mergeChoose;if(mergeB===mergeA)mergeB=popData.find(c=>c.id!==mergeA).id;location.hash='#/population/mergers/compare'});document.querySelectorAll('[data-merge-measure]').forEach(el=>el.onclick=()=>{mergeRelative=el.dataset.mergeMeasure==='relative';mergeRender('compare')});document.querySelectorAll('[data-merge-jump]').forEach(a=>a.onclick=e=>{e.preventDefault();$('mergeMapSankey')?.scrollIntoView?.({behavior:'smooth',block:'start'})})};
function mergeRoute(bits){['home','climateHome','contentRoute','sources','popHome','popPage','munPage'].forEach(id=>$(id).hidden=true);$('mergePage').hidden=false;$('header').classList.toggle('compact',true);$('headerSub').textContent='人口・都市編';$('breadcrumb').hidden=false;$('breadcrumb').classList.toggle('content-crumb',true);$('breadcrumb').innerHTML='<a href="'+linkTo('#/')+'">アトラス</a><span>›</span><a href="'+linkTo('#/population')+'">人口・都市編</a><span>›</span><span>平成の大合併</span>';document.title='平成の大合併｜日本地理アトラス';let tab=bits[2]==='sankey'?'map':['overview','map','rank','compare','tree','stories'].includes(bits[2])?bits[2]:'overview';if(tab==='tree'){if(popData.some(c=>c.id===+bits[3]))mergePref=+bits[3];mergeTreePref=mergePref;mergeSelectedDest='';}if(tab==='map'){if(popData.some(c=>c.id===+bits[3]))mergePref=+bits[3];mergeTreePref=mergePref;mergeMapLastPref=mergePref;mergeSelectedDest=mergeRelevantGroups(mergePref).includes(bits[4])?bits[4]:'';mergeSankeyQuery=mergePref===19&&bits[4]==='19341'?'上九一色村':'';if(bits[4])mergeSankeyFilter=mergeSelectedDest&&mergeGroupKind(mergeSelectedDest)==='same'?'all':'changed';}document.querySelectorAll('[data-merge-tab]').forEach(el=>{if(el.dataset.mergeTab===(tab==='tree'?'map':tab==='compare'?'rank':tab))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});let prior=mergeLastTab;mergeLastTab=tab;mergeRender(tab);if(tab==='tree'&&bits[3]||tab==='map'&&prior==='tree'&&bits[3]&&!bits[4])$('mergeSubview')?.scrollIntoView?.({block:'start'});else{window.scrollTo(0,0);if(tab==='map'&&bits[4])$('mergeMapSankey')?.scrollIntoView?.({block:'start'})}}


function atlasTopicLink(path,label){return '<a href="'+linkTo(path)+'">'+label+' ›</a>'}
function atlasTopButton(){return '<button type="button" data-atlas-top>↑ ページの先頭へ</button>'}
function atlasScrollTop(){window.scrollTo({top:0,left:0,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'})}
function atlasJump(id){$(id)?.scrollIntoView?.({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'})}
function atlasBindJumps(){document.querySelectorAll('[data-atlas-top]').forEach(b=>b.onclick=atlasScrollTop);document.querySelectorAll('[data-atlas-jump]').forEach(b=>b.onclick=()=>atlasJump(b.dataset.atlasJump))}
function atlasUpdateBackTop(){
 const merge=!$('mergePage').hidden,mun=!$('munPage').hidden;
 const end=merge?$('mergeEndLinks'):mun?$('munEndLinks'):null;
 const rect=end?.getBoundingClientRect?.(),h=window.innerHeight||0;
 const nearEnd=!!(rect&&h>0&&rect.top<h);
 $('atlasBackTop').hidden=(!merge&&!mun)||(window.scrollY||0)<240||nearEnd;
}
function munRelated(tab){
 const detail=tab==='tree',path=detail?'#/population/mergers/map/'+munPref:'#/population/mergers',label=detail?munPrefData(munPref).name+'の合併の流れを見る':'平成の大合併を見る';
 const link=atlasTopicLink(path,label);
 $('munRelatedTop').innerHTML=link;$('munEndLinks').innerHTML=atlasTopButton()+link;atlasBindJumps();atlasUpdateBackTop()
}
function mergeRelated(tab){
 const detail=tab==='map'||tab==='tree',path=detail?'#/population/municipalities/tree/'+mergePref:'#/population/municipalities/tree',label=detail?mergeName(mergePref)+'の現在の人口分布を見る':'市区町村から見る人口分布';
 const link=atlasTopicLink(path,label);
 $('mergeRelatedTop').innerHTML=link;
 const back=detail?'<button type="button" data-atlas-jump="mergeMapTop">↑ 地図・県選択へ</button>':atlasTopButton();
 $('mergeEndLinks').innerHTML=back+atlasTopicLink(path,detail?mergeName(mergePref)+'の現在の人口分布へ':label);
 atlasBindJumps();atlasUpdateBackTop()
}

function route(){$('mergePage').hidden=true;$('munPage').hidden=true;$('atlasBackTop').hidden=true;const bits=(location.hash||entryRoute).replace(/^#\/?/,'').split('/').filter(Boolean);if(bits[0]==='population'){if(bits[1]==='mergers')mergeRoute(bits);else if(bits[1]==='municipalities')munRoute(bits);else populationRoute(bits);atlasUpdateBackTop();return}$('popHome').hidden=true;$('popPage').hidden=true;const old=['compare','heat','quiz'].includes(bits[1]);const c=bits[0]==='climate'?content.find(c=>c.id===(old?'overview':bits[1])):null;const onClimate=bits[0]==='climate'&&!c;const home=!onClimate&&!c; const rain=c&&['overview','appliedRain'].includes(c.id), tab=rain?(old?bits[1]:(rainViews[bits[2]]?bits[2]:'read')):null;
switchScope(!!(c&&c.id==='appliedRain'));updateScaleNotes();$('home').hidden=!home;$('climateHome').hidden=!onClimate;$('contentRoute').hidden=!c;$('sources').hidden=home;$('rainHead').hidden=!rain;
document.querySelectorAll('.pane').forEach(p=>p.hidden=!c||p.id!==(rain?rainViews[tab]:c.id));
document.querySelectorAll('[data-rain]').forEach(a=>{if(a.dataset.rain===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
if(rain&&tab==='read')renderRead();if(rain&&tab==='compare'&&bits[3])storyPreset(bits);
if(rain&&tab==='map'&&validCity(bits[3]||''))choose(+bits[3]);
$('header').classList.toggle('compact',!home);$('headerSub').textContent=home?'':'気候編';$('headerEdition').textContent='地図とデータで、日本を読み解く。';$('breadcrumb').hidden=home;$('breadcrumb').classList.toggle('content-crumb',!!c);
$('breadcrumb').innerHTML=home?'':'<a href="'+linkTo('#/')+'">アトラス</a><span>›</span>'+(c?'<a href="'+linkTo('#/climate')+'">気候編</a><span>›</span><span>'+c.title+'</span>':'<span>気候編</span>');
$('activeLevel').innerHTML=c?levelTag(c.level):'';document.title=home?'日本地理アトラス':c?c.title+'｜日本地理アトラス':'気候編｜日本地理アトラス';
if(onClimate)listContent();window.scrollTo(0,0)}
$('atlasBackTop').onclick=atlasScrollTop;window.addEventListener('scroll',atlasUpdateBackTop,{passive:true});window.addEventListener('resize',atlasUpdateBackTop,{passive:true});window.addEventListener('hashchange',route);
document.querySelectorAll('a[href^="#/"]').forEach(a=>a.setAttribute('href',linkTo(a.getAttribute('href'))));
listContent();popInit();munInit();route();
