#!/usr/bin/env python3
"""打包版剥掉原型的预览脚手架（原型本身不动）。build_site.build_html() 最后调用 strip(html, other_js)。

- HTML：顶部预览栏 <nav id="sw">（含所有变体开关）、方案页 <section id="plan">
- JS：交给 strip.js 在语法树上删开关代码、按定值剪分支、删没人调用的函数
- 定值从原型代码里算：开关初始化那行（let v0=…;set(v0)）用 node 跑一遍；其他只在启动时写一次字面量的 data-*
  （{const v='3';APP.dataset.cbv=v;…}）也算定值；还有别处会写的属性不算。
缺 node 或 acorn 时原样返回（打出来的仍能用，只是没剥）。
"""
import json, os, re, shutil, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))


def log(*a):
    print('[strip]', *a)


LAST_FIXED = {}  # 给 optimize.py 剪 CSS 用
LAST_IDS = set()  # 剥掉的预览栏/方案页里的元素 id（optimize.py 删只给它们用的样式）


def strip(html, other_js):
    if not shutil.which('node') or not os.path.isdir(os.path.join(HERE, 'node_modules', 'acorn')):
        log('没有 node/acorn（在 src/reader 下 npm ci），不剥预览代码')
        return html
    nav = re.search(r'<nav id="sw".*?</nav>\s*', html, re.S)
    plan = re.search(r'<section id="plan">.*?</section>\s*', html, re.S)
    if not nav or not plan:
        raise SystemExit('[strip] 找不到预览栏或方案页')
    sw_ids = set(re.findall(r'id="(\w+)"', nav.group(0))) | {'sw'}
    LAST_IDS.clear()
    LAST_IDS.update(sw_ids | set(re.findall(r'id="([\w-]+)"', plan.group(0))) | {'plan'})
    html = html[:plan.start()] + html[plan.end():]
    html = html[:nav.start()] + html[nav.end():]

    # 主脚本：最大的那个 <script>
    blocks = list(re.finditer(r'<script>(.*?)</script>', html, re.S))
    main = max(blocks, key=lambda m: len(m.group(1)))
    js = main.group(1)
    sw_ids |= set(re.findall(r"getElementById\('(\w+sw)'\)", js)) | set(re.findall(r"'#(\w+sw)\b", js))

    # 开关定值
    m = re.search(r"\[(\['qesw','qe'\].*?)\]\.forEach\(\(\[id,k\]\)=>\{", js, re.S)
    v = re.search(r"let v0=(.*?);set\(v0\)\}\);", js[m.end():], re.S)
    keys = [k for _, k in re.findall(r"\['(\w+)','(\w+)'\]", m.group(1))]
    code = ("const keys=%s;const o={};for(const k of keys){const ls={get:(a,d)=>d};let v0=%s;o[k]=v0}"
            "console.log(JSON.stringify(o))") % (json.dumps(keys), v.group(1))
    sv = json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)
    sv = {k: ('' if x is None else str(x)) for k, x in sv.items()}

    # 其他只在启动时写一次字面量的
    ds = {}
    for mm in re.finditer(r"\{(?:const|let) v='([^']*)';APP\.dataset\.(\w+)=v;", js):
        ds[mm.group(2)] = mm.group(1)
    ds.update(sv)
    ds['s'] = 'pecha'
    # 还有别处写的（除了上面这些初始化、开关 set()、开关点击里的写法）→ 不算定值
    rest = re.sub(r"\{(?:const|let) v='[^']*';APP\.dataset\.\w+=v;", '{', js)
    rest = rest.replace(m.group(0), '')
    rest = re.sub(r"(?:false&&)?document\.getElementById\('\w+sw'\)\.addEventListener\('click',e=>\{.*?\}\);", '', rest)
    for k in list(ds):
        writes = re.findall(r'APP\.dataset\.%s\s*=(?!=)' % k, rest)
        if k == 's':
            writes = [w for w in re.findall(r"APP\.dataset\.s\s*=(?!=)\s*([^;,)]+)", rest) if w.strip() not in ("st", "'pecha'")]
        if writes:
            log('不算定值', k)
            del ds[k]
    for k in ['wc', 'nm']:  # 别的元素也有 data-wc/data-nm（目录卡、编辑行），不能折 APP 以外的，这里只折 APP.dataset，保留也无妨
        pass

    with tempfile.TemporaryDirectory() as td:
        open(td + '/m.js', 'w', encoding='utf8').write(js)
        open(td + '/o.txt', 'w', encoding='utf8').write(other_js + ''.join(b.group(1) for b in blocks if b is not main))
        json.dump({'dataset': ds, 'switchVals': sv, 'swIds': sorted(sw_ids), 'foldAfter': '{const F='}, open(td + '/f.json', 'w'))
        r = subprocess.run(['node', os.path.join(HERE, 'strip.js'), td + '/m.js', td + '/o.txt', td + '/f.json'],
                           capture_output=True, text=True)
        if r.returncode:
            raise SystemExit('[strip] strip.js 失败：' + r.stderr[-3000:])
        log(r.stderr.strip(), f'主脚本 {len(js.encode()) // 1024}K → {len(r.stdout.encode()) // 1024}K')
        js2 = r.stdout
    LAST_FIXED.clear()
    LAST_FIXED.update(ds)
    return html[:main.start(1)] + js2 + html[main.end(1):]
