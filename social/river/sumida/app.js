const {bridges,events,regions,landmarks,facilities,roads,scenery,bridgeDetails={},bridgeDetailSources={}}=ROUTE_DATA;
const photos=PHOTO_DATA;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function photoCredit(p){const link=(url,label)=>url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':esc(label);return link(p.source_url,'写真：'+(p.attribution||p.author))+' ｜ '+link(p.license_url,p.license)}
function photoSource(p){return p.source_url&&p.source_title?'原作品：<a href="'+esc(p.source_url)+'" target="_blank" rel="noopener noreferrer">'+esc(p.source_title)+'</a>':''}
function photoDate(p){const raw=String(p.date||'不明');const iso=raw.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);if(iso){return Number(iso[1])+'年'+Number(iso[2])+'月'+(iso[3]?Number(iso[3])+'日':'')+(raw.includes('画像説明による')?'（画像説明による）':'')}const m=raw.match(/(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/);if(m){const months=['January','February','March','April','May','June','July','August','September','October','November','December'];return m[3]+'年'+(months.indexOf(m[2])+1)+'月'+Number(m[1])+'日'+(raw.includes('upload date')?'（公開日）':'')}return raw}
function photoImg(p){const file=p.file+(p.revision?'?v='+encodeURIComponent(p.revision):'');return '<img src="'+esc(file)+'" width="'+p.width+'" height="'+p.height+'" alt="'+esc(p.title)+'の写真" loading="lazy" decoding="async">'}
function photoFigure(name){let p=photos[name];if(!p)return '';return '<figure class="photo-figure">'+photoImg(p)+'<figcaption><strong>'+esc(p.title)+'</strong><br>'+photoCredit(p)+(photoSource(p)?'<br>'+photoSource(p):'')+'<br>撮影・公開情報：'+esc(photoDate(p))+'<br>'+esc(p.changes)+(p.original_url?'<br><a href="'+esc(p.original_url)+'" target="_blank" rel="noopener noreferrer">元画像を開く</a>':'')+'</figcaption></figure>'}
function photoButton(name,label){return photos[name]?'<button class="photo-link" type="button" data-photo="'+esc(name)+'">'+esc(label||'写真を見る')+' ↗</button>':''}
document.getElementById('photo-sources').innerHTML=Object.values(photos).map(p=>'<li><strong>'+esc(p.title)+'</strong> ｜ '+photoCredit(p)+(photoSource(p)?'<br>'+photoSource(p):'')+'<br>'+esc(photoDate(p))+' ｜ '+esc(p.changes)+'</li>').join('');

const $=id=>document.getElementById(id), n=i=>String(i+1).padStart(2,'0');
// External SVGs are reused in the scroll and detail views.
function externalArt(art,cls=''){
  return '<img class="external-art '+cls+'" src="'+esc(art.src)+'" width="'+art.width+'" height="'+art.height+'" alt="'+esc(art.alt)+'" decoding="async">';
}
function bridgeArt(i){return externalArt(bridgeArtwork[i],'structure individual')}
function mapPlace(place,side){const parts=place.split('・');const district=parts.shift()||'';const town=parts.join('・');return '<div class="map-place"><span class="district">'+side+' ｜ '+district+'</span><strong class="town">'+(town||district)+'</strong></div>'}
function bank(place,side,description){return '<div class="bank"><span class="bank-head">'+esc(side)+'<strong>'+esc(place)+'</strong></span>'+(description?'<span class="bank-body">'+esc(description)+'</span>':'')+'</div>'}
function transport(e){const [t,name,side,desc,color,secondary]=e;const underground=t==='tunnel';let line=underground?'<path d="M2 23H398" fill="none" stroke="'+color+'" stroke-width="6" stroke-dasharray="10 6" stroke-linecap="round"/>':'<path d="M0 31H400M0 37H400" stroke="#8a9892" stroke-width="1.5"/>'+Array.from({length:27},(_,i)=>'<path d="M'+i*15+' 29v10" stroke="#a0a49a" stroke-width="1.5"/>').join('')+'<rect x="138" y="10" width="124" height="20" rx="5" fill="#f8f7ee" stroke="#74888c"/><path d="M141 26H259" stroke="'+color+'" stroke-width="5"/>'+(secondary?'<path d="M142 22H258" stroke="'+secondary+'" stroke-width="2"/>':'')+Array.from({length:8},(_,i)=>'<rect x="'+(145+i*14)+'" y="13" width="10" height="7" rx="1" fill="#7397a2"/>').join('');
const [left,right]=desc.split(' ↔ ');
const station=(stationName,bank)=>'<div class="station-sign '+bank+'"><strong>'+stationName+'</strong><span class="station-band" style="background:'+color+'">'+(secondary?'<i style="background:'+secondary+'"></i>':'')+'</span></div>';
return '<div class="transport '+t+'"><div class="transport-top"><span class="mini-route"><i style="background:'+color+'"></i>'+name+'</span><span class="mini-kind">'+(underground?'河底トンネル':'鉄道橋')+'</span>'+station(right,'left')+station(left,'right')+'</div><svg viewBox="0 0 400 42" role="img" aria-label="'+(underground?'河底トンネル':'鉄道橋')+'の模式図">'+line+'</svg></div>'}
function event(e){const [t,name,side,desc]=e;if(t==='rail'||t==='tunnel')return transport(e);if(t==='branch'&&name==='神田川')return '<div class="event branch left yanagi-branch"><div class="event-label">神田川 合流</div><svg viewBox="0 0 400 90" preserveAspectRatio="none" role="img" aria-label="画面左の神田川が隅田川に合流する地点と柳橋、屋形船の模式図"><path d="M-15 36H90Q148 36 205 63" stroke="#a8bda7" stroke-width="44" fill="none"/><path d="M-15 36H90Q148 36 205 63" stroke="#91bdcb" stroke-width="36" fill="none"/><path d="M-5 36H79Q143 36 196 58" stroke="#d5e8e4" stroke-width="1.3" fill="none" stroke-dasharray="9 9"/><g transform="translate(96 40) rotate(12)"><path d="M-6 -29H6V29H-6Z" fill="#587b65" stroke="#355c50" stroke-width="1.5"/><path d="M-15 -29Q-32 0 -15 29M15 -29Q32 0 15 29" fill="none" stroke="#4d745e" stroke-width="4"/><path d="M-15 -24H-6M-22 -12H-6M-23 0H-6M-22 12H-6M-15 24H-6M15 -24H6M22 -12H6M23 0H6M22 12H6M15 24H6" stroke="#426853" stroke-width="1.5"/></g><g transform="translate(34 36)"><path d="M-18 -5Q0 -11 22 0Q0 11 -18 5Z" fill="#826a4e" stroke="#655840" stroke-width="1"/><rect x="-11" y="-5" width="23" height="10" rx="2" fill="#d2bc90"/><path d="M-12 -6H12M-12 6H12M-4 -5V5M4 -5V5" stroke="#655e4b" stroke-width="1.1"/></g></svg><small><b>柳橋</b>・屋形船の水辺<br>神田川の河口に架かる橋</small></div>';let svg=t==='road'?'<svg viewBox="0 0 400 45"><rect x="0" y="20" width="400" height="15" fill="#969d99"/><path d="M0 27H400" stroke="#fff" stroke-width="1.5" stroke-dasharray="10 8"/><rect x="184" y="21" width="30" height="11" rx="3" fill="#f5eee1"/></svg>':t==='branch'?'<svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="'+(side==='右'?'M0 14 Q135 12 200 54':'M400 14 Q265 12 200 54')+'" stroke="#86b7cc" stroke-width="18" fill="none"/><path d="'+(side==='右'?'M0 14 Q135 12 200 54':'M400 14 Q265 12 200 54')+'" stroke="#e2f2f4" stroke-width="1.5" fill="none"/></svg>':'<svg viewBox="0 0 400 45"><path d="M0 32H400M0 39H400" stroke="#6f8182" stroke-width="2"/>'+Array.from({length:27},(_,i)=>'<path d="M'+i*15+' 30v11" stroke="#a0a49a" stroke-width="2"/>').join('')+'<rect x="135" y="12" width="130" height="20" rx="5" fill="#e8f1ed" stroke="#73898b"/><path d="M138 28h124" stroke="#398a91" stroke-width="4"/>'+Array.from({length:8},(_,i)=>'<rect x="'+(142+i*15)+'" y="16" width="11" height="8" rx="1" fill="#719ca8"/>').join('')+'</svg>';return '<div class="event '+t+(t==='branch'?(side==='左'?' right':' left'):'')+'"><div class="event-label">'+name+'</div>'+svg+'<small>'+desc+'</small></div>'}


function detailedLandmarkArt(kind){return externalArt(detailedLandmarks[kind])}
function landArt(k){
if(detailedLandmarks[k])return detailedLandmarkArt(k);

const sky='<rect width="160" height="98" fill="#dceae4"/><path d="M0 72 Q45 59 86 71T160 66V98H0Z" fill="#adc6ad"/><path d="M0 85Q45 78 88 85T160 81V98H0Z" fill="#84aebd"/>';
const roof=(x,y,w)=>'<path d="M'+x+' '+y+'l'+w/2+' -14 '+w/2+' 14Z" fill="#365b4c"/><rect x="'+(x+5)+'" y="'+y+'" width="'+(w-10)+'" height="27" fill="#d5b489"/>';
let a='';
if(k==='gate')a='<path d="M14 76H148M20 76V20H142V76M60 20V76M101 20V76" fill="none" stroke="#a54f42" stroke-width="7"/><rect x="24" y="36" width="31" height="27" fill="#b87b6c"/><rect x="65" y="36" width="31" height="27" fill="#b87b6c"/><rect x="106" y="36" width="31" height="27" fill="#b87b6c"/>';
if(k==='park'||k==='sakura'||k==='garden'){let c=k==='sakura'?'#d3a5ac':'#6f9775';a='<path d="M0 74L160 74" stroke="#e9dfc3" stroke-width="8"/>';[20,49,111,141].forEach((x,i)=>a+='<path d="M'+x+' 70V42" stroke="#7c6853" stroke-width="4"/><circle cx="'+x+'" cy="'+(34+i%2*10)+'" r="19" fill="'+c+'"/>');if(k==='garden')a+='<ellipse cx="85" cy="80" rx="29" ry="10" fill="#82b1be"/><path d="M61 82Q85 53 109 82" stroke="#9c7651" stroke-width="5" fill="none"/>'}
if(k==='temple'||k==='shrine'){a=roof(30,42,100)+'<rect x="42" y="45" width="76" height="32" fill="#ad5145"/><path d="M48 74V49M112 74V49" stroke="#e0c19c" stroke-width="5"/>';if(k==='shrine')a='<path d="M37 74V24M123 74V24M20 24H140M28 35H132" stroke="#a65042" stroke-width="9"/><path d="M14 17H146" stroke="#37584a" stroke-width="5"/>';else a+='<rect x="70" y="47" width="20" height="25" rx="8" fill="#e6bb74"/>'}
if(k==='town'||k==='poet'){a=roof(12,49,43)+roof(55,42,55)+roof(110,50,43);if(k==='poet')a+='<circle cx="81" cy="55" r="6" fill="#d5b58d"/><path d="M70 52L81 40 92 52Z" fill="#9d805c"/><path d="M81 60V84M81 65L69 77M81 83L72 95M81 83L90 95" stroke="#395b66" stroke-width="5" stroke-linecap="round"/>'}
if(k==='arena')a='<path d="M16 45L80 14 144 45Z" fill="#4f7561"/><rect x="26" y="45" width="108" height="33" fill="#d5c9ad"/><path d="M37 48V78M60 48V78M100 48V78M123 48V78" stroke="#889488" stroke-width="4"/>';
if(k==='skyline')a='<path d="M6 74V48H25V74M29 74V21H54V74M61 74V8H86V74M92 74V30H115V74M122 74V43H152V74" fill="#8aa3a1"/>'+roof(4,70,49)+roof(105,66,49);
if(k==='fireworks'){a='<rect width="160" height="76" fill="#2f5266"/>';[[45,30,'#f0c373'],[108,22,'#db9d98'],[82,49,'#e9d9ac']].forEach(([x,y,c])=>{for(let i=0;i<12;i++){const t=i*Math.PI/6;a+='<path d="M'+(x+6*Math.cos(t))+' '+(y+6*Math.sin(t))+'L'+(x+21*Math.cos(t))+' '+(y+21*Math.sin(t))+'" stroke="'+c+'" stroke-width="1.5"/>'}});a+='<path d="M15 85H145" stroke="#e2c288" stroke-width="2"/>'}
return '<svg viewBox="0 0 160 98" role="img" aria-label="名所のイメージイラスト">'+sky+a+'</svg>'}
function bankArt(kind){
const tree=(x,y,c='#86a384')=>'<path d="M'+x+' '+(y+23)+'v-15" stroke="#8b795d" stroke-width="2.5"/><circle cx="'+x+'" cy="'+y+'" r="11" fill="'+c+'"/><circle cx="'+(x-7)+'" cy="'+(y+5)+'" r="7" fill="'+c+'"/>';
const house=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1" fill="#d8c5a3"/><path d="M'+(x-3)+' '+y+'l'+(w/2+3)+' -10 '+(w/2+3)+' 10Z" fill="#718178"/><path d="M'+(x+w*.25)+' '+(y+7)+'v7m'+(w*.5)+' -7v7" stroke="#f6edda" stroke-width="4"/>';
const building=(x,y,w,h,c)=>{let a='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="1"/>';for(let j=y+5;j<y+h-4;j+=8)for(let i=x+5;i<x+w-3;i+=8)a+='<rect x="'+i+'" y="'+j+'" width="4" height="3" fill="#f3eee0" opacity=".85"/>';return a};
let g='<path d="M8 62Q40 57 78 61T152 60" fill="none" stroke="#a5b49b" stroke-width="2" stroke-linecap="round"/>';
if(kind==='grass'||kind==='trees'||kind==='sakura'||kind==='garden'||kind==='terrace'||kind==='flowers'){
 g+='<path d="M7 60Q35 38 69 51T153 52V61H7Z" fill="#d7e1bf"/>';
 if(kind==='garden')g+='<ellipse cx="80" cy="54" rx="39" ry="9" fill="#9bc0c8"/><path d="M64 54Q80 39 96 54" stroke="#a88d6b" fill="none" stroke-width="4"/>';
 if(kind==='terrace'||kind==='flowers')g+='<path d="M9 54Q80 44 151 54" stroke="#cdbda1" fill="none" stroke-width="7"/><path d="M10 49Q80 39 150 49" stroke="#fff9e9" fill="none" stroke-width="1"/><path d="M36 42h16v-4H36zM39 42v5m10-5v5" stroke="#997f62" stroke-width="2" fill="#ac9272"/>';
 for(let i=0;i<(kind==='grass'?2:4);i++)g+=tree(24+i*37,kind==='grass'?44:25+(i%2)*6,kind==='sakura'?'#d2a4ac':['#8eaa82','#779779'][i%2]);
 if(kind==='flowers')for(let i=0;i<12;i++)g+='<circle cx="'+(12+i*12)+'" cy="'+(58-i%2*4)+'" r="2.4" fill="'+['#c88383','#dfba67','#a593bb'][i%3]+'"/>';
}else if(kind==='houses'||kind==='museum'||kind==='walk'){
 g+=house(11,35,34,24)+house(52,30,44,29)+house(103,39,44,20);
 if(kind==='museum')g+='<rect x="52" y="27" width="44" height="31" fill="#b5c7bf"/><path d="M56 35H92M56 42H92" stroke="#f5f1e5" stroke-width="4"/>';
 if(kind==='walk')g+='<path d="M8 55H152" stroke="#9c9a83" stroke-width="7"/><path d="M10 49H150M20 49v7m25-7v7m25-7v7m25-7v7m25-7v7" stroke="#677c74" stroke-width="2"/>';
}else if(kind==='apartments'||kind==='offices'){
 g+=building(17,29,28,31,'#aebdb7')+building(50,8,30,52,'#8ea9ac')+building(86,19,29,41,'#c4c6b5')+building(120,36,25,24,'#a5b2a7')+tree(10,44);
}else if(kind==='wheel'){
 g+='<path d="M53 60L80 29 107 60" stroke="#748f89" fill="none" stroke-width="3"/><circle cx="80" cy="29" r="25" fill="none" stroke="#789a97" stroke-width="2"/>';
 for(let i=0;i<8;i++){let a=i*Math.PI/4,x=80+25*Math.cos(a),y=29+25*Math.sin(a);g+='<path d="M80 29L'+x+' '+y+'" stroke="#a4b7ae" stroke-width="1"/><rect x="'+(x-4)+'" y="'+(y-3)+'" width="8" height="7" rx="2" fill="'+['#c98b82','#e4bd70','#8baab9','#90aa80'][i%4]+'"/>'}
 g+=tree(28,42)+tree(135,42)
}else if(kind==='torii'){g+='<path d="M53 59V21M107 59V21M36 18Q80 23 124 18M43 31H117" stroke="#ac6a55" stroke-width="5" fill="none"/>'+tree(23,36)+tree(138,36)}
else if(kind==='snack'){g+='<ellipse cx="80" cy="48" rx="48" ry="11" fill="#c9c0a7"/><path d="M45 50Q30 21 68 17Q96 21 85 48Z" fill="#77906a"/><ellipse cx="64" cy="33" rx="20" ry="13" fill="#d8aba8"/><path d="M86 53Q77 25 117 21Q137 31 122 50Z" fill="#81966d"/><ellipse cx="105" cy="37" rx="19" ry="12" fill="#dab2ac"/>'}
else if(kind==='poet'){g+=tree(25,34)+tree(132,35)+'<path d="M56 60L72 36 88 60Z" fill="#ad9572"/><path d="M74 19l-14 14h28Z" fill="#ac9470"/><circle cx="74" cy="35" r="5" fill="#c8a884"/><path d="M74 40v13l-7 8m7-8 8 8m-8-15 16-3" stroke="#657e76" stroke-width="4" fill="none" stroke-linecap="round"/>'}
return '<svg viewBox="0 0 160 66" aria-hidden="true">'+g+'</svg>'}
// Unframed shore vignettes. They describe landscape character, not exact buildings.
// The promenade/river edge is mirrored to face the actual bank.
function waterfrontArt(kind,side){
 const tree=(x,y,r=10,c='#7e9d78')=>`<g><ellipse cx="${x+4}" cy="${y+23}" rx="${r+4}" ry="3" fill="#83947a" opacity=".2"/><path d="M${x} ${y+1}v23" stroke="#8c795b" stroke-width="2.3"/><ellipse cx="${x}" cy="${y-1}" rx="${r}" ry="${r*.92}" fill="${c}"/><ellipse cx="${x-r*.38}" cy="${y-r*.3}" rx="${r*.64}" ry="${r*.62}" fill="#c6d5a4" opacity=".47"/><ellipse cx="${x+r*.54}" cy="${y+2}" rx="${r*.65}" ry="${r*.67}" fill="${c}"/></g>`;
 const house=(x,y,w,h,c='#e2d7bb',roof='#6b827c')=>`<g><path d="M${x} ${y}l7 -4h${w}l-7 4z" fill="#c8c2ad"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><path d="M${x+w} ${y}l7 -4v${h}l-7 4z" fill="#b4b7a9"/><path d="M${x-3} ${y+1}l${w/2+3} -10 ${w/2+3} 10z" fill="${roof}"/><path d="M${x+5} ${y+8}h7v6h-7zM${x+w-12} ${y+8}h7v6h-7z" fill="#8eaaa9"/><path d="M${x+w/2-3} ${y+h}v-9h6v9" fill="#9d876b"/></g>`;
 const block=(x,y,w,h,c,glass=false)=>{let a=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}"/><path d="M${x+w} ${y}l7 -4v${h}l-7 4z" fill="#819e9d"/><path d="M${x} ${y}l7 -4h${w}l-7 4z" fill="#e2e3ce"/>`;for(let yy=y+6;yy<y+h-4;yy+=7){if(glass)a+=`<path d="M${x+3} ${yy}h${w-6}" stroke="#dbe8e1" stroke-width="2.5"/>`;else for(let xx=x+4;xx<x+w-3;xx+=8)a+=`<rect x="${xx}" y="${yy}" width="4.8" height="3.8" fill="#edf0df"/>`}return a};
 const person=(x,y,c='#737f89')=>`<circle cx="${x}" cy="${y}" r="2" fill="#c99d77"/><path d="M${x} ${y+3}v6m0-4l-3 3m3-3l3 3m-3 1l-2 5m2-5l3 5" stroke="${c}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
 const bench=(x,y)=>`<path d="M${x} ${y}h19m-17 4h15m-13 0v4m11-4v4" stroke="#988468" stroke-width="2" fill="none" stroke-linecap="round"/>`;
 const reeds=(x,y)=>`<path d="M${x} ${y}l-4 -8m4 8v-11m0 11l5 -7" fill="none" stroke="#8ca578" stroke-width="1.3" stroke-linecap="round"/>`;
 const bicycle=(x,y)=>`<g stroke="#617e81" stroke-width="1.15" fill="none"><circle cx="${x}" cy="${y}" r="4"/><circle cx="${x+12}" cy="${y}" r="4"/><path d="M${x} ${y}l5-7 7 7h-7l-3-4m3-3h3m4 7l-2-9h3"/></g>`;
 const ground='<path d="M2 72Q60 64 118 72T238 68L238 77H2Z" fill="#cad4b3"/><path d="M5 73Q65 70 112 74T235 70" stroke="#91a58b" stroke-width="1.3" fill="none"/>';
 const levee='<path d="M4 63Q39 55 77 60T151 58L207 52 237 60V75H4Z" fill="#d8e2bc"/><path d="M3 66Q65 58 120 66T237 58" stroke="#f4ecd7" stroke-width="6" fill="none"/><path d="M3 70Q65 62 120 70T237 62" stroke="#b7c79e" stroke-width="1.2" fill="none"/>';
 const promenade='<path d="M3 61Q72 57 130 61L237 49V72L130 78H3Z" fill="#d9cab0"/><path d="M3 64Q72 60 130 64L237 53" fill="none" stroke="#f9f4e3" stroke-width="2"/><path d="M4 76H130L237 66" stroke="#7b9597" fill="none" stroke-width="2"/>'+Array.from({length:15},(_,i)=>{let x=6+i*16,y=x<130?76:76-(x-130)*10/107;return `<path d="M${x} ${y}v-7" stroke="#71898a" stroke-width="1.2"/>`}).join('');
 let g=ground;
 if(['grass','trees','meadow','levee','sports','sakura','garden','terrace','flowers','parkview'].includes(kind)){
   g+=levee;
   if(kind==='meadow'||kind==='grass'){g+='<path d="M22 56Q50 29 104 46T188 47V59H22Z" fill="#b8cba0"/>';g+=tree(25,35,13)+tree(54,40,10)+tree(166,35,13);[105,125,192,211].forEach((x,i)=>g+=reeds(x,65-i%2*3));g+=person(81,60)+bicycle(140,66)}
   else if(kind==='sports'){g+='<path d="M35 42h120l19 14H48Z" fill="#a9c18e" stroke="#f9f2dd" stroke-width="1.5"/><path d="M103 42v14M83 49h40" stroke="#f9f2dd" stroke-width="1.1"/><path d="M39 43h10v9H39zM145 44h10v9h-10z" stroke="#faf6e7" fill="none"/>'+tree(22,35,10)+tree(185,32,13)+person(90,48,'#c88967')+person(125,48,'#6086a1')}
   else if(kind==='garden'){g+='<path d="M25 55Q40 35 90 40T153 56Q135 70 65 65Z" fill="#88b2bd"/><path d="M55 57Q80 34 105 54" stroke="#a18e6e" fill="none" stroke-width="4"/><path d="M60 52Q80 37 101 50" stroke="#f0dfb9" fill="none" stroke-width="1.3"/>';g+=tree(23,32,13)+tree(147,33,13)+tree(195,36,11)}
   else if(kind==='sakura'){[24,61,100,144,184].forEach((x,i)=>g+=tree(x,30+(i%2)*5,15,i%2?'#d3a0a9':'#deb6b8'));g+=person(109,55)+person(125,56,'#a77d75')}
   else {g+=promenade;[25,73,136,191].forEach((x,i)=>g+=tree(x,30+i%2*8,kind==='trees'?14:10,i%2?'#8da781':'#759778'));g+=bench(45,53)+person(109,54)+bicycle(174,60);if(kind==='flowers')for(let i=0;i<15;i++)g+=`<circle cx="${12+i*13}" cy="${72-i%2*3}" r="2" fill="${['#c68d8d','#e7c77b','#ac9abd'][i%3]}"/>`;}
 }else if(['houses','residential','shopping','walk','apartments','offices','towers','warehouse','downtown','bayfront'].includes(kind)){
    if(kind==='houses'||kind==='residential'){g+=house(10,32,36,29)+house(52,38,33,23,'#e3c9a6','#a18c76')+house(92,29,43,32,'#d0d3bc')+house(142,40,34,21,'#dec9b1','#7c918b')+tree(190,41,13);}
    if(kind==='shopping'||kind==='downtown'){g+=house(9,29,43,33,'#ddc7a4','#687f78')+house(58,27,42,35,'#e5ded0','#a18b79')+house(108,32,40,30,'#c6cec0')+block(162,14,40,48,'#a8bcbb');[10,59,109].forEach((x,i)=>g+=`<path d="M${x} 48h42l-3 6h-36z" fill="${['#b87e6b','#74968c','#c2a361'][i]}"/><path d="M${x+5} 48v5m9-5v5m9-5v5m9-5v5" stroke="#f6e5cc" stroke-width="2"/>`);g+=person(80,59)+person(100,59,'#ae886e')}
    if(kind==='walk'){g+=block(18,30,39,30,'#abbfb7')+block(67,18,45,42,'#9db3b5',true)+block(124,32,38,28,'#c3d0c5')+tree(179,41,11)+person(95,60)}
    if(kind==='warehouse'){g+='<path d="M12 38l45-15 44 15v24H12zM105 40l44-14 48 14v22h-92z" fill="#b9c4ba"/><path d="M12 38l45-15 44 15M105 40l44-14 48 14" stroke="#728c89" stroke-width="4" fill="none"/><path d="M25 47h28v15H25zm98 0h25v15h-25z" fill="#899f9b"/>';g+=tree(211,40,9)}
    if(kind==='apartments'||kind==='offices'){g+=block(14,32,27,30,'#c7cfc0')+block(47,15,38,47,'#a6bcb9',kind==='offices')+block(92,24,36,38,'#c1c6b5')+block(137,15,35,47,'#89a8ad',true)+block(180,35,30,27,'#c3ccc0')+tree(225,41,10)}
    if(kind==='towers'||kind==='bayfront'){g+=block(8,34,28,28,'#a6bfbe',true)+block(39,15,30,47,'#aec4c3',true)+block(76,6,36,56,'#8aa8b0',true)+block(117,20,29,42,'#c1c9c3')+block(154,10,34,52,'#9bb5be',true)+block(195,31,28,31,'#b6cac9',true)}
    g+=promenade+tree(17,50,8)+tree(217,44,8)+person(99,61);
 }else return null;
 return '<svg viewBox="0 0 240 80" aria-hidden="true" focusable="false"><g'+(side==='左'?' transform="translate(240 0) scale(-1 1)"':'')+'>'+g+'</g></svg>';
}

function bankScene(item){const [side,kind,label]=item;return '<figure class="bank-scene'+(!label?' unlabelled':'')+'">'+(waterfrontArt(kind,side)||bankArt(kind))+(label?'<figcaption>'+esc(label)+'</figcaption>':'')+'</figure>'}
function landmarkItem([side,name,place,desc,kind]){
let signature=kind==='tower',detailed=!!detailedLandmarks[kind],food=['monja','chanko'].includes(kind),cls=signature?'tower':food?'food':detailed?'detailed-place':'sketch';
let art=landArt(kind);
if(detailed||signature)art='<button class="art-zoom" type="button" data-art="'+kind+'" aria-label="'+esc(name)+'のSVGを拡大">'+art+'<span aria-hidden="true">＋</span></button>';
if(cls==='sketch'){art=art.replace(/<rect width="160" height="98" fill="#dceae4"\/>/,'').replace(/<path d="M0 72[^>]*\/>/,'').replace(/<path d="M0 85[^>]*\/>/,'')}
return '<article class="landmark-card '+cls+'">'+art+'<div class="lmtext"><strong>'+esc(name)+'</strong><small>'+esc(place)+'</small><p>'+esc(desc)+'</p>'+(kind==='monja'?photoButton(name,'街並みの写真'):kind==='rivercity'?photoButton('石川島・佃島','水辺の写真'):photoButton(name,'写真を見る'))+'</div></article>'}
function landmarkRow(items=[],scenes=[]){
if(!items.length&&!scenes.length)return '';
return '<div class="landmarks'+(items.length?'':' scenery-only')+(items.some(x=>x[4]==='tower')?' signature':'')+'">'+['右','左'].map(side=>{let a=items.filter(x=>x[0]===side),b=scenes.filter(x=>x[0]===side); return a.length||b.length?'<div class="landmark-bank '+(side==='左'?'east':'west')+'">'+a.map(landmarkItem).join('')+b.map(bankScene).join('')+'</div>':''}).join('')+'</div>'}


function hwySign(num,label){return '<span class="hwy-sign"><b>'+num+'</b><span>'+label+'</span></span>'}
function sectionStart(i){let h=(i>=10&&i<=17)?'east':(i>=18&&i<=20)?'west':'';const label=[10,13,16,18,20].includes(i);return '<div class="route-section">'+(h?'<div class="hwy '+h+'" aria-hidden="true"></div>':'')+(label?'<div class="hwy-label '+h+'">'+hwySign(6,i===20?'向島線・箱崎JCT':'首都高 向島線')+'</div>':'')}

function highwayTerminal(side){const enter=side==='east';const d=enter?'M100 31H34Q0 31 0 60V83':'M100 0V22Q100 48 65 48H0';const arrow=enter?'M89 23L100 31L89 39':'M11 40L0 48L11 56';return '<div class="hwy-terminal '+side+'"><svg viewBox="0 0 100 83" preserveAspectRatio="none" role="img" aria-label="'+(enter?'堀切JCT方面から川沿いへ':'箱崎JCTから江戸橋JCT方面へ')+'"><path d="'+d+'" fill="none" stroke="#e6e0cc" stroke-width="16" vector-effect="non-scaling-stroke"/><path d="'+d+'" fill="none" stroke="#59636a" stroke-width="12" vector-effect="non-scaling-stroke"/><path d="'+d+'" fill="none" stroke="#fff1d5" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/><path d="'+arrow+'" fill="none" stroke="#fff1d5" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'+hwySign(6,enter?'堀切JCT方面 →':'← 江戸橋JCT方面')+'</div>'}

function junction(){return '<div class="hwy-junction"><div class="jct-label">両国JCT<small>両国大橋</small></div><svg viewBox="0 0 100 94" preserveAspectRatio="none" role="img" aria-label="向島線が川を渡り、小松川線が分岐する模式図"><path d="M88 0V16Q88 32 50 47T12 78V94M50 47Q75 47 100 47" fill="none" stroke="#f4f1e6" stroke-width="19" vector-effect="non-scaling-stroke"/><path d="M88 0V16Q88 32 50 47T12 78V94M50 47Q75 47 100 47" fill="none" stroke="#59636a" stroke-width="12" vector-effect="non-scaling-stroke"/><path d="M88 0V16Q88 32 50 47T12 78V94M50 47Q75 47 100 47" fill="none" stroke="#fff1d5" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/></svg>'+hwySign(7,'小松川線 →')+'</div>'}
const dockArt='<svg viewBox="0 0 36 38" aria-hidden="true"><path d="M3 25H33L28 32H9Z" fill="#4786a3"/><rect x="10" y="14" width="17" height="11" rx="2" fill="#e2f0ef" stroke="#4786a3"/><path d="M15 17V22M21 17V22M2 35Q6 33 10 35T18 35T26 35T34 35" fill="none" stroke="#4786a3" stroke-width="2"/><path d="M5 9V23M5 10H16" stroke="#6b8b85" stroke-width="2"/></svg>';
const gateArt='<svg viewBox="0 0 36 38" aria-hidden="true"><path d="M2 32H34" stroke="#8eb8c9" stroke-width="6"/><path d="M5 31V7H31V31M18 7V31" fill="none" stroke="#907655" stroke-width="4"/><rect x="8" y="13" width="8" height="13" fill="#bdab83"/><rect x="20" y="13" width="8" height="13" fill="#bdab83"/><path d="M3 7H33" stroke="#647d70" stroke-width="4"/></svg>';
const busArt='<svg class="facility-boat" viewBox="0 0 32 60" aria-label="水上バスの模式図" role="img"><path d="M16 2Q3 8 4 44L9 55H23L28 44Q29 8 16 2Z" fill="#f9faf3" stroke="#36788d" stroke-width="1.5"/><rect x="8" y="17" width="16" height="25" rx="4" fill="#668e9b"/><path d="M16 18V41M8 25H24M8 34H24" stroke="#cde3e5" stroke-width="1.5"/><path d="M9 56L6 60M23 56L26 60" stroke="#e4f0ec" stroke-width="2"/></svg>';
function facilityRows(items){return (items||[]).map(([type,side,name,desc])=>'<div class="facilities"><div class="facility '+type+' '+(side==='左'?'east':'west')+'" style="grid-row:1">'+(type==='dock'?dockArt:gateArt)+'<div><strong>'+name+'</strong><small>'+desc+'</small>'+(name==='浅草乗船場'?photoButton('隅田川の水上バス','水上バスの写真'):'')+'</div></div>'+(type==='dock'?busArt:'')+'</div>').join('')}

function panorama(k){const [title,loc,desc,art]=panoramaData[k];return '<figure class="panorama"><button class="art-zoom" type="button" data-panorama="'+k+'" aria-label="'+esc(title)+'を拡大">'+externalArt(art)+'<span aria-hidden="true">＋</span></button><figcaption><div><strong>'+esc(title)+'</strong><small>'+esc(loc)+'</small></div><p>'+esc(desc)+'</p></figcaption></figure>'}
function openPanorama(k,el){const [title,loc,desc,art]=panoramaData[k];trigger=el;$('detail-title').textContent=title;$('detail-sub').textContent=loc+' ・ オリジナルSVG';$('detail-body').innerHTML='<div class="art-detail">'+externalArt(art)+'</div><p>'+esc(desc)+'</p><p>実際の景観をモチーフに構成したイメージイラストです。視点・配置・縮尺は簡略化しています。</p>';detail.showModal();detail.scrollTop=0;$('close').focus({preventScroll:true})}

let out='<svg class="river-backdrop" id="river-backdrop" aria-hidden="true"></svg><div class="fork-map"><svg viewBox="0 0 400 190" preserveAspectRatio="none" role="img" aria-label="上流側に旧岩淵水門、下流側に現役の岩淵水門を示す荒川と隅田川の分派模式図"><defs><linearGradient id="fork-water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9dc9d8"/><stop offset=".5" stop-color="#6daac3"/><stop offset="1" stop-color="#8bbacf"/></linearGradient></defs><rect width="400" height="190" fill="#f4f1e6"/><path d="M-30 40Q85 35 172 50T430 46" stroke="#c1d0b4" stroke-width="80" fill="none"/><path d="M-30 40Q85 35 172 50T430 46" stroke="url(#fork-water)" stroke-width="63" fill="none"/><path d="M174 45Q194 75 200 104V194" stroke="#a8c5bc" stroke-width="52" fill="none"/><path d="M174 45Q194 75 200 104V194" stroke="#83b6cb" stroke-width="46" fill="none"/><path d="M10 40Q85 35 172 50T389 46M174 45Q194 75 200 104V185" stroke="#d8edf1" stroke-width="2.5" stroke-dasharray="12 8" fill="none"/><path d="M365 43l18 4-18 6M194 176l6 10 6-10" fill="none" stroke="#e9f5f4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M97 65Q102 80 101 101" stroke="#a8c5bc" stroke-width="31" fill="none"/><path d="M97 65Q102 80 101 101" stroke="#83b6cb" stroke-width="24" fill="none"/><path d="M121 68Q139 60 156 68L163 81Q143 89 121 83Z" fill="#a9bfa0" stroke="#849e86" stroke-width="1.2"/><rect x="77" y="78" width="46" height="20" rx="1" fill="#d8b6a2" stroke="#a14f43"/><path d="M77 101V75H123V101M89 76V100M100 76V100M111 76V100" stroke="#a34f44" stroke-width="3.6" fill="none"/><path d="M77 75H123" stroke="#883f36" stroke-width="4"/><rect x="174" y="105" width="52" height="25" rx="2" fill="#b5c8c5" stroke="#627d81"/><path d="M174 134V102H226V134M191 103V133M209 103V133" fill="none" stroke="#587c8e" stroke-width="4"/><path d="M178 113H188M195 113H205M213 113H222" stroke="#e0eff1" stroke-width="3"/></svg><span class="fork-label up">荒川 上流</span><span class="fork-label mainstream">荒川本流 →<small>東京湾方面</small></span><span class="fork-label old-gate">旧岩淵水門<small>赤水門・旧施設</small></span><span class="fork-label gate">岩淵水門<small>青水門・現役</small></span><span class="fork-label branch">隅田川 ↓</span></div><section class="endpoint"><h2>起点 岩淵水門</h2><p>上流側に旧岩淵水門（赤水門・重要文化財）。<br>現在の青水門から隅田川へ。</p>'+photoButton('旧岩淵水門（赤水門）','赤水門の写真')+photoButton('岩淵水門（青水門）','青水門の写真')+'</section><figure class="origin-art"><button class="art-zoom" type="button" data-art="redgate" aria-label="旧岩淵水門のSVGを拡大">'+detailedLandmarkArt('redgate')+'<span aria-hidden="true">＋</span></button><figcaption>旧岩淵水門（赤水門）</figcaption></figure>';
bridges.forEach((b,i)=>{if(i===12)out+=panorama("sakura");if(i===15)out+=panorama("fireworks");if(i===22)out+=panorama("eitai");let [name,reading,r,type,color,l,rr,note]=b;if(i===10)out+=highwayTerminal('east');if(i===18)out+=junction();if(i===21)out+=highwayTerminal('west');out+=sectionStart(i);if(!i||bridges[i-1][2]!==r){out+='<div class="region" id="area-'+r+'"><span>'+regions[r]+'</span></div>'}
(events[i]||[]).filter(e=>e[0]!=='road').forEach(e=>out+=event(e));
const localScenes=scenery[i]||[];const inBridge=(i===20?null:localScenes.find(x=>x[0]==='左'&&!x[2]));out+=landmarkRow(landmarks[i]||[],localScenes.filter(x=>x!==inBridge));
out+=facilityRows(facilities[i]);
out+='<section class="bridge '+([7,11,13,17,19,21,24].includes(i)?'featured':'')+'" id="b-'+i+'"><div class="bridge-top"><div class="bridge-copy"><button type="button" class="bridge-title" data-i="'+i+'"><span class="num">'+n(i)+'</span><span><strong>'+name+'</strong><small>'+reading+'</small></span><span class="more">›</span></button>'+(roads[name]?.[0]?'<span class="street-name">'+roads[name][0]+'</span>':'')+'<p class="note">'+(i===24?'かつては橋の中央を開いて船を通した。':note)+'</p></div>'+(i===20?'<div class="bridge-info">'+hwySign(9,'首都高 深川線')+'</div>':inBridge?bankScene(inBridge):'')+'</div>'+bridgeArt(i)+'<div class="banks">'+mapPlace(rr,'右岸')+mapPlace(l,'左岸')+'</div></section></div>';
$('jump').add(new Option(name+'（'+n(i)+'）','b-'+i))});
out+=sectionStart(26);out+=landmarkRow(landmarks[bridges.length]||[],scenery[26]||[]);out+=facilityRows(facilities[26])+'</div>';
out+=panorama('bay');
out+='<section class="sea" id="bay"><svg viewBox="0 0 400 65" preserveAspectRatio="none"><path d="M0 22 Q50 5 100 22T200 22T300 22T400 22 M0 42Q50 25 100 42T200 42T300 42T400 42" stroke="#d8f0f0" stroke-width="3" fill="none"/></svg><h2>東京湾へ</h2><p class="journey-end">水門から始まった旅は、下町、歴史ある橋、鉄道、高層ビル群を経て東京湾へ。<br>一つの川に、江戸から続く営みと現代の東京が重なります。</p></section>';$('route').innerHTML=out;
function paintRiver(){
const root=$('route'),svg=$('river-backdrop'),fork=root.querySelector('.fork-map'),sections=[...root.querySelectorAll('.route-section')],sea=$('bay');if(!svg||!fork||!sea||sections.length<26)return;
const box=root.getBoundingClientRect(),w=root.clientWidth,h=root.scrollHeight,mid=w/2,nominal=Math.max(38,Math.min(100,window.innerWidth*.12)),amp=Math.min(17,nominal*.23),y0=fork.getBoundingClientRect().bottom-box.top,yEnd=sea.getBoundingClientRect().top-box.top;
if(w<100||yEnd<=y0)return;
const cy=(i)=>{let r=sections[i].getBoundingClientRect();return r.top-box.top+r.height*.53};
const top=(i)=>sections[i].getBoundingClientRect().top-box.top;
const nodes=[[y0,0,nominal*.91],[top(0),0,nominal*.83],[cy(1),-amp*.74,nominal*.79],[cy(3),amp*.74,nominal*.81],[cy(5),-amp*.74,nominal*.83],[cy(7),amp*.76,nominal*.85],[cy(9),-amp*.60,nominal*.88],[top(10),0,nominal*.95],[cy(11),-2,nominal*.92],[cy(13),2,nominal*.94],[cy(15),-2,nominal*.95],[cy(17),0,nominal*.96],[top(18),0,nominal*.97],[cy(19),2,nominal*.96],[top(21),0,nominal],[cy(22),amp*.4,nominal],[cy(24),-amp*.35,nominal*1.035],[cy(25),amp*.2,nominal*1.055],[yEnd,0,nominal*1.12]].filter((a,i,all)=>i===0||a[0]>all[i-1][0]+1);
const samples=[];for(let i=0;i<nodes.length-1;i++){let [y,x,v]=nodes[i],[yy,xx,vv]=nodes[i+1];for(let j=0;j<16;j++){let t=j/16,c=(1-Math.cos(t*Math.PI))/2;samples.push([y+(yy-y)*t,mid+x+(xx-x)*c,v+(vv-v)*c])}}let last=nodes.at(-1);samples.push([last[0],mid+last[1],last[2]]);
const path=(arr,edge=0,offset=0)=>arr.map(([y,x,v],i)=>(i?'L':'M')+(x+edge*(v/2+offset)).toFixed(1)+' '+y.toFixed(1)).join(' '),left=path(samples,-1),right=path([...samples].reverse(),1).replace(/^M/,'L'),water=left+' '+right+' Z';
const leftBank=path(samples,-1,2),rightBank=path(samples,1,2);
// Narrow decorative shore belts follow the existing meanders, behind labels and crossings.
// Width and materials are deliberately schematic, not measured riverbank conditions.
let green='';
const shoreBands=[
 [0,4,'#b9cca0','#c9c8a6',13,10],
 [4,8,'#c1c9a6','#c4c5b0',10,9],
 [8,11,'#b2c79d','#bdc8ad',14,10],
 [11,15,'#c8cfac','#c9ceaa',10,12],
 [15,21,'#c7c4b2','#bbcad0',8,8],
 [21,26,'#c8c1aa','#b7c6be',10,12]
];
const startOf=i=>i===0?y0:top(i);
for(const [from,to,west,east,ww,ew] of shoreBands){
 const start=startOf(from),end=to===26?yEnd:top(to);
 const seg=samples.filter(v=>v[0]>=start&&v[0]<=end);
 if(seg.length<2)continue;
 for(const [side,col,bw] of [[-1,west,ww],[1,east,ew]]){
  const sw=Math.max(6,Math.min(bw,w*.033)),edge=path(seg,side,sw*.55);
  green+='<path d="'+edge+'" fill="none" stroke="'+col+'" stroke-width="'+sw+'" opacity=".64" stroke-linecap="round"/>';
  green+='<path d="'+path(seg,side,sw*.8)+'" fill="none" stroke="#f4f0df" stroke-width="2" opacity=".88" stroke-linecap="round"/>';
  if(from>=15)green+='<path d="'+path(seg,side,2)+'" fill="none" stroke="#829a9c" stroke-width="1.1" stroke-dasharray="4 5" opacity=".5"/>';
  if(from<15){
   let next=start+38;
   for(const [y,x,v] of seg){
    if(y<next)continue;
    next=y+105+(Math.floor(y)%43);
    const cx=(x+side*(v/2+sw*.82)).toFixed(1),r=Math.min(3.4,sw*.29);
    green+='<circle cx="'+cx+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="'+(from===11?'#d1a8ad':'#8da97d')+'" opacity=".64"/>';
   }
  }
 }
}
svg.setAttribute('viewBox','0 0 '+w+' '+h);
svg.innerHTML='<defs><linearGradient id="river-meander" gradientUnits="userSpaceOnUse" x1="'+(mid-nominal*.65)+'" y1="0" x2="'+(mid+nominal*.65)+'" y2="0"><stop stop-color="#b0d1d5"/><stop offset=".22" stop-color="#99c5d3"/><stop offset=".52" stop-color="#80b4ca"/><stop offset=".78" stop-color="#91bfce"/><stop offset="1" stop-color="#bfddda"/></linearGradient><pattern id="water-ripples" patternUnits="userSpaceOnUse" width="57" height="103"><g stroke="#e6f3ef" fill="none" stroke-linecap="round" opacity=".65"><path d="M4 14q5 -2 10 0t10 0" stroke-width="1.5"/><path d="M35 36q4 -1.5 8 0t8 0" stroke-width="1.2"/><path d="M17 62q5 -2 10 0t10 0" stroke-width="1.5"/><path d="M1 88q3 -1 6 0t6 0M44 94h7" stroke-width="1.1"/></g></pattern></defs><path d="'+leftBank+' M'+rightBank.slice(1)+'" stroke="#c6c5ab" stroke-width="5" fill="none" stroke-linejoin="round"/>'+green+'<path d="'+water+'" fill="url(#river-meander)" stroke="#a0bdc2" stroke-width=".9"/><path d="'+water+'" fill="url(#water-ripples)"/>';
root.classList.add('river-ready')
}
paintRiver();if(window.ResizeObserver)new ResizeObserver(()=>requestAnimationFrame(paintRiver)).observe($('route'));window.addEventListener('resize',paintRiver);
regions.forEach((r,i)=>$('area').add(new Option(r,'area-'+i)));$('area').add(new Option('東京湾','bay'));
const detail=$('detail');let trigger;
function openBridgeDetail(i,el){if(!bridges[i])return;let [name,reading,r,type,color,l,rr,note]=bridges[i];const more=bridgeDetails?.[name],source=more&&bridgeDetailSources?.[more.source];trigger=el;$('detail-title').textContent=name;$('detail-sub').textContent=n(i)+' ・ '+reading;$('detail-body').innerHTML=photoFigure(name)+'<h3>橋の外観・構造</h3>'+bridgeArt(i)+'<h3>橋の特徴</h3>'+(roads[name]?.[1]?'<p class="road-detail">道路：'+roads[name][1]+'</p>':'')+'<p>'+esc(more?.history||note)+'</p><p>構造形式（概要）：'+esc(type)+'</p>'+(source?'<p class="detail-reference">参考：<a href="'+esc(source[1])+'" target="_blank" rel="noopener noreferrer">'+esc(source[0])+'</a></p>':'')+'<h3>両岸の街</h3><div class="banks">'+bank(rr,'右岸',more?.right)+bank(l,'左岸',more?.left)+'</div><h3>イラストについて</h3><p>外観を参考に制作した模式図です。橋の部材・径間・縮尺は簡略化しています。</p>';detail.showModal();detail.scrollTop=0;$('close').focus({preventScroll:true})}
function openArt(kind,el){const item=kind==='redgate'?['右','旧岩淵水門（赤水門）','北区・志茂','1924年完成。青山士が設計した5門の水門で、2024年に国の重要文化財に指定された。','redgate']:Object.values(landmarks).flat().find(v=>v[4]===kind);if(!item)return;trigger=el;$('detail-title').textContent=item[1];$('detail-sub').textContent='オリジナルSVGイラスト';$('detail-body').innerHTML='<div class="art-detail'+(kind==='tower'?' tower-detail':'')+'">'+detailedLandmarkArt(kind,true)+'</div><p>'+esc(item[3])+'</p><p>'+(['bashosenju','senjushuku','kuramae'].includes(kind)?'歴史資料の記述を参考にした想像図です。当時の正確な景観や肖像の再現ではありません。':(['chanko','monja'].includes(kind)?'料理の一例を描いたオリジナルイラストです。具材は店によって異なります。':'景観や建築の特徴を参考に描いたイラストです。正確な位置・縮尺を再現したものではありません。'))+'</p>';detail.showModal();detail.scrollTop=0;$('close').focus({preventScroll:true})}
function openPhoto(name,el){trigger=el;$('detail-title').textContent=name;$('detail-sub').textContent='写真・出典情報';$('detail-body').innerHTML=photoFigure(name);detail.showModal();detail.scrollTop=0;$('close').focus({preventScroll:true})}
$('route').addEventListener('click',e=>{let v=e.target.closest('button[data-panorama]');if(v){openPanorama(v.dataset.panorama,v);return}let a=e.target.closest('button[data-art]');if(a){openArt(a.dataset.art,a);return}let p=e.target.closest('button[data-photo]');if(p){openPhoto(p.dataset.photo,p);return}let b=e.target.closest('button[data-i]');if(b)openBridgeDetail(+b.dataset.i,b)});
$('close').onclick=()=>detail.close();detail.addEventListener('close',()=>trigger?.focus({preventScroll:true}));detail.addEventListener('click',e=>{if(e.target===detail){let r=detail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close()}});
// Keep navigation available while giving the river more screen space.
const header=document.querySelector('header');
const bridgeElements=bridges.map((_,i)=>$('b-'+i));
const progress=$('progress');
function headerSize(){
 document.documentElement.style.setProperty('--header-h',header.offsetHeight+'px');
}
function setCompact(compact){
 if(header.classList.contains('compact')===compact)return;
 header.classList.toggle('compact',compact);
 headerSize();
}
function updateNavigation(){
 // Separate thresholds avoid switching repeatedly near the top.
 if(window.scrollY>190)setCompact(true);
 else if(window.scrollY<65)setCompact(false);
 const line=header.getBoundingClientRect().bottom+90;
 let i=-1;
 for(let k=0;k<bridgeElements.length;k++){
  if(bridgeElements[k].getBoundingClientRect().top<line)i=k;else break;
 }
 const bayTop=$('bay').getBoundingClientRect().top;
 const atBottom=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3;
 const text=bayTop<line||(atBottom&&bayTop<window.innerHeight)?'河口':i<0?'起点':'橋 '+(i+1)+'/'+bridges.length;
 if(progress.textContent!==text)progress.textContent=text;
}
for(const id of ['area','jump'])$(id).addEventListener('change',e=>{
 const target=e.target.value&&$(e.target.value);
 e.target.selectedIndex=0;
 if(!target)return;
 setCompact(true);
 // Wait one frame for the new sticky-header height before jumping.
 requestAnimationFrame(()=>{
  headerSize();
  target.scrollIntoView({block:'start',behavior:'instant'});
  updateNavigation();
 });
});
$('top').onclick=()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
if(window.ResizeObserver)new ResizeObserver(headerSize).observe(header);
else window.addEventListener('resize',headerSize);
let ticking=false;
window.addEventListener('scroll',()=>{
 if(ticking)return;
 ticking=true;
 requestAnimationFrame(()=>{updateNavigation();ticking=false});
},{passive:true});
window.addEventListener('pageshow',()=>{headerSize();updateNavigation()});
headerSize();
updateNavigation();
