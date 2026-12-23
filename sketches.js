// Original drawing templates in a 400 × 320 sketchbook.
const Sketches = (() => {
  function curve(steps,fn) {
    return Array.from({length:steps+1}, (_,i)=>fn(i/steps));
  }
  const examples = {
    Star: [[[191,39],[222,115],[319,120],[246,180],[266,268],
      [193,215],[111,271],[139,181],[68,123],[157,119],[192,41]]],
    Heart: [curve(80,f=>{
      const t=f*Math.PI*2;
      return [200+114*Math.sin(t)**3,149-7*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))];
    })],
    Bolt: [[[227,37],[99,180],[181,171],[140,286],[299,124],[212,139],[227,37]]],
    Spiral: [curve(120,f=>[193+125*f*Math.cos(f*15),157+111*f*Math.sin(f*15)])],
    Cat: [
      [[91,151],[86,46],[157,107],[198,99],[238,105],[307,46],[304,151],[320,196],[299,236],[256,260],[201,267],[145,261],[101,235],[79,194],[91,151]],
      [[145,151],[146,169]],[[251,151],[250,169]],[[181,190],[199,201],[217,190],[181,190]],
      [[165,214],[184,216],[199,201],[214,216],[233,214]],
      [[122,189],[50,177]],[[122,209],[56,227]],[[277,188],[348,176]],[[277,211],[346,225]]
    ],
    Smile: [
      curve(60,t=>[198+116*Math.cos(t*2*Math.PI),162+117*Math.sin(t*2*Math.PI)]),
      [[156,122],[156,149]],[[241,122],[241,149]],
      curve(26,t=>[135+129*t,186+39*Math.sin(t*Math.PI)])
    ]
  };
  function variant(label,n) {
    // Deterministic shear, aspect and wobble. Variant 0 is held for the UI.
    return examples[label].map(line=>line.map(([x,y],i)=>{
      const factor=[.015,-.10,.08,-.04,.05][n];
      return [x+(y-160)*factor+Math.sin(i*1.4+n)*3,
              y+(x-200)*factor*.5+Math.cos(i*1.6+n)*3+(y-160)*(n-2)*.04];
    }));
  }
  const library=Object.keys(examples).flatMap(label=>[1,2,3,4].map(n=>({label,strokes:variant(label,n)})));
  return { examples,variant,library };
})();
if (typeof module !== 'undefined') module.exports=Sketches;
