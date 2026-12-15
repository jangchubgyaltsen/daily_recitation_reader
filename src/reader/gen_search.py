"""生成 redesign/styles/search.js（上线线程 12-15，w：同音字和别名搜索）。
同音字表 PY 沿用旧版 tools/gen_pinyin.py 的结果（从旧版网页取，存在 build/py.txt）；
别名 ALIAS 读 rituals/search-aliases.list；另外把每部里咒语行（没汉文的行）的汉字音译收进来，输「嗡嘛呢」能找到观音心咒。
用法：python3 gen_search.py（改了别名表或仪轨数据后重跑，再跑 build_site.py）"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); PF = '/mnt/project-files'
PY = open(f'{H}/py.txt', encoding='utf-8').read().strip()
AL = []
for ln in open(f'{PF}/rituals/search-aliases.list', encoding='utf-8'):
    ln = ln.split('#')[0].strip()
    if ln: AL.append(ln.split())
idx = json.load(open(f'{PF}/redesign/proto/index.json', encoding='utf-8'))
MT = {}
for it in idx['items']:
    p = None
    for d in (f'{PF}/redesign/styles/r', f'{PF}/redesign/proto/r'):
        if os.path.exists(f'{d}/{it["id"]}.json'): p = f'{d}/{it["id"]}.json'; break
    if not p: continue
    r = json.load(open(p, encoding='utf-8')); s = []
    for sec in r.get('sections', []):
        for l in sec.get('lines', []):
            if not (l.get('zh') or '').strip() and (l.get('php') or '').strip():
                s.append(re.sub(r'\s+', '', l['php'])[:40])
    t = '|'.join(dict.fromkeys(s))[:240]
    if t: MT[it['id']] = t
js = open(f'{H}/search.tmpl.js', encoding='utf-8').read()
js = js.replace('__PY__', json.dumps(PY, ensure_ascii=False)).replace('__AL__', json.dumps(AL, ensure_ascii=False)).replace('__MT__', json.dumps(MT, ensure_ascii=False))
open(f'{PF}/redesign/styles/search.js', 'w', encoding='utf-8').write(js)
print(len(AL), '组别名', len(MT), '部有咒文', len(js.encode()) // 1024, 'KB')
