export type Point={x:number;y:number};
export type Label=Point&{part:string;width:number;anchor:Point;start:Point};
export const labelAt=(labels:Label[],p:Point)=>labels.find(l=>
  Math.abs(l.x-p.x)<=l.width/2 && Math.abs(l.y-p.y)<=12)?.part;

// Reserve space outside the drawable model, including when it is zoomed in.
export function labelInsets(width:number){
  return width>=600?{x:150,y:0}:{x:0,y:48};
}

type Target={part:string;anchor:Point};

function arrange(targets:Target[],width:number,height:number,sideColumns:boolean,first:boolean){
  const count=targets.length;
  const spacing=sideColumns?Math.min(66,(height-16)/count):width/count;
  const direction=first?1:-1;
  const order=(target:Target)=>sideColumns?target.anchor.y:target.anchor.x;
  targets.sort((a,b)=>order(a)-order(b));
  return targets.map(({part,anchor},i)=>{
    const span=Math.min(130,sideColumns?130:spacing-10,Math.max(60,part.length*7+20));
    const x=sideColumns?(first?8+span/2:width-8-span/2):(i+.5)*spacing;
    const y=sideColumns?height/2+(i-(count-1)/2)*spacing:first?20:height-20;
    const start=sideColumns?{x:x+direction*span/2,y}:{x,y:y+direction*12};
    return {part,anchor,width:span,x,y,start};
  });
}

// Project a callout onto a depth-tested pixel of the named mesh. Projected
// centroids alone can land inside holes or on an occluding component.
export function visibleLabels(pixels:Uint8Array,w:number,h:number,width:number,height:number,parts:string[]){
  const groups=new Map<number,{x:number;y:number;indices:number[]}>();
  for(let i=0;i<w*h;i++){
    const index=pixels[i*4]+256*pixels[i*4+1]-1;
    if(!parts[index]||pixels[i*4+3]!==255)continue;
    let group=groups.get(index);
    if(!group){group={x:0,y:0,indices:[]};groups.set(index,group);}
    group.x+=i%w;group.y+=Math.floor(i/w);group.indices.push(i);
  }
  const sideColumns=labelInsets(width).x>0;
  const capacity=sideColumns?Math.min(6,Math.floor(height/48)):Math.max(1,Math.floor(width/112));
  const limit=Math.min(capacity*2,Math.max(5,Math.round(width*height/42000)));
  const targets:Target[]=[];
  for(const [id,{x,y,indices}] of [...groups].sort((a,b)=>b[1].indices.length-a[1].indices.length)){
    if(indices.length<12||targets.length>=limit)break;
    let best=Infinity,nearest=indices[0];
    for(const i of indices){
      const score=(i%w-x/indices.length)**2+(Math.floor(i/w)-y/indices.length)**2;
      if(score<best){best=score;nearest=i;}
    }
    const anchor={x:(nearest%w+.5)*width/w,y:height-(Math.floor(nearest/w)+.5)*height/h};
    targets.push({part:parts[id],anchor});
  }
  // Assign the nearest edge, then order along it to avoid crossing leaders.
  const offset=({anchor}:Target)=>sideColumns?anchor.x-width/2:anchor.y-height/2;
  targets.sort((a,b)=>offset(a)-offset(b));
  const split=Math.max(targets.length-capacity,Math.min(capacity,targets.filter(t=>offset(t)<0).length));
  return [...arrange(targets.slice(0,split),width,height,sideColumns,true),
    ...arrange(targets.slice(split),width,height,sideColumns,false)];
}
