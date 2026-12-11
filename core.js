(function (root) {
  const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase().trim();
  function filterRows(rows, s) {
    const q = normalize(s.q);
    return rows.filter(r => (!s.pos || r.pos === s.pos) && (!s.category || r.category === s.category)
      && (!s.subgroup || r.subgroup === s.subgroup) && (!s.checked || r.human_checked === s.checked)
      && (!s.brand || r.brand === s.brand) && (!s.sample || (s.sample === 'review' ? r.review_selected : r.pilot_selected))
      && (!s.pair || r.pairs.some(p => p.endsWith(':' + s.pair)))
      && (!s.term || normalize(r[s.termLang === 'zh' ? 'target_text' : 'source_text']) === normalize(s.term))
      && (!q || [r.source_text,r.target_text,r.source_context,r.target_context,r.perfume,r.brand,r.id].some(v => normalize(v).includes(q))));
  }
  function frequencies(rows, field) {
    const map = new Map();
    rows.forEach(r => {const key=normalize(r[field]); map.set(key,(map.get(key)||0)+1);});
    return [...map].map(([term,count])=>({term,count})).sort((a,b)=>b.count-a.count || a.term.localeCompare(b.term));
  }
  function edges(rows) {
    const map=new Map();
    rows.forEach(r=>{const en=normalize(r.source_text),zh=r.target_text,key=JSON.stringify([en,zh]);if(!map.has(key))map.set(key,{en,zh,count:0});map.get(key).count++;});
    return [...map.values()].sort((a,b)=>b.count-a.count || a.en.localeCompare(b.en));
  }
  function relations(rows, pairs) {
    const active=new Set(rows.flatMap(r=>r.pairs)), map=new Map();
    pairs.filter(p=>active.has(p.id)).forEach(p=>{if(!map.has(p.key))map.set(p.key,{key:p.key,adjective:p.adjective,noun:p.noun,contexts:new Set(),ids:[]});const item=map.get(p.key);item.contexts.add(p.context_id);item.ids.push(p.id);});
    return [...map.values()].map(p=>({...p,count:p.contexts.size,contexts:[...p.contexts]})).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
  }
  function csv(rows) {
    const fields=['id','source_text','target_text','source_context','target_context','category','subgroup','pos','human_checked','brand','perfume','unit','key_term','en_url','zh_url','collected_at'];
    const escape=value=>'"'+String(value??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
    return '\uFEFF'+[fields.join(','),...rows.map(r=>fields.map(k=>escape(r[k]??r.source?.[k])).join(','))].join('\r\n');
  }
  root.ScentenceCore={normalize,filterRows,frequencies,edges,relations,csv};
})(globalThis);
