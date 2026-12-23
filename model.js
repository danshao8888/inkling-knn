// A sketch is a list of polylines. Pen-up moves never become line segments.
const Inkling = (() => {
  function features(strokes, count=64) {
    const points = strokes.flat();
    if (!points.length) return [];
    const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
    const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
    const scale = Math.max(x1-x0, y1-y0);
    if (!scale) return [];
    const segments=[];
    let length=0;
    for (const line of strokes) {
      for (let i=1;i<line.length;i++) {
        const [x,y]=line[i-1];
        const dx=line[i][0]-x, dy=line[i][1]-y;
        const len=Math.hypot(dx,dy);
        if (!len) continue;
        segments.push({x,y,dx,dy,len,offset:length});
        length+=len;
      }
    }
    if (!length) return [];
    let j=0;
    return Array.from({length:count},(_,i)=>{
      const pos=(i+.5)*length/count;
      while (j+1<segments.length && segments[j+1].offset<=pos) j++;
      const {x,y,dx,dy,len,offset}=segments[j];
      const t=(pos-offset)/len;
      return [(x+t*dx-(x0+x1)/2)/scale, (y+t*dy-(y0+y1)/2)/scale];
    });
  }

  // Bidirectional mean nearest-point distance. Compute both directions
  // during one scan to avoid building a dense pairwise distance matrix.
  function distance(a,b) {
    if (!a.length || !b.length) return Infinity;
    const back = new Float64Array(b.length).fill(Infinity);
    let sum = 0;
    for (const [x,y] of a) {
      let min=Infinity;
      for (let j=0;j<b.length;j++) {
        const d=(x-b[j][0])**2 + (y-b[j][1])**2;
        if (d<min) min=d;
        if (d<back[j]) back[j]=d;
      }
      sum+=Math.sqrt(min);
    }
    let reverse=0;
    for(const d of back) reverse+=Math.sqrt(d);
    return (sum/a.length + reverse/b.length)/2;
  }

  function sample(label,strokes) {
    return {label, strokes, cloud:features(strokes)};
  }

  function predict(strokes,library,k=3,allowTilt=false) {
    const cloud = features(strokes);
    if (!cloud.length || !library.length) return null;
    // Recompute bounding boxes at each angle. A rotated axis-aligned box
    // would change the scale of the sketch relative to the reference.
    const queries = [{cloud,angle:0}];
    if (allowTilt) {
      for (const angle of [-15,15,-30,30]) {
        const theta = angle*Math.PI/180;
        const c=Math.cos(theta), s=Math.sin(theta);
        const paths=strokes.map(line=>line.map(([x,y])=>[x*c-y*s,x*s+y*c]));
        queries.push({cloud:features(paths),angle});
      }
    }
    // One vote per reference even when multiple orientations match.
    const ranked = library.map(item=>{
      let best = {item,d:Infinity,angle:0};
      for (const q of queries) {
        const d=distance(q.cloud,item.cloud);
        if (d<best.d) best={item,d,angle:q.angle};
      }
      return best;
    })
      .filter(n=>Number.isFinite(n.d)).sort((a,b)=>a.d-b.d);
    if (!ranked.length) return null;
    const neighbors=ranked.slice(0,Math.max(1,k));
    const votes=new Map();
    let total=0;
    for (const {item,d} of neighbors) {
      const w=1/(.01+d)**2;
      total+=w;
      votes.set(item.label,(votes.get(item.label)||0)+w);
    }
    const [label,weight]=[...votes].sort((a,b)=>b[1]-a[1])[0];
    return {label,share:weight/total,neighbors,unfamiliar:neighbors[0].d>.1};
  }

  // Validate the saved format before rendering local data.
  function valid(item) {
    return typeof item?.label==='string' && item.label.trim().length>0 && item.label.length<=22 &&
      Array.isArray(item.strokes) && item.strokes.length<=32 &&
      item.strokes.every(line=>Array.isArray(line) && line.length<=4096 && line.every(p=>
        Array.isArray(p) && p.length===2 && p.every(v=>Number.isFinite(v) && Math.abs(v)<=1000))) &&
      item.strokes.flat().length<=4096 && features(item.strokes).length>0;
  }
  return {features,distance,sample,predict,valid};
})();
if (typeof module !== 'undefined') module.exports=Inkling;
