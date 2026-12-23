const $ = s=>document.querySelector(s);
const canvas=$('canvas'), ctx=canvas.getContext('2d');
ctx.scale(3,3);
ctx.lineWidth=6;
ctx.strokeStyle='#2850d4';
ctx.lineJoin=ctx.lineCap='round';
const storageKey='inkling.sketches.v1';
const seeds=Sketches.library.map(s=>Inkling.sample(s.label,s.strokes));
let custom=[];
try {
  const data=JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(data)) custom=data.slice(0,40).filter(Inkling.valid);
} catch { $('#notice').textContent='Local storage unavailable. This session still works.'; }
let library,strokes=[],example='',active=null;

function refreshLibrary() {
  library=seeds.concat(custom.map(s=>Inkling.sample(s.label,s.strokes)));
  $('#saved b').textContent=custom.length;
  $('#count').textContent=library.length+' sketches · '+new Set(library.map(s=>s.label)).size+' classes · On device';
}
function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(custom));
    $('#notice').textContent=message;
  } catch { $('#notice').textContent='Change applied in memory only. Storage unavailable.'; }
  refreshLibrary();
}
function paint() {
  ctx.clearRect(0,0,400,320);
  ctx.beginPath();
  for (const line of strokes) {
    ctx.moveTo(...line[0]);
    for (const p of line.slice(1)) ctx.lineTo(...p);
  }
  ctx.stroke();
  $('#hint').hidden=!!strokes.length && !example;
}
function thumbnail(lines) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 400 320');
  svg.setAttribute('aria-hidden','true');
  for(const line of lines) {
    const pl=document.createElementNS(ns,'polyline');
    pl.setAttribute('points',line.join(' '));
    pl.setAttribute('fill','none');
    pl.setAttribute('stroke','currentColor');
    pl.setAttribute('stroke-width','11');
    pl.setAttribute('stroke-linejoin','round');
    pl.setAttribute('stroke-linecap','round');
    svg.append(pl);
  }
  return svg;
}
function update() {
  const k=Number($('#k').value);
  const result=Inkling.predict(strokes,library,k,$('#tilt').checked);
  const label=result?.label ?? 'Draw!';
  $('#label').textContent=label;
  $('#label').classList.toggle('long',label.length>7);
  $('#share').textContent=result ? Math.round(100*result.share)+'% of votes' : 'Waiting';
  $('#share').classList.toggle('caution',!!result?.unfamiliar);
  $('#detail').textContent=!result ? 'Draw a shape or try one of the examples.' :
    result.unfamiliar ? 'A distant match. Teach me a new shape below.' :
    'Distance '+result.neighbors[0].d.toFixed(3)+' · Best rotation '+result.neighbors[0].angle+'°';
  $('#matches').replaceChildren();
  for (let i=0;i<k;i++) {
    const f=document.createElement('figure');
    if (result) {
      const {item,d}=result.neighbors[i];
      const title=document.createElement('figcaption');
      title.textContent=title.title=item.label;
      const score=document.createElement('small');
      score.textContent=d.toFixed(3);
      f.append(thumbnail(item.strokes),title,score);
    } else f.className='blank';
    $('#matches').append(f);
  }
  $('#rotate').disabled=$('#undo').disabled=$('#clear').disabled=!strokes.length;
  $('#add button').disabled=!result;
  for (const b of $('#choices').children) b.setAttribute('aria-pressed',b.title===example);
  paint();
}

function show(name='') {
  active=null;
  example=name;
  strokes=name ? Sketches.variant(name,0) : [];
  $('#hint').textContent=name ? 'Draw here to replace the example' : 'Start drawing anywhere';
  $('#notice').textContent='';
  update();
}
function point(e) {
  const r=canvas.getBoundingClientRect();
  const clamp=v=>Math.max(0,Math.min(1,v));
  return [Math.round(400*clamp((e.clientX-r.left)/r.width)),Math.round(320*clamp((e.clientY-r.top)/r.height))];
}
let remaining;
canvas.onpointerdown=e=>{
  if (active!==null || e.button!==0) return;
  if (example) show();
  remaining=4096-strokes.flat().length;
  if (strokes.length>=32 || remaining<2) {
    $('#notice').textContent='Sketch full. Undo a stroke or start a new one.';
    return;
  }
  $('#notice').textContent='';
  active=e.pointerId;
  canvas.setPointerCapture(active);
  strokes.push([point(e)]);
  remaining--;
  paint();
};
canvas.onpointermove=e=>{
  if (active!==e.pointerId || remaining<=0) return;
  const line=strokes.at(-1);
  const p=point(e);
  const prev=line.at(-1);
  if (Math.hypot(p[0]-prev[0],p[1]-prev[1])<2) return;
  line.push(p);
  remaining--;
  paint();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if (active!==e.pointerId) return;
  active=null;
  if(strokes.at(-1).length<2) strokes.pop();
  update();
};
$('#undo').onclick=()=>{if (example) show(); else if(active===null){strokes.pop(); update();}};
$('#rotate').onclick=()=>{
  if (active!==null) return;
  const theta=Math.PI/6, c=Math.cos(theta), s=Math.sin(theta);
  const points=strokes.flat();
  const mid=axis=>{
    const vals=points.map(p=>p[axis]);
    return (Math.min(...vals)+Math.max(...vals))/2;
  };
  const mx=mid(0), my=mid(1);
  const rotated=strokes.map(line=>line.map(([x,y])=>[
    (x-mx)*c-(y-my)*s, (x-mx)*s+(y-my)*c
  ]));
  const scale=Math.max(1,...rotated.flat().map(([x,y])=>Math.max(Math.abs(x)/190,Math.abs(y)/150)));
  strokes=rotated.map(line=>line.map(([x,y])=>[x/scale+200,y/scale+160]));
  update();
};
$('#clear').onclick=()=>show();
$('#k').onchange=$('#tilt').onchange=update;
$('#guide').onclick=()=>$('#about').showModal();
for (const name of Object.keys(Sketches.examples)) {
  const b=document.createElement('button');
  b.title=name;
  b.setAttribute('aria-label','Try '+name);
  b.append(thumbnail(Sketches.examples[name]));
  b.onclick=()=>show(name);
  $('#choices').append(b);
}
$('#add').onsubmit=e=>{
  e.preventDefault();
  const field=$('#add input');
  const label=field.value.trim();
  if (!label) { $('#notice').textContent='Choose a name first.'; return; }
  if (custom.length>=40) { $('#notice').textContent='Your library is full. Remove a sketch to make space.'; return; }
  const sample={label,strokes:structuredClone(strokes)};
  if (!Inkling.valid(sample)) return;
  custom.push(sample);
  field.value='';
  show();
  save('Learned “'+label+'”. Draw it again to test me.');
};
function showMine() {
  const list=$('#mine');
  list.textContent=custom.length ? '' : 'No saved sketches yet.';
  custom.forEach((s,i)=>{
    const row=document.createElement('div');
    const remove=document.createElement('button');
    row.className='line';
    remove.textContent='Remove';
    remove.onclick=()=>{
      custom.splice(i,1);
      save('Removed one example.');
      showMine();
      update();
    };
    row.append(thumbnail(s.strokes),document.createTextNode(s.label),remove);
    list.append(row);
  });
}
$('#saved').onclick=()=>{showMine();$('#collection').showModal();};
refreshLibrary();
show('Star');
