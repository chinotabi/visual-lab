// A single renderer also supports the standalone edition.
const entryRoute=window.ATLAS_ENTRY||'#/';
const directoryEdition=typeof window.ATLAS_ROOT==='string';
function routeDirectory(hash){
 const parts=hash.replace(/^#\/?/,'').split('/');
 if(parts[0]!=='climate')return '';
 if(parts[1]==='overview'||['compare','heat','quiz'].includes(parts[1]))return 'climate/rain_basic/';
 if(parts[1]==='appliedRain')return 'climate/rain_advanced/';
 return 'climate/';
}
function linkTo(hash){
 if(!directoryEdition||routeDirectory(hash)===routeDirectory(entryRoute))return hash;
 return window.ATLAS_ROOT+routeDirectory(hash)+'index.html'+hash;
}

const allCities=[...baseCities,...extraCities];let cities=baseCities,applied=false,regionFilter='all',cityQuery='';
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
 {kind:'理由理解',prompt:'新潟で冬にも降水量が多い主な理由は？',graphs:[1],options:['北西の季節風が日本海から水蒸気を運ぶため','冬だけ気温が高くなるため','雨温図の気温の目盛が違うため'],correct:0,explain:'大陸からの季節風が日本海を渡り、水蒸気を含む。山地で上昇し、雪や雨になる。',evidence:[{p:winter}]},
 {kind:'理由理解',prompt:'那覇の冬が比較的温暖なのはなぜ？',graphs:[5,0],options:['北に位置するため','低緯度で暖かい海に囲まれているため','冬に雨が降らないため'],correct:1,explain:'那覇は札幌より低緯度にあり、温暖な海の影響も受ける。冬の気温差や年較差に注目。',evidence:[{t:winter},{t:winter}]},
 {kind:'理由理解',prompt:'高松で年間降水量が比較的少ない理由の一つは？',graphs:[4,1],options:['一年中気温が氷点下だから','海から遠い山頂にあるから','中国山地と四国山地に挟まれ、季節風の影響が比較的小さいから'],correct:2,explain:'周囲の山地が湿った風の影響を弱める。高松の年間降水量は '+num(cities[4].annualP)+' mm、新潟は '+num(cities[1].annualP)+' mm。',evidence:[{p:winter},{p:winter}]},
 {kind:'理由理解',prompt:'松本と東京の気温の違いにはどんな条件が関係している？',graphs:[3,2],options:['標高や内陸・沿岸などの違い','月の日数が都市ごとに違うこと','降水量がすべて雪であること'],correct:0,explain:'松本は内陸にあり標高が高い。東京との気温差には地形や海からの距離など複数の条件が関わる。',evidence:[{t:[0,7]},{t:[0,7]}]}
];
function appliedCityQuestions(){return allCities.slice(6).map((c,j)=>{let i=j+6,other=[...baseCities.filter(x=>x.group!==c.group),baseCities[c.group]];let options=[c,other[(j+1)%5],other[(j+3)%5],baseCities[c.group]];let shift=j%4;options=options.slice(shift).concat(options.slice(0,shift));return {kind:'都市判別',prompt:'この雨温図はどの都市？',graphs:[i],anonymous:true,options:options.map(x=>x.name+'｜'+x.region),correct:options.indexOf(c),explain:c.desc+' '+pointEvidence(c).text,evidence:[pointEvidence(c)]}})}
function appliedReadQuestions(){
 const pairs=[[18,4,'annualP'],[6,8,'summer'],[24,23,'summer'],[10,1,'winter'],[25,27,'annualP'],[28,5,'annualT'],[7,0,'annualP'],[20,19,'annualP']];
 return pairs.map(([a,b,key])=>{const x=allCities[a],y=allCities[b],fn=key==='annualP'?c=>c.annualP:key==='annualT'?c=>c.annualT:key==='summer'?c=>c.t[7]:c=>c.p[0],label={annualP:'年間降水量',annualT:'年平均気温',summer:'8月の平均気温',winter:'1月の降水量'}[key],u=key==='annualP'||key==='winter'?' mm':'℃',mark=c=>key==='summer'?{t:[7]}:key==='winter'?{p:[0]}:key==='annualP'?{p:[c.p.indexOf(Math.max(...c.p))]}:{t:[extremes(c).cold,extremes(c).hot]};
 return {kind:'資料読解',prompt:label+'が大きいのはどちら？',graphs:[a,b],options:[x.name,y.name],correct:fn(x)>fn(y)?0:1,explain:x.name+' '+num(fn(x))+u+'、'+y.name+' '+num(fn(y))+u+'。'+(key==='annualP'?'12か月の合計（比較値は年の公表値）で判断する。':key==='annualT'?'年間の平均値で判断する。':'同じ月を比較する。'),evidence:[mark(x),mark(y)],showAnnual:key==='annualP'||key==='annualT'}});
}
const appliedWhy=[{kind:'理由理解',prompt:'尾鷲で雨が多い理由の一つとして適切なのは？',graphs:[18,4],options:['湿った海からの風が山地に当たり上昇する','冬の気温がすべて氷点下になる','日本海から雪雲が届くことだけが原因'],correct:0,explain:'紀伊半島の太平洋側では湿った空気が山地の風上側で上昇し、降水が増えやすい。梅雨前線や台風なども関わる。',evidence:[pointEvidence(allCities[18]),pointEvidence(allCities[4])]}, {kind:'理由理解',prompt:'軽井沢の夏の気温が甲府より低いことに関係する条件は？',graphs:[24,23],options:['標高の違い','月の長さの違い','降水量の単位の違い'],correct:0,explain:'軽井沢は標高が高く、一般に標高が高いほど気温は低くなる。両地点の夏を比較しよう。',evidence:[{t:[6,7]},{t:[6,7]}]}];
function shuffled(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function regionQuestions(){
 const ids=applied?[6,11,16,23,26,28]:[0,1,2,3,4,5];
 return ids.map(i=>{const c=cities[i],ev=pointEvidence(c);return {kind:'気候区分判別',prompt:'この雨温図はどの気候区分の代表例？',graphs:[i],anonymous:true,options:baseCities.map(x=>x.region),correct:c.group,explain:c.name+'は学校地理の代表的な分類では'+c.region+'。'+ev.text,evidence:[ev]}})
}
function matchingQuestions(){
 const sets=applied?[[6,8,0],[10,11,16],[18,4,24],[23,25,28]]:[[0,2,5],[1,3,4],[1,2,5]];
 return sets.map(set=>{let ids=shuffled(set),names=ids.map(i=>cities[i].name),perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],opts=shuffled(perms.map(p=>({text:p.map((k,j)=>'ABC'[j]+'：'+names[k]).join(' ／ '),ok:p.every((k,j)=>k===j)}))),ev=ids.map(i=>pointEvidence(cities[i]));return {kind:'組み合わせ',prompt:'雨温図 A・B・C と都市の正しい組み合わせは？',graphs:ids,anonymous:true,match:true,showAnnual:true,options:opts.map(o=>o.text),correct:opts.findIndex(o=>o.ok),explain:names.map((n,j)=>'ABC'[j]+'：'+n+'。'+ev[j].text).join(' '),evidence:ev}})
}
function reset(){const cq=applied?appliedCityQuestions():cityQs,rq=applied?appliedReadQuestions():readQs,wq=applied?[...whyQs,...appliedWhy]:whyQs,gq=regionQuestions(),mq=matchingQuestions();order=[...(quizMode==='city'?cq:quizMode==='read'?rq:quizMode==='why'?wq:quizMode==='region'?gq:quizMode==='match'?mq:[...cq,...rq,...wq,...gq,...mq])];for(let i=order.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}qi=0;score=0;question();document.querySelectorAll('[data-quizmode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.quizmode===quizMode))}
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

const content=makeContent(allCities);
const levelTag=l=>'<span class="level '+l+'">'+levels[l]+'</span>';
const icon=id=>'<svg viewBox="0 0 42 42" aria-hidden="true">'+genreIcons[id]+'</svg>';
function genreTile(g){return '<a href="'+linkTo('#/climate')+'" class="genre available">'+icon(g[0])+'<div><strong>'+g[1]+'</strong><span class="availability">'+content.length+' コンテンツ</span><p class="genre-summary">日本の6つの気候・全国30都市の雨温図</p></div></a>'}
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
let hits=cityHits.length+cs.length+gs.length;$('searchHeading').textContent='検索結果（'+hits+'件）';
let results=cityHits.length?'<h4 class="result-group">都市・観測地点（'+cityHits.length+'件）</h4>'+cityRows:'';
if(cs.length||gs.length)results+='<h4 class="result-group">テーマ・ジャンル</h4>';
results+=cs.map(c=>{let reason=match(c.title+' '+c.desc)?'タイトル・概要に該当':match(c.keys)?'収録都市・学習キーワードに該当':'コラム・学習内容に該当';return '<a class="result" href="'+linkTo('#/climate/'+c.id)+'"><div class="tile-text"><p>気候編　'+levelTag(c.level)+'</p><strong>'+c.title+'</strong><p>'+reason+'</p></div><span class="tile-arrow">›</span></a>'}).join('');
results+=gs.map(g=>'<a class="result" href="'+linkTo('#/climate')+'"><div class="tile-text"><p>ジャンル ｜ 学習キーワードに該当</p><strong>'+g[1]+'</strong></div><span class="tile-arrow">›</span></a>').join('');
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
 let top=(s.artFile?'<img class="story-art" width="640" height="278" src="'+(window.ATLAS_ROOT||'./')+s.artFile+'?v=1.0" alt="'+s.artAlt+'">':s.art);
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
function route(){const bits=(location.hash||entryRoute).replace(/^#\/?/,'').split('/').filter(Boolean);const old=['compare','heat','quiz'].includes(bits[1]);const c=bits[0]==='climate'?content.find(c=>c.id===(old?'overview':bits[1])):null;const onClimate=bits[0]==='climate'&&!c;const home=!onClimate&&!c; const rain=c&&['overview','appliedRain'].includes(c.id), tab=rain?(old?bits[1]:(rainViews[bits[2]]?bits[2]:'read')):null;
switchScope(!!(c&&c.id==='appliedRain'));updateScaleNotes();$('home').hidden=!home;$('climateHome').hidden=!onClimate;$('contentRoute').hidden=!c;$('sources').hidden=home;$('rainHead').hidden=!rain;
document.querySelectorAll('.pane').forEach(p=>p.hidden=!c||p.id!==(rain?rainViews[tab]:c.id));
document.querySelectorAll('[data-rain]').forEach(a=>{if(a.dataset.rain===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
if(rain&&tab==='read')renderRead();if(rain&&tab==='compare'&&bits[3])storyPreset(bits);
if(rain&&tab==='map'&&validCity(bits[3]||''))choose(+bits[3]);
$('header').classList.toggle('compact',!home);$('headerSub').textContent=home?'':'気候編';$('headerEdition').textContent='地図とデータで、日本を読み解く。';$('breadcrumb').hidden=home;$('breadcrumb').classList.toggle('content-crumb',!!c);
$('breadcrumb').innerHTML=home?'':'<a href="'+linkTo('#/')+'">アトラス</a><span>›</span>'+(c?'<a href="'+linkTo('#/climate')+'">気候編</a><span>›</span><span>'+c.title+'</span>':'<span>気候編</span>');
$('activeLevel').innerHTML=c?levelTag(c.level):'';document.title=home?'日本地理アトラス':c?c.title+'｜日本地理アトラス':'気候編｜日本地理アトラス';
if(onClimate)listContent();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
document.querySelectorAll('a[href^="#/"]').forEach(a=>a.setAttribute('href',linkTo(a.getAttribute('href'))));
listContent();route();
