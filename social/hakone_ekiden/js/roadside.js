'use strict';
// Original schematic drawings, not traced from any source map.
(function(){
const p=(d,f,s='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const r=(x,y,w,h,f,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'"/>';
const c=(x,y,rad,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+f+'"/>';
const C={ink:'#506a70',blue:'#7896a3',dark:'#345b57',green:'#78977b',sage:'#a8b99c',cream:'#e8dfc8',sand:'#c7b69b',water:'#91b8c3',white:'#f9f5e9'};
function tree(x,y,k=1,pine=false){return '<g transform="translate('+x+' '+y+') scale('+k+')">'+p('M0 0V-34','none','#8e8069',3)+(pine?p('M-22 -25Q-20 -43 -4 -40Q4 -55 19 -44Q33 -43 29 -31L17 -23Z',C.dark)+p('M0 -10L-13 -29M0 -17L14 -32','none','#8e8069',2):c(-9,-24,12,C.green)+c(8,-28,15,'#8eaa82')+c(0,-39,13,C.green))+'</g>'}
function building(x,y,w,h,color=C.blue){let s=r(x,y,w,h,color)+p('M'+(x+w)+' '+y+'l7 5v'+(h-5)+'h-7Z','#617d84');for(let j=y+8;j<y+h-6;j+=12)for(let i=x+5;i<x+w-4;i+=9)s+=r(i,j,4,6,'#e4e8df');return s}
function train(x,y,w=116,color='#3b8679'){let s=r(x,y,w,21,'#f3f4ec',6)+r(x+2,y+14,w-4,4,color);for(let i=x+7;i<x+w-8;i+=13)s+=r(i,y+4,9,7,'#73929f',1);return s}
function tracks(y){let a=p('M3 '+y+'H317M3 '+(y+6)+'H317','none','#7f8f87',1.8);for(let x=4;x<320;x+=12)a+=p('M'+x+' '+(y-4)+'v14','none','#9a9d8e',1.5);return a}
function house(x,y,k=1){return '<g transform="translate('+x+' '+y+') scale('+k+')">'+r(-23,-30,46,30,'#d8c39f')+p('M-30 -30L0 -49 30 -30Z','#5e7979')+r(-14,-21,10,12,'#829da1')+r(3,-21,11,12,'#829da1')+r(-4,-13,8,13,'#a59075')+'</g>'}
const land=p('M0 111Q85 104 160 112T320 110V130H0Z','#b7c6ad');
function mountain(){return p('M0 103L40 69 69 87 112 54 152 76 205 43 265 82 320 61V130H0Z','#a7bba8')+p('M0 116L55 89 110 106 168 66 225 100 276 89 320 104V130H0Z','#78977b')}
function fuji(){return p('M38 103Q110 65 160 16Q209 64 282 103Z','#819dac')+p('M160 16L125 49 141 46 151 58 160 44 173 55 182 45 195 49Z','#faf6ed')}
function roof(x,y,w){return p('M'+x+' '+(y+10)+'q'+(w*.18)+' -7 '+(w*.27)+' -15H'+(x+w*.73)+'q'+(w*.09)+' 8 '+(w*.27)+' 15Z','#516d68')}
function art(type,wide=false,reverse=false,label=''){
 let a='',base=land;
 if(type==='tower'){a=building(19,49,43,63,'#a5b8b8')+building(248,36,45,76,'#91a7ad')+p('M160 4L160 20M151 17H169M160 19L120 112H200Z','none','#be6c52',4)+p('M144 54H176M137 70H183M129 89H191M120 112L183 70 129 89 176 54 137 70 169 36 151 36Z','none','#c58060',2)+r(130,68,60,8,'#f3e6cb')+r(143,46,34,6,'#e8dfca')+tree(87,116,.85)}
 else if(type==='palace'){a=p('M0 90Q70 78 144 91T320 88V130H0Z','#a4bdc2')+p('M0 80L89 76 111 102H0ZM320 80L229 76 209 102H320Z','#adbaa0')+r(118,49,84,32,'#e3dfca')+roof(105,48,110)+r(128,63,15,17,'#667f76')+r(177,63,15,17,'#667f76')+tree(43,81,1,true)+tree(276,81,1,true)}
 else if(type==='station'||type==='rail'||type==='hakonerail'||type==='elevated'||type==='railcross'){
  const mountainRail=type==='hakonerail';if(mountainRail)a+=mountain();
  if(type==='elevated'){a+=building(31,45,46,68,'#a7b5b1')+building(242,51,47,62,'#b1b9ad');for(let x=26;x<320;x+=70)a+=r(x,62,12,62,'#9aabb0');a+=r(3,58,314,9,'#738a8d')+tracks(53)+train(98,32,124,'#ac6755')}
  else if(type==='railcross'){a+=tracks(74)+tracks(99)+train(12,52,120,'#819d8a')+p('M133 22L190 22 202 130H120Z','#c8b99c',C.ink,1)+p('M162 22V130','none','#fff8e8',2)+p('M126 23L113 130M197 23L209 130','none','#617a80',3)}
  else{a+=r(61,38,199,48,'#c8d2cb',3)+roof(47,36,226)+r(84,54,151,22,'#789ba3',2)+r(139,53,40,32,'#e5e8dd')+r(127,30,66,12,'#f2eee2',2)+tracks(111)+train(24,89,148,mountainRail?'#b95743':'#5b9473')+tree(290,113,.75)}
 }
 else if(type==='yokohama'){a=p('M0 105H320V130H0Z',C.water)+building(36,46,43,59,'#a1b4b6')+p('M85 105V16L95 8H145L158 105Z','#7996a7')+p('M100 23H141M100 36H144M100 49H146M100 62H150M100 75H152','none','#b7cbd0',2)+p('M180 103V41Q230 35 242 103Z','#e4e6df',C.ink,1)+c(268,70,30,'#d6dfd4')+c(268,70,26,'#f4f2e9')+p('M268 100V40M238 70H298M247 49L289 91M289 49L247 91','none','#7899a2',1.6)+c(268,70,3,C.ink)}
 else if(type==='factory'){a=building(15,52,55,58,'#91a8ab')+r(82,68,117,42,'#acb9b4')+p('M82 68L106 49 106 68 130 49 130 68 154 49 154 68Z','#748b8b')+r(215,18,12,92,'#95a5a0')+r(213,18,16,9,'#b8836d')+p('M240 110V39H303V50H258V110M260 39L298 18V39','none','#748b8b',5)}
 else if(type==='coast'||type==='fuji'||type==='pinecoast'||type==='lake'){a=(type==='fuji'?fuji():type==='lake'?mountain():p('M0 90L35 78 80 88 130 72 190 88 242 69 320 89V130H0Z','#b0c1ab'))+p('M0 95Q80 88 160 99T320 93V130H0Z',C.water)+p('M12 110q28 -4 58 0m35 8q18 -3 52 0m42 -11q28 -4 64 0','none','#e2ece5',2);if(type==='pinecoast')a+=tree(50,118,1.15,true)+tree(98,120,.8,true);if(type==='lake')a+=p('M230 110q25 10 55 0l-7 9h-40Z','#e7e5d9')+r(240,98,33,11,'#faf6ec',2)+r(243,101,27,4,C.blue)}
 else if(type==='pine'||type==='cedar'){a=p('M149 5L98 130H221L173 5Z','#d0c2a5')+p('M160 9V130','none','#f8f2e2',1.4);for(let j=0;j<5;j++){let k=.45+j*.18,y=38+j*20;a+=tree(135-j*19,y,k,true)+tree(188+j*18,y,k,true)}}
 else if(type==='temple'){a=r(85,63,150,45,'#d5c4a2')+roof(67,61,186)+roof(93,38,134)+r(113,76,94,32,'#7c8372')+p('M118 75V108M143 75V108M177 75V108M202 75V108','none','#e1d6bc',5)+tree(42,112,1.05)+tree(280,112,1)}
 else if(type==='castle'){a=p('M85 113L105 83H219L239 113Z','#9aab9d')+r(109,72,102,20,'#f4eee0')+roof(90,71,140)+r(125,50,70,24,'#f4eee0')+roof(110,48,100)+r(142,29,36,21,'#f4eee0')+roof(127,27,66)+r(151,13,18,16,'#f4eee0')+roof(138,12,44)+r(150,36,6,9,C.ink)+r(164,36,6,9,C.ink)+r(139,57,8,10,C.ink)+r(172,57,8,10,C.ink)+tree(52,115,1,true)+tree(276,115,1,true)}
 else if(type==='onsen'){a=mountain()+p('M0 103Q80 87 170 106T320 97V130H0Z',C.water)+house(66,105,1)+house(127,100,.8)+house(246,104,1.1)+p('M115 115Q160 82 205 115','none','#c9b89a',9)+p('M238 33q-12 -11 0 -21m12 21q-12 -11 0 -21m12 21q-12 -11 0 -21','none','#f3f2e8',3)}
 else if(type==='ginza'){a=building(25,36,66,78,'#a4b4ae')+r(111,38,98,76,'#c9c6af')+r(131,15,58,25,'#c9c6af')+c(160,23,13,'#efead9')+p('M160 15v9l7 4','none',C.ink,2)+building(230,42,62,72,'#829da4')+r(129,68,62,33,'#788f95')}
 else if(type==='nihonbashi'){a=p('M0 99H320V130H0Z',C.water)+p('M0 93Q80 83 160 84T320 93V101H0Z','#b3b5ab')+p('M16 95Q89 48 160 95Q231 48 304 95','none','#858d85',8)+p('M0 79H320M0 88H320','none','#78847e',2);for(let x=12;x<320;x+=20)a+=p('M'+x+' 79v10','none','#87918a',2);a+=p('M144 80V37H152V80M168 80V37H176V80','none','#687c7b',5)+c(148,33,4,'#c1a56b')+c(172,33,4,'#c1a56b')}
 else if(type==='city'){a=building(23,50,47,64,'#8fa6ac')+building(90,28,54,86,'#a0b5b9')+building(161,45,42,69,'#b1bdb7')+building(225,20,52,94,'#819ca6')+tree(72,116,.65)}
 else {a=mountain()+house(75,117,.9)+house(181,118,.75)+tree(260,118,.9,true)+tree(291,118,.65)}
 return '<svg class="'+(wide?'':'spot-art')+'" viewBox="0 0 320 130" aria-hidden="true">'+base+a+'</svg>';
}
function bridge(name){
 let color=name.includes('湘南')?'#829b9f':name.includes('酒匂')?'#87958b':'#68838b';
 let a=p('M0 23Q100 16 160 22T320 21V86Q225 91 160 84T0 87Z',C.water);
 for(let i=0;i<9;i++){let x=5+i*35,y=32+(i*13)%42;a+=p('M'+x+' '+y+'q10 -3 24 0','none','#cfe2e0',1.4)}
 a+=p('M0 20Q100 13 160 19T320 18M0 89Q100 83 160 87T320 86','none','#a5b7a3',5)+r(139,17,42,76,color,2)+r(146,0,28,106,'#c8bca3')+p('M160 0V106','none','#fffdf0',1.5)+p('M143 21V87M177 21V87','none','#4f6d75',2.4);
 for(let y=24;y<88;y+=10)a+=p('M139 '+y+'H146M174 '+y+'H181','none','#e1e7df',1.6);
 return '<svg class="bridge-art" viewBox="0 0 320 106" aria-hidden="true">'+a+'</svg>';
}
// Small original vignettes: side-on spectators, not individual competitors.
// Upright, side-on miniatures in a vertical roadside line.
// All figures have their head above their feet; no top-down prone pose.
function cheer(seed=0,reverse=false,height=72,flag=false,density=1){
 const h=Math.max(24,Math.round(height)),width=density===2?68:46;
 let a='',rnd=()=>{seed=(Math.imul(seed+41,1664525)+1013904223)>>>0;return seed/4294967296};
 const initial=seed;
 const coats=['#375463','#637d75','#697682','#aa826f','#baaa8e','#465668','#967a81','#8e9d9b','#b0b6a4'];
 const colors=['#783844','#39735c','#63537d','#ac5750','#3d526f','#d5ae72','#6e596b'];
 const pitch=density===2?25:density===1?28:40,count=Math.max(1,Math.floor(h/pitch)),step=h/count;
 // Crowded Tokyo sidewalks have a second staggered row. Elsewhere leave natural gaps.
 const persons=[];
 if(density===2){
  for(let i=0;i<count;i++)persons.push({y:(i+.5)*step,x:21,outer:true});
  for(let i=0;i<count;i++)persons.push({y:(i+.5)*step+(i%2?2:-2),x:46,outer:false});
 }else for(let i=0;i<count;i++)persons.push({y:(i+.5)*step,x:24,outer:true});
 const flagAt=Math.floor(count/2);
 const poseOffset=Math.abs(initial)%5;
 for(let i=0;i<persons.length;i++){
  const person=persons[i],y=Math.max(Math.min(h/2,16),Math.min(h-Math.min(h/2,16),person.y)),x=person.x+(rnd()-.5)*3,col=coats[Math.floor(rnd()*coats.length)],k=Math.min(step/31,(density===2?.85:.94)+rnd()*.09),skin=['#c9a58c','#d7b49b','#b79883'][i%3],pose=(poseOffset+i+(person.outer?0:2))%5;
  const holding=flag&&person.outer&&i===flagAt&&h>=44;
  const color=colors[(initial+i)%colors.length];
  a+='<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+k.toFixed(2)+')">';
  // upright stance: head above feet, every spectator faces the road.
  a+='<ellipse cx="1" cy="13.7" rx="7" ry="1.8" fill="#9fa499" opacity=".26"/>';
  a+=p('M-2 5L-3 12M3 5L4 12','none','#394955',3.2)+p('M-3 12h3M4 12h3','none','#293b46',2.2);
  a+=p('M-5 -5Q0 -8 4 -5L6 5Q0 8 -5 5Z',col,'#465d60',.5)+p('M-3 -5L2 -3 4 -5','none','#e6d9bd',1.1);
  // Five poses: wave, clap, both arms lifted, calling, fist pump.
  if(holding){a+=p('M-3 -3L-8 0 -11 -4','none',col,2.8)+c(-11,-4,1.5,skin)}
  else if(pose===2){a+=p('M-3 -4L-7 -8 -8 -15','none',col,2.7)+c(-8,-15,1.5,skin)}
  else if(pose===3){a+=p('M-3 -3L1 0 5 -7','none',col,2.5)+c(5,-7,1.4,skin)}
  else{a+=p('M-3 -3L-6 1 -4 3','none',col,2.6)}
  if(pose===0){a+=p('M3 -4L8 -6 11 -14','none',col,2.8)+c(11,-14,1.65,skin)}
  else if(pose===1){a+=p('M3 -4L7 0 12 -3','none',col,2.8)+c(12,-3,1.5,skin)+p('M3 0L8 2 11 -1','none',col,2.4)+c(11,-1,1.3,skin)}
  else if(pose===2){a+=p('M3 -4L8 -9 9 -15','none',col,2.8)+c(9,-15,1.6,skin)}
  else if(pose===3){a+=p('M3 -4L8 -4 6 -9','none',col,2.8)+c(6,-9,1.4,skin)}
  else{a+=p('M3 -3L10 0 12 -5','none',col,3)+r(10,-7,3.6,3.6,skin,1)}
  a+=c(0,-10,4.3,skin)+p('M3 -11L5 -9.5 3 -9Z',skin)+p('M-4 -10Q-4 -16 1 -15Q4 -15 4 -12L0 -12 -2 -9Z',i%3===0?'#e0dbc9':'#465559')+c(2.3,-10.7,.55,'#58605d');
  if(holding){
    // Unlettered, hand-held small flag. Do not suggest permanent roadside hardware.
    a+=p('M-11 7V-15','none','#74776d',1.15)+p('M-11 -15Q-16 -14 -22 -16V-4Q-16 -2 -11 -4Z',color,'#6c6d64',.45);
  }
  a+='</g>';
 }
 return '<svg viewBox="0 0 '+width+' '+h+'" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g '+(reverse?'transform="translate('+width+' 0) scale(-1 1)"':'')+'>'+a+'</g></svg>';
}
function fujiLand(){
 return '<svg class="coast-fuji" viewBox="0 0 200 88" aria-hidden="true">'+p('M0 78Q34 69 65 53L100 12 143 62 200 80Z','#76949b')+p('M76 42L100 12 122 40 114 36 108 43 99 37 89 44 83 39Z','#f4f3e7')+p('M0 81Q36 64 65 73T126 76Q167 62 200 76V88H0Z','#a4b39f')+'</svg>';
}
// Wide, static closing landscapes, intentionally symbolic and quiet.
function goal(city){
 const sky='<defs><linearGradient id="goal-sky" x2="0" y2="1"><stop stop-color="#b2cacf"/><stop offset="1" stop-color="#e7e4d2"/></linearGradient><linearGradient id="goal-water" x2="0" y2="1"><stop stop-color="#9ebcc1"/><stop offset="1" stop-color="#678c9c"/></linearGradient></defs>';
 let a=sky+r(0,0,420,180,'url(#goal-sky)');
 if(!city){
  a+=p('M0 92Q28 64 67 83L121 51 163 74 209 38 261 77Q301 48 336 65T420 52V118H0Z','#a3b5ab')+p('M0 103Q35 87 80 98T172 91Q235 69 286 101T420 80V127H0Z','#78968a')+r(0,105,420,75,'url(#goal-water)');
  for(let i=0;i<46;i++){let x=(i*71)%410,y=111+(i*17)%64;a+=p('M'+x+' '+y+'q10 -1 22 0','none','#d6e3dd88',.8)}
  a+=p('M0 105Q44 112 72 119L133 144 201 151 420 142V180H0Z','#c8c5aa')+p('M0 110Q47 118 73 125L126 150 197 157 420 150','none','#e7e1ca',4);
  for(let i=0;i<7;i++)a+=tree(12+i*21,126+i*4,.42+(i%3)*.09,true);
  a+=p('M215 157L420 151V180H190Z','#778081')+p('M212 167L420 162','none','#f8f3e4',1.5);
  a+=p('M365 121v-20l16-12 19 12v20Z','#c6bda5')+p('M360 102l21-15 24 15Z','#536b69')+p('M374 108h12v9h-12Z','#78999d');
  for(let i=0;i<9;i++){let x=270+i*13,y=154;a+=r(x-2,y-9,4,10,['#486373','#76917b','#ad866c'][i%3],1)+c(x,y-11,2,'#c1a48b')}
 }else{
  for(let i=0;i<14;i++){let x=i*31-8,w=26+i%3*6,h=41+(i*31)%78;a+=building(x,119-h,w,h,['#a2b5b7','#8ba1a8','#b8b8ab','#97a9a8'][i%4])}
  a+=building(-16,7,73,120,'#748f9b')+building(350,-2,73,132,'#8da4a9')+p('M0 126H420V180H0Z','#c4c4b1')+p('M0 139H420V180H0Z','#788588')+p('M0 145H420M0 169H420','none','#ebe7d7',1.6);
  for(let i=0;i<9;i++){let x=26+i*46,y=130;a+=p('M'+x+' '+y+'v-32m0 13l-10 -15m10 10l13 -17','none','#6e7263',2.2);}
  for(let i=0;i<42;i++){let x=8+i*10,y=137;a+=r(x-2,y-9,4,10,['#405b6b','#8b9588','#667f77','#b18d72'][i%4],1)+c(x,y-11,2,'#c6ad94')}
  a+=p('M0 137H420','none','#e9e6d8',1.7)+p('M287 139v41','none','#f4efe0',3.2);
 }
 return '<svg class="goal-art" viewBox="0 0 420 180" role="img" aria-label="'+(city?'大手町の冬の都市景観':'芦ノ湖の湖畔と山並み')+'（模式イラスト）">'+a+'</svg>';
}

// Original, non-directional meteorological motifs. No forecast or wind direction is implied.
function condition(kind){
 let a='';
 if(kind==='snow'){
  for(const [x,y] of [[13,14],[31,23],[47,12]])a+=p('M'+(x-5)+' '+y+'h10M'+x+' '+(y-5)+'v10M'+(x-3.5)+' '+(y-3.5)+'l7 7M'+(x+3.5)+' '+(y-3.5)+'l-7 7','none','#789cab',1.3);
  a+=p('M4 30Q28 25 56 30','none','#bdcfd2',2);
 }else{
  if(kind==='citywind')a+=r(4,10,9,21,'#a2b4b5',1)+r(44,4,12,27,'#8da8ae',1);
  a+=p('M5 12H37q11 0 8 -6q-3 -5 -9 -2M4 20H49q7 0 6 5q-1 4 -7 4M12 26H34','none','#698e9a',2.1);
 }
 return '<svg class="condition-icon" viewBox="0 0 60 34" aria-hidden="true">'+a+'</svg>';
}
function terrainProfile(profile){
 const rows=profile.samples, start=rows[0][0],end=rows.at(-1)[0],max=Math.max(60,Math.ceil(Math.max(...rows.map(r=>r[1]))/20)*20);
 const x=k=>30+(k-start)/(end-start)*142, y=h=>82-Math.max(0,h)/max*64;
 const coords=rows.map(([k,h])=>x(k).toFixed(1)+' '+y(h).toFixed(1)).join('L');
 let a='<text x="4" y="10" font-size="10" fill="#526b69">標高 m</text>';
 for(let h=0;h<=max;h+=20){const yy=y(h);a+=p('M30 '+yy+'H172','none','#c0ccc2',.7)+'<text x="26" y="'+(yy+3)+'" text-anchor="end" font-size="10" fill="#526b69">'+h+'</text>';}
 a+=p('M30 82L'+coords+'L172 82Z','#d6e0cd')+p('M'+coords,'none','#416c62',2.2);
 a+='<text x="30" y="96" font-size="10" fill="#37566b">'+start.toFixed(1)+'</text><text x="172" y="96" text-anchor="end" font-size="10" fill="#37566b">'+end.toFixed(1)+' km</text>';
 return '<div class="spot-art terrain-profile"><svg viewBox="0 0 178 102" role="img" aria-label="戸塚終盤3kmの地表標高の概略グラフ">'+a+'</svg><span>地表標高の目安</span></div>';
}

window.Roadside={art,bridge,cheer,fujiLand,goal,condition,terrainProfile};
})();
