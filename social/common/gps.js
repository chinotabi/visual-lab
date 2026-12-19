/* Visual Lab Social - local municipality lookup 1.0.
 * Boundaries: MLIT N03 2025, CC BY 4.0; processed by Kyodo News japan-choropleth 0.1.0.
 * No coordinates are sent by this module. Only the same fixed boundary file is fetched.
 */
(function(root){
  'use strict';
  const scriptUrl=typeof document!=='undefined'&&document.currentScript?document.currentScript.src:'';
  const localUrl=scriptUrl?new URL('municipalities.topojson',scriptUrl).href:null;
  const backupUrl='https://cdn.jsdelivr.net/npm/japan-choropleth@0.1.0/data/topojson/municipalities.topojson';
  let datasetPromise=null;
  function makeIndex(topo){
    if(!topo||topo.type!=='Topology'||!Array.isArray(topo.arcs)||!topo.objects?.municipalities)throw Error('Invalid municipality TopoJSON');
    const arcs=topo.arcs, tr=topo.transform;
    const scale=tr?.scale, trans=tr?.translate;
    if(tr&&(!scale||!trans))throw Error('Invalid transform');
    const bounds=new Float64Array(arcs.length*4);
    function arcPoints(id){
      let x=0,y=0;
      const arr=arcs[id];
      if(!Array.isArray(arr))throw Error('Invalid arc');
      return arr.map(p=>{
        if(tr){x+=p[0];y+=p[1];return [x*scale[0]+trans[0],y*scale[1]+trans[1]];}
        return [p[0],p[1]];
      });
    }
    for(let i=0;i<arcs.length;i++){
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,x=0,y=0;
      for(const p of arcs[i]){
        const u=tr?(x+=p[0])*scale[0]+trans[0]:p[0];
        const v=tr?(y+=p[1])*scale[1]+trans[1]:p[1];
        if(u<minX)minX=u;if(u>maxX)maxX=u;if(v<minY)minY=v;if(v>maxY)maxY=v;
      }
      bounds.set([minX,minY,maxX,maxY],i*4);
    }
    const idOf=n=>n<0?~n:n;
    const features=[];
    const list=topo.objects.municipalities;
    const geometries=list.type==='GeometryCollection'?list.geometries:[list];
    for(const g of geometries){
      if(!g||!(g.type==='Polygon'||g.type==='MultiPolygon'))continue;
      const props=g.properties||{}, raw=g.type==='Polygon'?[g.arcs]:g.arcs;
      const parts=[props.prefecture,props.county,props.municipality,props.ward].filter(v=>typeof v==='string'&&v.trim());
      const labels=parts.filter((v,i)=>!parts.slice(0,i).some(prev=>prev===v||prev.endsWith(v)));
      const label=labels.join(' ')||String(props.displayName||'');
      if(!label)continue;
      for(const rings of raw){
        if(!rings?.length)continue;
        let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
        for(const n of rings[0]){
          const k=idOf(n)*4;
          minX=Math.min(minX,bounds[k]);minY=Math.min(minY,bounds[k+1]);
          maxX=Math.max(maxX,bounds[k+2]);maxY=Math.max(maxY,bounds[k+3]);
        }
        if(Number.isFinite(minX))features.push({rings,b:[minX,minY,maxX,maxY],label,id:String(g.id??label)});
      }
    }
    if(!features.length)throw Error('No municipal boundaries');
    // Reject a wrong projected coordinate system.
    if(!features.some(f=>f.b[0]>=120&&f.b[2]<=156&&f.b[1]>=20&&f.b[3]<=47))throw Error('Not WGS84 longitude/latitude');
    function locate(lat,lon){
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<-90||lat>90||lon<-180||lon>180)return {kind:'invalid'};
      const cache=new Map(), hit=new Map(), eps=1e-10;
      function getArc(n){
        const id=idOf(n);
        if(!cache.has(id))cache.set(id,arcPoints(id));
        return cache.get(id);
      }
      function ringContains(ring){
        let inside=false,edge=false,first=null,prev=null;
        function segment(a,b){
          const [ax,ay]=a,[bx,by]=b;
          const dx=bx-ax,dy=by-ay;
          if(Math.abs((lon-ax)*dy-(lat-ay)*dx)<=eps*Math.max(Math.abs(dx),Math.abs(dy),eps)
              &&lon>=Math.min(ax,bx)-eps&&lon<=Math.max(ax,bx)+eps&&lat>=Math.min(ay,by)-eps&&lat<=Math.max(ay,by)+eps)edge=true;
          if((ay>lat)!==(by>lat)&&lon<(bx-ax)*(lat-ay)/(by-ay)+ax)inside=!inside;
        }
        for(const n of ring){
          const arr=getArc(n),step=n<0?-1:1;
          for(let j=n<0?arr.length-1:0;j>=0&&j<arr.length;j+=step){
            const pt=arr[j];
            if(!first)first=pt;
            if(prev&&(prev[0]!==pt[0]||prev[1]!==pt[1]))segment(prev,pt);
            prev=pt;
          }
        }
        if(prev&&first&&(prev[0]!==first[0]||prev[1]!==first[1]))segment(prev,first);
        return {inside,edge};
      }
      for(const f of features){
        const [minX,minY,maxX,maxY]=f.b;
        if(lon<minX-eps||lon>maxX+eps||lat<minY-eps||lat>maxY+eps)continue;
        const outer=ringContains(f.rings[0]);
        if(!outer.inside&&!outer.edge)continue;
        let excluded=false,border=outer.edge;
        for(const ring of f.rings.slice(1)){
          const hole=ringContains(ring);
          if(hole.edge)border=true;
          else if(hole.inside){excluded=true;break;}
        }
        if(!excluded)hit.set(f.id,{label:f.label,border});
      }
      if(hit.size>1)return {kind:'ambiguous',labels:[...hit.values()].map(x=>x.label)};
      if(!hit.size)return {kind:'outside'};
      const v=hit.values().next().value;
      return {kind:'match',label:v.label,border:v.border};
    }
    return {locate,count:geometries.length};
  }
  async function read(url){
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),30000);
    try{
      const resp=await fetch(url,{signal:controller.signal,referrerPolicy:'no-referrer',credentials:'omit',cache:'default'});
      if(!resp.ok)throw Error('HTTP '+resp.status);
      return makeIndex(await resp.json());
    }finally{clearTimeout(timer);}
  }
  function load(){
    if(!datasetPromise)datasetPromise=(async()=>{
      if(localUrl){try{return await read(localUrl)}catch(e){/* fixed static CDN backup */}}
      return read(backupUrl);
    })().catch(e=>{datasetPromise=null;throw e;});
    return datasetPromise;
  }
  root.VisualLabGPS={makeIndex,load};
})(typeof globalThis!=='undefined'?globalThis:window);
