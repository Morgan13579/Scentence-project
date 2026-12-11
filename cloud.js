window.ScentenceCloud={draw(container,terms,{mode,seed,onWord,empty,countLabel}){
 if(container._dispose)container._dispose();
 let randomState=Number(seed)||1;
 const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296};
 let candidates=[...terms];
 if(mode==='random')for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
 candidates=candidates.slice(0,70).sort((a,b)=>b.count-a.count);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');let oldWidth=0;
 function layout(){
  const width=Math.floor(container.clientWidth);if(width===oldWidth)return;oldWidth=width;
  const height=width<500?580:Math.min(610,Math.max(420,width*.58));container.style.height=height+'px';container.replaceChildren();
  if(!candidates.length){const p=document.createElement('p');p.className='empty';p.textContent=empty;container.append(p);container.dataset.count='0';return;}
  const max=terms[0]?.count||1,palette=['#355e4e','#795d88','#876d39','#46776a','#916c87'];let placed=[];
  // Measure each word, then pack its padded rectangle along an elliptical spiral.
  for(const factor of [1,.9,.8]){
   const attempt=[];
   for(let i=0;i<candidates.length;i++){
    const word=candidates[i],size=Math.max(14,(14+(width<500?32:66)*Math.pow(word.count/max,1.35))*factor);
    ctx.font=`${size}px Georgia`;const w=Math.ceil(ctx.measureText(word.term).width)+10,h=Math.ceil(size*1.15)+6;
    const phase=mode==='random'?(i*2.399+Number(seed)%19):i*2.399;
    for(let j=0;j<24000;j++){
     const radius=1.9*Math.sqrt(j),angle=j*.18+phase,x=width/2+Math.cos(angle)*radius*1.5-w/2,y=height/2+Math.sin(angle)*radius-h/2;
     if(x<6||y<6||x+w>width-6||y+h>height-6)continue;
     if([[x,y],[x+w,y],[x,y+h],[x+w,y+h]].some(([a,b])=>((a-width/2)/(width/2-6))**2+((b-height/2)/(height/2-6))**2>1))continue;
     if(attempt.some(p=>x<p.x+p.w&&x+w>p.x&&y<p.y+p.h&&y+h>p.y))continue;
     attempt.push({...word,x,y,w,h,size,color:palette[i%palette.length]});break;
    }
   }
   if(attempt.length>placed.length)placed=attempt;if(placed.length===candidates.length)break;
  }
  for(const item of placed){const button=document.createElement('button');button.className='cloud-word';button.textContent=item.term;button.title=`${item.term}: ${item.count} ${countLabel}`;button.setAttribute('aria-label',button.title);Object.assign(button.style,{left:item.x+'px',top:item.y+'px',width:item.w+'px',height:item.h+'px',fontSize:item.size+'px',color:item.color});button.onclick=()=>onWord(item.term);container.append(button)}
  container.dataset.count=String(placed.length);
 }
 const observer=new ResizeObserver(layout);observer.observe(container);container._dispose=()=>observer.disconnect();layout();
}};
