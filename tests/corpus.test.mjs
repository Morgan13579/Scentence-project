import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../core.js';
const C=globalThis.ScentenceCore;
const data=JSON.parse(fs.readFileSync(new URL('../data/corpus.json',import.meta.url),'utf8'));
test('500 complete, uniquely identified entries preserve traceable bilingual fields',()=>{
 assert.equal(data.rows.length,500);assert.equal(new Set(data.rows.map(r=>r.id)).size,500);
 for(const r of data.rows){for(const k of ['source_text','target_text','source_context','target_context','category','human_checked','unit','key_term'])assert.ok(r[k]);assert.match(r.source.en_url,/^https:\/\//);assert.match(r.source.zh_url,/^https:\/\//);assert.equal(r.source.collected_at,null);}
});
test('only the owner-confirmed 50-entry sample is verified',()=>{
 assert.equal(data.rows.filter(r=>r.review_selected).length,50);assert.equal(new Set(data.meta.review_ids).size,50);
 assert.equal(data.rows.filter(r=>r.pilot_selected).length,25);assert.equal(C.filterRows(data.rows,{checked:'yes'}).length,50);assert.equal(C.filterRows(data.rows,{checked:'no'}).length,450);assert.deepEqual(C.filterRows(data.rows,{checked:'yes'}).map(r=>r.id).sort(),[...data.meta.review_ids].sort());for(const r of data.rows.filter(r=>r.human_checked==='yes')){assert.equal(r.review.result,'pass');assert.deepEqual(r.review.corrections,{});assert.equal(r.review.reviewer,'Corpus owner')};
 assert.equal(C.filterRows(data.rows,{sample:'review'}).length,50);
});
test('categories cover the corpus, and boundary terms obey codebook rules',()=>{
 assert.equal(new Set(data.rows.map(r=>r.category)).size,6);
 for(const r of data.rows.filter(r=>r.source_text.toLowerCase()==='spicy'))assert.equal(r.category,'adjective-scent');
 assert.equal(data.rows.find(r=>r.id==='SC0005').subgroup,'woods');
 assert.equal(data.rows.find(r=>r.id==='SC0368').subgroup,'greenery');
 assert.equal(data.rows.find(r=>r.id==='SC0172').subgroup,'greenery');
});
test('every combination of category, review state and brand reconciles chart totals',()=>{
 for(const category of ['',...new Set(data.rows.map(r=>r.category))])for(const checked of ['','yes','no'])for(const brand of ['',...new Set(data.rows.map(r=>r.brand))]){
 const rows=C.filterRows(data.rows,{category,checked,brand});
 assert.equal(C.frequencies(rows,'source_text').reduce((n,x)=>n+x.count,0),rows.length);
 assert.equal(C.frequencies(rows,'target_text').reduce((n,x)=>n+x.count,0),rows.length);
 assert.equal(C.edges(rows).reduce((n,x)=>n+x.count,0),rows.length);
 const active=new Set(rows.flatMap(r=>r.pairs));
 assert.equal(C.relations(rows,data.pairs).reduce((n,x)=>n+x.count,0),active.size);
 }
});
test('wisteria example counts context once and preserves the Chinese excerpt',()=>{
 const rows=C.filterRows(data.rows,{pos:'noun',category:'noun-flowers',q:'wisteria'}),pairs=C.relations(rows,data.pairs);
 assert.equal(pairs.find(p=>p.key==='sweet|wisteria').count,1);
 assert.equal(pairs.find(p=>p.key==='powdery|heliotrope').count,1);
 const selected=C.filterRows(rows,{pair:'powdery|heliotrope'});assert.equal(selected.length,1);assert.match(selected[0].target_context,/粉香馥郁的洋茉莉/);
});
test('search handles Traditional Chinese, normalizes case, and combines filters',()=>{
 assert.ok(C.filterRows(data.rows,{q:'紫藤'}).length>0);
 assert.deepEqual(C.filterRows(data.rows,{q:'WISTERIA'}),C.filterRows(data.rows,{q:'wisteria'}));
 assert.equal(C.filterRows(data.rows,{q:'nonexistent token 123'}).length,0);
 for(const row of C.filterRows(data.rows,{term:'fresh',termLang:'en',brand:'Burberry'})){assert.equal(row.source_text.toLowerCase(),'fresh');assert.equal(row.brand,'Burberry');}
});
test('CSV includes source links, quotes safely and neutralizes formula cells',()=>{
 const csv=C.csv([{id:'test',source_text:'=1+1',target_text:'a,"b"',source:{en_url:'https://example.org'}}]);
 assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/"'=1\+1"/);assert.match(csv,/"a,""b"""/);assert.match(csv,/https:\/\/example.org/);
});
