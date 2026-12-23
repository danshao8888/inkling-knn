const { sample, predict } = require('./model.js');
const { library } = require('./sketches.js');
const data = library.map(s=>sample(s.label,s.strokes));

// Hold one sample out, rotate only the query, keep the reference set fixed.
for (const angle of [0, 15, 30, 60, 90]) for (const tilt of [false,true]) {
  const t=angle*Math.PI/180;
  const c=Math.cos(t), s=Math.sin(t);
  const rotate=([x,y])=>[x*c-y*s,x*s+y*c];
  const errors=new Map();
  let correct=0, flagged=0;
  for (const item of data) {
    const result=predict(item.strokes.map(line=>line.map(rotate)),data.filter(n=>n!==item),3,tilt);
    if (result.unfamiliar) flagged++;
    if (result.label===item.label) correct++;
    else {
      const name=item.label+' -> '+result.label;
      errors.set(name,1+(errors.get(name)||0));
    }
  }
  console.log(angle+'°','tilt',tilt,correct+'/'+data.length,'correct,',flagged,'distant',Object.fromEntries(errors));
}
