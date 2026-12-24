// A full board for any number of cities: straight avenues, straight streets, every city open.
const BOARD_ROWS={2:[2],3:[1,2],4:[2,2],5:[2,3],6:[3,3],7:[3,4],8:[4,4],9:[3,3,3],10:[3,4,3],11:[4,3,4],12:[4,4,4],13:[4,5,4]};
function boardLayout(count){
 if(count===13)return paintedLayout();
 const rows=BOARD_ROWS[count],x0=46,x1=1626,H=941,ring=rows.length===1,top=16,rowH=(H-top-46)/rows.length,step=rows.length===3?62:ring?108:99;
 // Three cities: the first row has a single city, so it gets more height.
 const share=count===3?[.57,.43]:rows.map(()=>1/rows.length),aves=ring?[46,H-46]:rows.map((_,r)=>top+rowH*rows.length*share.slice(0,r+1).reduce((p,q)=>p+q,0)),line=ring?[1]:rows.map((_,r)=>r),road=21,cells=[];
 const nodes=[],at=new Map(),spots=[],roads=[],places=[],cities=[];
 const add=(x,y,city=null)=>{nodes.push({id:nodes.length,x,y,city,links:[]});return nodes.length-1},join=(a,b)=>{nodes[a].links.push(b);nodes[b].links.push(a)};
 const walk=(a,b)=>{const A=nodes[a],B=nodes[b],n=Math.max(1,Math.round(Math.hypot(A.x-B.x,A.y-B.y)/step));let prev=a;for(let i=1;i<n;i++){const id=add(A.x+(B.x-A.x)*i/n,A.y+(B.y-A.y)*i/n);join(prev,id);prev=id}join(prev,b)};
 rows.forEach((k,r)=>{for(let i=0;i<k;i++){const x=x0+(x1-x0)*(i+.5)/k,y=aves[line[r]];cities.push(add(x,y-46,cities.length));const first=!ring&&r===0,half=(x1-x0)/k/2,x2=first?(i?x-half:0):x-half+road,x3=first?(i===k-1?1672:x+half):x+half-road,y2=ring?aves[0]+road:first?0:aves[r-1]+road,y3=y-road;
  cells.push({x:x2,y:y2,w:x3-x2,h:y3-y2,gate:x,open:first,left:first&&i>0,right:first&&i<k-1});spots.push({x,y:(y2+y3)/2+20,w:Math.min(x3-x2,(y3-y2)*1.3)})}});
 const streets=[];(ring?[0]:rows.slice(1).map((_,r)=>r)).forEach(r=>{const k=rows[ring?0:r+1];for(let j=0;j<=k;j++)streets.push({x:x0+(x1-x0)*j/k,r})});
 const key=(x,r)=>Math.round(x)+','+r,stops=aves.map(()=>new Set([x0,x1]));
 cities.forEach(id=>stops[aves.findIndex(y=>Math.abs(y-46-nodes[id].y)<1)].add(nodes[id].x));streets.forEach(s=>{stops[s.r].add(s.x);stops[s.r+1].add(s.x)});
 stops.forEach((set,r)=>{const xs=[...set].sort((a,b)=>a-b).filter((x,i,all)=>!i||x-all[i-1]>1);xs.forEach(x=>{at.set(key(x,r),add(x,aves[r]));const crossing=x===x0||x===x1||streets.some(s=>Math.abs(s.x-x)<1&&(s.r===r||s.r+1===r));if(crossing||!streets.some(s=>Math.abs(s.x-x)<92&&(s.r===r||s.r+1===r)))places.push([x,aves[r]])});for(let i=1;i<xs.length;i++)walk(at.get(key(xs[i-1],r)),at.get(key(xs[i],r)));roads.push({x:x0,y:aves[r],w:x1-x0,h:0})});
 streets.forEach(s=>{walk(at.get(key(s.x,s.r)),at.get(key(s.x,s.r+1)));roads.push({x:s.x,y:aves[s.r],w:0,h:aves[s.r+1]-aves[s.r]})});
 cities.forEach(id=>{const n=nodes[id],r=aves.findIndex(y=>Math.abs(y-46-n.y)<1);join(id,at.get(key(n.x,r)));roads.push({x:n.x,y:aves[r]-54,w:0,h:54,gate:true})});
 return {nodes,cities,start:at.get(key(x0,0)),spots,roads,places,cells};
}
const PAINTED={scale:1672/1600,rows:[301,563,791],ends:[[[262,1385]],[[216,1437]],[[268,1383]]],streets:[[360,0],[667,0],[962,0],[1238,0],[440,1],[1172,1]],
 gates:[[262,0],[640,0],[1027,0],[1385,0],[216,1],[517,1],[812,1],[1115,1],[1437,1],[268,2],[623,2],[1000,2],[1383,2]]};
// The 13-city board is a painting: nodes follow the roads that are already on it.
function paintedLayout(){
 const p=PAINTED,z=p.scale,nodes=[],at=new Map(),cities=[],spots=[];
 const add=(x,y,city=null)=>{nodes.push({id:nodes.length,x:x*z,y:y*z,city,links:[]});return nodes.length-1},join=(a,b)=>{nodes[a].links.push(b);nodes[b].links.push(a)};
 const walk=(a,b)=>{const A=nodes[a],B=nodes[b],n=Math.max(1,Math.round(Math.hypot(A.x-B.x,A.y-B.y)/57));let prev=a;for(let i=1;i<n;i++){const id=add((A.x+(B.x-A.x)*i/n)/z,(A.y+(B.y-A.y)*i/n)/z);join(prev,id);prev=id}join(prev,b)};
 p.gates.forEach(([x,r],i)=>{cities.push(add(x,p.rows[r]-44,i));spots.push({x:x*z,y:(p.rows[r]-140)*z,w:290})});
 p.ends.forEach((list,r)=>list.forEach(([from,to])=>{const xs=[...new Set([from,to,...p.gates.filter(g=>g[1]===r).map(g=>g[0]),...p.streets.filter(s=>s[1]===r||s[1]+1===r).map(s=>s[0])])].filter(x=>x>=from&&x<=to).sort((a,b)=>a-b);xs.forEach(x=>at.set(x+','+r,add(x,p.rows[r])));for(let i=1;i<xs.length;i++)walk(at.get(xs[i-1]+','+r),at.get(xs[i]+','+r))}));
 p.streets.forEach(([x,r])=>walk(at.get(x+','+r),at.get(x+','+(r+1))));p.gates.forEach(([x,r],i)=>join(cities[i],at.get(x+','+r)));
 return {nodes,cities,start:at.get('262,0'),spots,roads:[],places:[],painted:true};
}
