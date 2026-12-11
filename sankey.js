window.ScentenceSankey={draw(svg,edges,{onWord,onLink,empty,entryLabel}){
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs,parent=svg)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el};svg.replaceChildren();svg.dataset.total='0';
 if(!edges.length){svg.setAttribute('viewBox','0 0 1000 180');svg.style.height='180px';make('text',{x:500,y:90,'text-anchor':'middle'}).textContent=empty;return 0;}
 const build=lang=>{const m=new Map();edges.forEach(e=>{if(!m.has(e[lang]))m.set(e[lang],{term:e[lang],lang,count:0,offset:0});m.get(e[lang]).count+=e.count});return [...m.values()].sort((a,b)=>b.count-a.count||a.term.localeCompare(b.term))};
 const left=build('en'),right=build('zh'),rank=new Map(left.map((n,i)=>[n.term,i]));
 // Weighted source order reduces ribbon crossings without changing quantities.
 const center=n=>edges.filter(e=>e.zh===n.term).reduce((v,e)=>v+rank.get(e.en)*e.count,0)/n.count;
 right.sort((a,b)=>center(a)-center(b)||a.term.localeCompare(b.term));
 const total=edges.reduce((v,e)=>v+e.count,0),height=Math.max(460,Math.max(left.length,right.length)*30+60),gap=14,scale=(height-60-gap*(Math.max(left.length,right.length)-1))/total;
 svg.setAttribute('viewBox',`0 0 1000 ${height}`);svg.style.height=height+'px';svg.dataset.total=total;
 const nodes=[...left,...right];for(const column of [left,right]){let y=30+(height-60-(total*scale+gap*(column.length-1)))/2;for(const n of column){n.y=y;n.h=n.count*scale;y+=n.h+gap}}
 const en=new Map(left.map(n=>[n.term,n])),zh=new Map(right.map(n=>[n.term,n])),rightRank=new Map(right.map((n,i)=>[n.term,i]));
 const bands=make('g',{class:'sankey-bands'}),nodeGroup=make('g',{class:'sankey-nodes'});const paths=[];
 const activate=(el,fn)=>{el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}};
 edges=[...edges].sort((a,b)=>rank.get(a.en)-rank.get(b.en)||rightRank.get(a.zh)-rightRank.get(b.zh));
 for(const e of edges){const a=en.get(e.en),b=zh.get(e.zh),y1=a.y+a.offset,y2=b.y+b.offset,h=e.count*scale;a.offset+=h;b.offset+=h;
 const path=make('path',{d:`M 290 ${y1} C 470 ${y1} 530 ${y2} 710 ${y2} L 710 ${y2+h} C 530 ${y2+h} 470 ${y1+h} 290 ${y1+h} Z`,class:'sankey-band',tabindex:0,role:'button','data-count':e.count,'aria-label':`${e.en} / ${e.zh}: ${e.count} ${entryLabel}`,fill:['#6c927e','#9a82a8','#ad955e','#7d9c94'][rank.get(e.en)%4]},bands);
 make('title',{},path).textContent=`${e.en} / ${e.zh} · ${e.count} ${entryLabel}`;activate(path,()=>onLink(e));paths.push({el:path,e});
 }
 const highlight=(term,lang)=>{paths.forEach(p=>p.el.classList.toggle('dim',!!term&&p.e[lang]!==term))};
 for(const n of nodes){const x=n.lang==='en'?274:710,g=make('g',{class:'sankey-node '+n.lang,tabindex:0,role:'button','aria-label':`${n.term}: ${n.count} ${entryLabel}`},nodeGroup);make('rect',{x,y:n.y,width:16,height:n.h,rx:3},g);make('text',{x:n.lang==='en'?260:740,y:n.y+n.h/2+5,'text-anchor':n.lang==='en'?'end':'start'},g).textContent=n.term;make('title',{},g).textContent=`${n.term} · ${n.count} ${entryLabel}`;activate(g,()=>onWord(n.term,n.lang));g.onpointerenter=g.onfocus=()=>highlight(n.term,n.lang);g.onpointerleave=g.onblur=()=>highlight(null);}
 return total;
}};
