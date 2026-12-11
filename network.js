/* Deterministic spring layout: one shared Chinese node per exact translation.
   Link attraction, node repulsion and collision avoidance reveal real clusters. */
window.ScentenceNetwork={draw(svg,edges,{onWord,onLink,labels}){
 if(svg._dispose)svg._dispose();
 const ns='http://www.w3.org/2000/svg',W=1000,H=620;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height='';svg.replaceChildren();
 const make=(tag,attrs={},parent=svg)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el};
 const nodes=[],map=new Map();
 for(const e of edges)for(const [lang,term] of [['en',e.en],['zh',e.zh]]){const key=lang+':'+term;if(!map.has(key)){const n={key,term,lang,count:0,neighbors:new Set(),vx:0,vy:0,pinned:false};nodes.push(n);map.set(key,n)}map.get(key).count+=e.count;}
 const links=edges.map(e=>{const a=map.get('en:'+e.en),b=map.get('zh:'+e.zh);a.neighbors.add(b);b.neighbors.add(a);return {a,b,data:e}});
 nodes.forEach((n,i)=>{const a=i*2.399963229728653,r=35+210*Math.sqrt((i+1)/nodes.length);n.x=W/2+Math.cos(a)*r*1.5;n.y=H/2+Math.sin(a)*r;n.r=(n.lang==='en'?12:6)+7*(Math.sqrt(n.neighbors.size)-1);n.labelWidth=Math.min(200,n.term.length*(n.lang==='zh'?14:7));});
 const stage=make('g',{id:'network-stage'}),edgeLayer=make('g',{},stage),nodeLayer=make('g',{},stage);
 links.forEach((l,i)=>{l.el=make('g',{'data-edge':i,class:'edge',tabindex:0,role:'button','aria-label':`${l.data.en} / ${l.data.zh}: ${l.data.count}`},edgeLayer);l.line=make('line',{'stroke-width':Math.min(5,1+Math.sqrt(l.data.count)),class:'link-line'},l.el);l.hit=make('line',{'stroke-width':16,class:'link-hit'},l.el);make('title',{},l.el).textContent=`${l.data.en} / ${l.data.zh} · ${l.data.count}`;l.el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onLink(l.data)}};});
 nodes.forEach((n,i)=>{n.el=make('g',{'data-node':i,'data-node-language':n.lang,'data-degree':n.neighbors.size,class:'node '+n.lang,tabindex:0,role:'button','aria-label':`${n.term}: ${n.count}`},nodeLayer);make('circle',{r:n.r},n.el);const label=make('text',{y:n.r+17,'text-anchor':'middle'},n.el);label.textContent=n.term;make('title',{},n.el).textContent=`${n.term} · ${n.count} · ${n.neighbors.size} ${labels.connections}`;n.el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onWord(n.term,n.lang)}if(e.key==='Escape'){n.pinned=false;reheat()}};n.el.onpointerenter=()=>highlight(n);n.el.onpointerleave=()=>highlight(null);n.el.onfocus=()=>highlight(n);n.el.onblur=()=>highlight(null);n.el.ondblclick=e=>e.preventDefault();});
 function highlight(n){nodes.forEach(x=>x.el.classList.toggle('dim',!!n&&x!==n&&!n.neighbors.has(x)));links.forEach(l=>{l.el.classList.toggle('dim',!!n&&l.a!==n&&l.b!==n);l.el.classList.toggle('lit',!!n&&(l.a===n||l.b===n))});}
 let zoom=1,pan={x:0,y:0},frame=0,steps=0,disposed=false,inView=false,motionTime=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function step(alpha){
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.1;const rep=Math.min(5,3200/(d*d))*alpha;const gap=a.r+b.r+45;if(d<gap){const force=(gap-d)*.045*alpha;a.vx-=dx/d*force;a.vy-=dy/d*force;b.vx+=dx/d*force;b.vy+=dy/d*force;}a.vx-=dx/d*rep;a.vy-=dy/d*rep;b.vx+=dx/d*rep;b.vy+=dy/d*rep;
   // Separate nearby labels horizontally when their vertical bands overlap.
   if(Math.abs((a.y+a.r)-(b.y+b.r))<22&&Math.abs(dx)<(a.labelWidth+b.labelWidth)/2+10){const push=.65*alpha*(dx<0?-1:1);a.vx-=push;b.vx+=push;}
  }
  links.forEach(l=>{const dx=l.b.x-l.a.x,dy=l.b.y-l.a.y,d=Math.hypot(dx,dy)||1,desired=105+l.a.r+l.b.r;const f=(d-desired)*.012*alpha;l.a.vx+=dx/d*f;l.a.vy+=dy/d*f;l.b.vx-=dx/d*f;l.b.vy-=dy/d*f});
  nodes.forEach(n=>{n.vx+=(W/2-n.x)*.00035*alpha;n.vy+=(H/2-n.y)*.00035*alpha;if(n.pinned){n.vx=n.vy=0;return}n.vx*=.78;n.vy*=.78;n.x+=n.vx;n.y+=n.vy;});
 }
 function draw(){stage.setAttribute('transform',`translate(${pan.x} ${pan.y}) scale(${zoom})`);nodes.forEach(n=>{n.el.setAttribute('transform',`translate(${n.x} ${n.y})`);n.el.classList.toggle('pinned',n.pinned)});links.forEach(l=>{for(const el of [l.line,l.hit])for(const [k,v] of Object.entries({x1:l.a.x,y1:l.a.y,x2:l.b.x,y2:l.b.y}))el.setAttribute(k,v)});}
 function tick(){
  if(disposed||!inView||document.hidden||reduced.matches)return;
  motionTime+=.018;
  // Gentle changing forces keep the real links alive without moving pinned nodes.
  nodes.forEach((n,i)=>{if(!n.pinned){n.vx+=Math.sin(motionTime+i*2.4)*.09;n.vy+=Math.cos(motionTime*.8+i*1.7)*.09}});
  step(Math.max(.12,.5-steps/240));draw();steps++;frame=requestAnimationFrame(tick);
 }
 function reheat(){cancelAnimationFrame(frame);steps=0;if(reduced.matches){for(let i=0;i<70;i++)step(.5);draw()}else if(inView&&!document.hidden)frame=requestAnimationFrame(tick)}
 const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)reheat();else cancelAnimationFrame(frame)},{threshold:.05});observer.observe(svg);
 const visibility=()=>{if(document.hidden)cancelAnimationFrame(frame);else reheat()};document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',reheat);
 function fit(){
  if(!nodes.length)return;
  const left=Math.min(...nodes.map(n=>n.x-Math.max(n.r,n.labelWidth/2)-12)),right=Math.max(...nodes.map(n=>n.x+Math.max(n.r,n.labelWidth/2)+12));
  const top=Math.min(...nodes.map(n=>n.y-n.r-12)),bottom=Math.max(...nodes.map(n=>n.y+n.r+38));
  zoom=Math.max(.7,Math.min(1.6,(W-80)/Math.max(1,right-left),(H-60)/Math.max(1,bottom-top)));
  pan={x:W/2-(left+right)/2*zoom,y:H/2-(top+bottom)/2*zoom};draw();
 }
 for(let i=0;i<420;i++)step(Math.max(.18,1-i/460));fit();
 const point=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};let drag=null;
 svg.onpointerdown=e=>{if(e.button!==0)return;const p=point(e),el=e.target.closest('[data-node]');drag={node:el?nodes[+el.dataset.node]:null,edge:e.target.closest('[data-edge]')?.dataset.edge,start:p,last:p,moved:false};svg.setPointerCapture(e.pointerId)};
 svg.onpointermove=e=>{if(!drag)return;const p=point(e),dx=p.x-drag.last.x,dy=p.y-drag.last.y;if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>5)drag.moved=true;if(drag.moved){if(drag.node){drag.node.pinned=true;drag.node.x+=dx/zoom;drag.node.y+=dy/zoom;reheat()}else{pan.x+=dx;pan.y+=dy}draw()}drag.last=p};
 svg.onpointerup=()=>{const d=drag;drag=null;if(!d||d.moved)return;if(d.node)onWord(d.node.term,d.node.lang);else if(d.edge!==undefined)onLink(links[+d.edge].data)};svg.onpointercancel=()=>drag=null;
 function scale(factor,anchor={x:W/2,y:H/2}){const next=Math.max(.1,Math.min(5,zoom*factor)),ratio=next/zoom;pan.x=anchor.x-(anchor.x-pan.x)*ratio;pan.y=anchor.y-(anchor.y-pan.y)*ratio;zoom=next;draw()}
 svg.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?1.1:1/1.1,point(e))};
 const controls={zoom:scale,reset(){cancelAnimationFrame(frame);nodes.forEach(n=>n.pinned=false);for(let i=0;i<150;i++)step(.4);fit();reheat()},dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',reheat)}};
 svg._dispose=controls.dispose;
 return {...controls,nodes:nodes.length,shared:nodes.filter(n=>n.lang==='zh'&&n.neighbors.size>1).length};
}};
