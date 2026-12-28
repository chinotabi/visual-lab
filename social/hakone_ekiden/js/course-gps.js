/* Viewer location only. No coordinate transmission, storage or continuous tracking. */
(function(root){
'use strict';
function nearest(data,lat,lon,dir){
 const sx=111.32*Math.cos(lat*Math.PI/180),sy=111.32;let best=null;
 for(const [num,rows] of Object.entries(data.sections)){
  const n=Number(num);if((n<=5)!==(dir==='out'))continue;
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],ax=(a[2]-lon)*sx,ay=(a[1]-lat)*sy,dx=(b[2]-a[2])*sx,dy=(b[1]-a[1])*sy;
   const l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0,distance=Math.hypot(ax+t*dx,ay+t*dy);
   if(!best||distance<best.distance)best={n,k:a[0]+t*(b[0]-a[0]),distance};
  }
 }
 return best;
}
function freshFix(geo,previous,progress,success,fail){
 const started=Date.now();let watch=null,timeout=null,settle=null,done=false,candidate=null,stale=false,inaccurate=false;
 function stop(){if(done)return;done=true;clearTimeout(timeout);clearTimeout(settle);if(watch!==null)geo.clearWatch(watch)}
 function finish(message){if(done)return;stop();if(candidate&&Date.now()-candidate.timestamp<=10000)success(candidate);else fail(message||(stale?'古い測位情報しか取得できませんでした。再度お試しください。':inaccurate?'測位精度が低いため表示できません。':'新しい位置を取得できませんでした。空の見える場所で再度お試しください。'))}
 function receive(pos){
  if(done)return;const ts=pos.timestamp,c=pos.coords;
  if(!Number.isFinite(ts)||ts<started-2000||ts<=previous||Date.now()-ts>10000||ts>Date.now()+2000){stale=true;progress('古い測位情報を除外しました。新しい位置を取得中…');return}
  if(!c||!Number.isFinite(c.latitude)||Math.abs(c.latitude)>90||!Number.isFinite(c.longitude)||Math.abs(c.longitude)>180||!Number.isFinite(c.accuracy)||c.accuracy<0||c.accuracy>2000){inaccurate=true;return}
  if(!candidate||ts>=candidate.timestamp)candidate=pos;
  progress('測位確認中…（精度約'+Math.round(candidate.coords.accuracy)+'m）');
  if(settle===null)settle=setTimeout(()=>finish(),5000);
 }
 timeout=setTimeout(()=>finish(),20000);
 try{watch=geo.watchPosition(receive,error=>{if(!done&&error.code===1){candidate=null;finish('位置情報の利用が許可されていません。')}},{enableHighAccuracy:true,timeout:20000,maximumAge:0});if(done)geo.clearWatch(watch)}catch(e){finish('現在地を取得できません。ブラウザの設定をご確認ください。')}
 return stop;
}
root.HakoneGPS={nearest,freshFix,limitKm:10};
})(globalThis);
