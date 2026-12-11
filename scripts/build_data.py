"""Rebuild the static corpus. pip install -r requirements.txt; python scripts/build_data.py.
Preserves workbook text; rule-based annotations are provisional, never human checks.
"""
from pathlib import Path
import csv, hashlib, json, random, re
from collections import Counter
from urllib.parse import urlparse
import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SEED = 20261209
FLOWERS = r'rose|jasmine|lavender|blossom|flower|floral|petal|lily|lilies|iris|hyacinth|peony|honeysuckle|tuberose|lotus|ylang|violet|wisteria|heliotrope|nasturtium|orchid|sweet pea|frangipani|hibiscus|magnolia|geranium|freesia'
FRUITS = r'berr|currant|pear|apple|peach|orange|lemon|tangerine|bergamot|clementine|citrus|mandarin|lime|pomegranate|raspberr|fruit|yuzu'
FOOD = r'vanilla|tonka|almond|honey|syrup|liquorice|pudding|whisk|scotch|cacao|nut|gourmand'
SPICE = r'pepper|cinnamon|ginger|nutmeg|saffron|cardamom|clove|pimento'
SCENT = r'woody|smoky|fragrant|fruity|floral|aromatic|spicy|earthy|leathery|aquatic|marine|salty|sweet|tart|bitter|sour|herbal|musky|nutty|green|fresh|clean|refreshing|zesty|ripe|mellow|verdant'
TEXTURE = r'powdery|chalky|soft|delicate|gentle|warm|cool|icy|crisp|juicy|textural|velvety|dense|deep|intense|strong|rich|subtle|enveloping|sharp'

def classify(term, pos):
    t = term.lower()
    has = lambda words: re.search(r'(?<![a-z])(?:'+words+r')(?![a-z])', t)
    if pos == 'adjective':
        # Texture takes precedence in mixed compounds (e.g. juicy-sweet).
        if has(TEXTURE): return 'adjective-texture', 'temperature' if has('warm|cool|icy') else 'texture' if has('powdery|chalky|soft|delicate|gentle|crisp|juicy|textural|velvety') else 'intensity'
        if has(SCENT): return 'adjective-scent', 'taste' if has('sweet|salty|tart|bitter|sour') else 'scent'
        return 'adjective-character', 'light' if re.search(r'bright|luminous|radiant|colour|sun|rain',t) else 'mood'
    if re.search(r'leaves|leaf|tree|twigs|wood|root',t): return 'noun-materials', 'woods' if re.search(r'wood|tree|twigs',t) else 'greenery'
    if re.search(SPICE,t): return 'noun-edible','spices'
    if re.search(FLOWERS,t) and not re.search(r'rosemary',t): return 'noun-flowers','flowers'
    if re.search(FRUITS,t): return 'noun-edible','fruits'
    if re.search(FOOD,t): return 'noun-edible','gourmand'
    return 'noun-materials', 'woods' if re.search(r'oud|amyris|pine',t) else 'resins' if re.search(r'amber|musk|benzoin|balsam|elemi|incense|labdanum',t) else 'greenery' if re.search(r'moss|ivy|vetiver|mint|thyme|tarragon|patchouli|artemisia|seaweed|rosemary|bay|davana|vegetal|juniper|cypriol',t) else 'accords'

def norm(s): return re.sub(r'\s+', ' ', s).strip().casefold()
def pattern(s): return r'(?<!\w)'+re.escape(s)+r'(?!\w)'
def dump(name, data): (ROOT/'data'/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

def main():
    workbook = ROOT/'SCENTence-corpus.xlsx'
    sheet = openpyxl.load_workbook(workbook,read_only=True,data_only=True).active
    raw = list(sheet.values)[1:]
    ids = [f'SC{i:04d}' for i in range(1,len(raw)+1)]
    sample = random.Random(SEED).sample(ids,50)
    pilot = random.Random(SEED-1).sample(ids,25)
    reviews_path = ROOT/'data/reviews.json'
    reviews = json.loads(reviews_path.read_text()) if reviews_path.exists() else {}
    rows=[]
    for i,r in enumerate(raw):
        perfume,en,zh,pos,en_context,zh_context,en_url,zh_url = r
        assert all(isinstance(v,str) and v.strip() for v in r), f'Incomplete row {i+2}'
        part='noun' if pos.startswith('名詞') else 'adjective'
        category,subgroup=classify(en,part)
        host=urlparse(en_url).hostname
        brand=next((v for k,v in [('burberry','Burberry'),('isseymiyake','Issey Miyake'),('versace','Versace'),('jomalone','Jo Malone London')] if k in host),host)
        context_id=hashlib.sha256('\0'.join([perfume,en_context,zh_context,en_url,zh_url]).encode()).hexdigest()[:12]
        row=dict(id=ids[i],workbook_row=i+2,source_text=en,target_text=zh,key_term=en,unit='term' if len(en.split())==1 else 'short phrase',pos=part,original_pos=pos,category=category,subgroup=subgroup,brand=brand,perfume=perfume,source_context=en_context,target_context=zh_context,context_id=context_id,source=dict(corpus=workbook.name,sheet=sheet.title,row=i+2,en_url=en_url,zh_url=zh_url,collected_at=None),human_checked='no',review_selected=ids[i] in sample,pilot_selected=ids[i] in pilot,annotation_status='provisional',pairs=[])
        review=reviews.get(ids[i],{})
        if review:
            assert review.get('reviewer') and review.get('checked_at') and review.get('source_verified') is True, 'Reviews require explicit human evidence'
            for key,value in review.get('corrections',{}).items():
                assert key in ['source_text','target_text','source_context','target_context','category','subgroup'], key
                row[key]=value
            row['human_checked']='yes'
            row['review']=review
        rows.append(row)
    # Extract only local prenominal links; never treat all words in a sentence as linked.
    adjectives=set(norm(r['source_text']) for r in rows if r['pos']=='adjective')
    adjectives.update(['powdery','sweet','white','soft','floral','english'])
    adjectives.discard('english') # a provenance label is not a sensory descriptor
    adj_rx='(?:'+'|'.join(re.escape(a) for a in sorted(adjectives,key=lambda a:-len(a)))+')'
    prefix_rx=re.compile(r'(?<!\w)('+adj_rx+r'(?:\s*(?:,|and)?\s+'+adj_rx+r')*)\s*$',re.I)
    pairs={}
    for row in rows:
        if row['pos']!='noun': continue
        noun=norm(row['source_text'])
        for match in re.finditer(pattern(noun),norm(row['source_context'])):
            before=norm(row['source_context'])[:match.start()]
            prefix=prefix_rx.search(before)
            if not prefix: continue
            for am in re.finditer(adj_rx,prefix.group(1),re.I):
                adj=norm(am.group())
                if not re.fullmatch(pattern(adj),adj): continue
                key=f'{adj}|{noun}'
                pair_id=f'{row["context_id"]}:{key}'
                pairs[pair_id]=dict(id=pair_id,key=key,adjective=adj,noun=noun,context_id=row['context_id'],evidence=prefix.group(1)+' '+match.group(),method='prenominal-rule-v1',status='provisional')
                row['pairs'].append(pair_id)
    for row in rows:
        if row['pos']=='adjective':
            row['pairs']=[p['id'] for p in pairs.values() if p['context_id']==row['context_id'] and p['adjective']==norm(row['source_text'])]
        row['pairs']=sorted(set(row['pairs']))
    meta=dict(entries=len(rows),brands=len(set(r['brand'] for r in rows)),contexts=len(set(r['context_id'] for r in rows)),source_sha256=hashlib.sha256(workbook.read_bytes()).hexdigest(),review_seed=SEED,review_ids=sample,pilot_seed=SEED-1,pilot_ids=pilot,import_date='2026-12-09',original_sampling_method=None,collected_at=None,exact_duplicate_rows=len(raw)-len(set(tuple(r) for r in raw)),rejected_rows=0,category_counts=dict(Counter(r['category'] for r in rows)))
    payload=dict(meta=meta,rows=rows,pairs=list(pairs.values()))
    dump('corpus.json',payload)
    (ROOT/'data/corpus.js').write_text('window.SCENTENCE_DATA = '+json.dumps(payload,ensure_ascii=False)+';\n')
    dump('review-selection.json',dict(seed=SEED,method='Python random.Random(seed).sample(all 500 stable entry IDs, 50); without replacement',ids=sample))
    # CSV is a review handoff, not an assertion that checking has happened.
    fields=['id','workbook_row','source_text','target_text','category','subgroup','source_context','target_context','en_url','zh_url','review_result','corrected_english','corrected_chinese','corrected_category','notes','checked_at']
    with (ROOT/'data/human-review-50.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader()
        byid={r['id']:r for r in rows}
        for id in sample:
            r=byid[id];out={k:r.get(k,'') for k in fields};out.update(en_url=r['source']['en_url'],zh_url=r['source']['zh_url']);review=reviews.get(id,{});out.update(review_result=review.get('result',''),notes=review.get('notes',''),checked_at=review.get('checked_at',''));writer.writerow(out)
    print(json.dumps(meta,ensure_ascii=False,indent=2));print('Extracted relation instances:',len(pairs))

if __name__=='__main__': main()
