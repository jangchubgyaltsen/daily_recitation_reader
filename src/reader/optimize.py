#!/usr/bin/env python3
"""打包后的提速处理（build_site.py 最后调用；原型不受影响）。

1. 删打包版用不到的 CSS：原型顶栏「方案/风格/变体」开关在打包版里藏起来了，这些 data-* 变体的值就固定不变，
   选择器里要求别的取值的规则永远匹配不到，删掉（S.s 固定 pecha、body data-dev 固定 full 同理）。
   固定值不是手写的：从 index.html 里那段开关初始化代码（let v0=…;set(v0)）用 node 算出来；
   有别处会改的属性（dataset.k= / 模板里写 data-k=）一律不删。
2. 压缩：CSS 用 esbuild 压。JS 不压：主程序包在 { } 块里，esbuild 即使只去空白也会把块内函数改名（renderHome→renderHome2），
   别的脚本、控制台和测试靠全局名字调用的地方会坏；gzip 后 JS 空白占比本来就小。
3. 霞鹜文楷（Kai）按字频切成 8 片 + unicode-range：首页只下载用到的几片；sw.js 照旧全部离线缓存。

缺 node/esbuild 或 fontTools 时跳过对应步骤，打出来的仍是能用的（未提速）版本。
"""
import collections, glob, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from cssprune import prune, strip_not  # noqa: E402
import strip_preview  # noqa: E402

KAI_CHUNKS = 8


def log(*a):
    print('[optimize]', *a)


def node_ok():
    return shutil.which('node') and os.path.isdir(os.path.join(HERE, 'node_modules', 'esbuild'))


# ---------- 1. 固定的变体值 ----------
def fixed_variants(html, other_js):
    import strip_preview
    if strip_preview.LAST_FIXED:  # 预览代码已剥掉，用剥的时候算好的定值（同一套规则）
        f = dict(strip_preview.LAST_FIXED)
        for k in ['wc', 'nm', 'hv']:  # 别的元素也带 data-wc / data-nm，不按 APP 的值剪
            f.pop(k, None)
        f['dev'] = 'full'
        return f
    m = re.search(r"\[(\['qesw','qe'\].*?)\]\.forEach\(\(\[id,k\]\)=>\{", html, re.S)
    v = re.search(r"let v0=(.*?);set\(v0\)\}\);", html[m.end():] if m else '', re.S)
    if not m or not v or not shutil.which('node'):
        log('找不到变体开关初始化代码，跳过 CSS 剪枝')
        return {}
    keys = [k for _, k in re.findall(r"\['(\w+)','(\w+)'\]", m.group(1))]
    js = ("const keys=%s;const o={};for(const k of keys){const ls={get:(a,d)=>d};let v0=%s;o[k]=v0}"
          "console.log(JSON.stringify(o))") % (json.dumps(keys), v.group(1))
    try:
        fixed = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    except Exception as e:  # noqa: BLE001
        log('算变体值失败，跳过 CSS 剪枝：', e)
        return {}
    # 别处也会改、或者模板里有元素带这个属性的，不剪
    scripts = ''.join(re.findall(r'<script>(.*?)</script>', html, re.S)) + other_js
    setline = html[m.start():m.end() + v.end()]
    rest = scripts.replace(setline, '')
    # 开关初始化之前、启动时只跑一次的旧默认值（{let v='3';APP.dataset.bk=v;…}），会被开关那行盖掉，不算「别处会改」
    pos = scripts.find(setline)
    if pos > 0:
        head = re.sub(r"\{let v='[^']*';APP\.dataset\.\w+=v;", '{', scripts[:pos])
        rest = head + scripts[pos + len(setline):]
    for k in list(fixed):
        # dataset.k= 赋值、dataset['k']、HTML 模板里元素带 data-k=（前面是空白；CSS 字符串里的 [data-k= 不算）
        if re.search(r'dataset\.%s\s*=(?!=)|dataset\[.%s|setAttribute\(.data-%s|\sdata-%s=' % (k, k, k, k), rest) or fixed[k] in (None, ''):
            log('不剪', k)
            del fixed[k]
    fixed['s'] = 'pecha'   # build_site 里 S.s 固定 pecha（STYLES 别的三种是旧方案）
    fixed['dev'] = 'full'  # build_site 把 body data-dev 固定成 full
    return {k: str(x) for k, x in fixed.items()}


def make_pred(fixed, dead_ids=()):
    def pred(sel):
        t = strip_not(sel)
        if any(m in dead_ids for m in re.findall(r'#([\w-]+)', t)):
            return True
        for mm in re.finditer(r'\[data-([\w-]+)\s*=\s*["\']?([^"\'\]]*)["\']?\]', t):
            k, val = mm.group(1), mm.group(2)
            if k in fixed and val != fixed[k]:
                return True
        return False
    return pred


# ---------- 2. 压缩 ----------
def esbuild(code, loader):
    r = subprocess.run(['node', '-e', '''
const e=require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{
 const r=e.transformSync(s,{loader:process.argv[2],...(process.argv[2]==='css'?{minify:true}:{minifyWhitespace:true}),legalComments:'none',charset:'utf8',target:process.argv[2]==='css'?['safari15','chrome100']:'es2020'});process.stdout.write(r.code)})''',
                        os.path.join(HERE, 'node_modules', 'esbuild'), loader],
                       input=code, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('esbuild 失败：' + r.stderr[:2000])
    return r.stdout


# ---------- 3. 文楷切片 ----------
def kai_chunks(out, texts):
    try:
        from fontTools.ttLib import TTFont
        from fontTools import subset
    except ImportError:
        log('没有 fontTools（pip install fonttools brotli），文楷不切片')
        return None
    src = os.path.join(out, 'fonts', 'WenKai.woff2')
    freq = collections.Counter()
    for f in glob.glob(os.path.join(out, 'r', '*.json')):
        freq.update(open(f, encoding='utf8').read())
    for t in texts:  # 界面上的字（目录、按钮、扉页、藏历）权重大，尽量落在前几片
        for ch in t:
            freq[ch] += 50
    cmap = sorted(TTFont(src).getBestCmap())
    # 12-20 用户反馈「有的字字体不一」：原型带的 WenKai.woff2 是 12 月初的子集，后来新加篇目里的字（约 180 个）不在里面，落到系统字体。
    # 有原始 TTF 就把缺的字另切一片补上（同名 Kai、unicode-range 分开）。原始 TTF 的 format 4 cmap 坏了 fontTools 读不了，
    # cmapfix.ttf 是只留 format 12 再补一张 format 4 的副本。整个换成原始字体切会大 80%（字形版本不同），所以只补缺的。
    full = os.environ.get('KAI_TTF', '/mnt/project-files/app/fonts/src/LXGWWenKai-Regular.cmapfix.ttf')
    extra = []
    if os.path.exists(full):
        used = set()
        for fp in glob.glob(os.path.join(out, 'r', '*.json')) + [os.path.join(out, 'index.json')]:
            used.update(ord(c) for c in open(fp, encoding='utf8').read())
        extra = sorted((used - set(cmap)) & set(TTFont(full).getBestCmap()))
        log('文楷补字：原型子集缺', len(extra), '个，从原始字体另切一片')
    order = sorted(cmap, key=lambda u: (-freq[chr(u)], u))
    n = (len(order) + KAI_CHUNKS - 1) // KAI_CHUNKS
    faces, files = [], []
    for i in range(KAI_CHUNKS):
        part = sorted(order[i * n:(i + 1) * n])
        if not part:
            continue
        o = subset.Options()
        o.flavor = 'woff2'
        o.layout_features = ['*']
        o.name_IDs = ['*']
        o.notdef_outline = True
        f = TTFont(src)
        s = subset.Subsetter(o)
        s.populate(unicodes=part)
        s.subset(f)
        rel = f'fonts/kai-{i}.woff2'
        f.save(os.path.join(out, rel))
        files.append(rel)
        rng = ','.join('U+%X' % u for u in part)
        faces.append("@font-face{font-family:Kai;src:url(%s) format('woff2');font-display:swap;unicode-range:%s}" % (rel, rng))
    if extra:
        o = subset.Options()
        o.flavor = 'woff2'
        f = TTFont(full)
        s = subset.Subsetter(o)
        s.populate(unicodes=extra)
        s.subset(f)
        rel = 'fonts/kai-x.woff2'
        f.save(os.path.join(out, rel))
        files.append(rel)
        faces.append("@font-face{font-family:Kai;src:url(%s) format('woff2');font-display:swap;unicode-range:%s}" % (rel, ','.join('U+%X' % u for u in extra)))
    os.remove(os.path.join(out, 'fonts', 'WenKai.woff2'))
    return faces, files


def run(out, files):
    """out：输出目录；files：build_site 记下的文件清单（会就地改）。"""
    p = os.path.join(out, 'index.html')
    html = open(p, encoding='utf8').read()
    css_files = [f for f in files if f.endswith('.css')]
    js_files = [f for f in files if f.endswith('.js') and '/' not in f and f != 'sw.js']
    other_js = ''.join(open(os.path.join(out, f), encoding='utf8').read() for f in js_files)
    size0 = sum(os.path.getsize(os.path.join(out, f)) for f in ['index.html'] + css_files + js_files)

    # 1. 剪 CSS
    fixed = fixed_variants(html, other_js)
    if fixed:
        # 剥掉的预览栏/方案页元素：页面和脚本里都不再出现的 id，它们的样式一起删
        live = re.sub(r'<style>.*?</style>', '', html, flags=re.S) + other_js
        dead = {i for i in strip_preview.LAST_IDS if not re.search(r'\b%s\b' % re.escape(i), live)}
        pred = make_pred(fixed, dead)
        tot = collections.Counter()

        def pr(css):
            o, st = prune(css, pred)
            tot.update(st)
            return o
        html = re.sub(r'(<style>)(.*?)(</style>)', lambda m: m.group(1) + pr(m.group(2)) + m.group(3), html, flags=re.S)
        for f in css_files:
            fp = os.path.join(out, f)
            t = pr(open(fp, encoding='utf8').read())
            open(fp, 'w', encoding='utf8').write(t)
        log('CSS 剪掉', dict(tot), '固定值', fixed)

    # 3. 文楷切片（要在压缩前取界面文字）
    ui = [html, other_js, open(os.path.join(out, 'index.json'), encoding='utf8').read()]
    kc = kai_chunks(out, ui)
    if kc:
        faces, kfiles = kc
        old = re.search(r"@font-face\{font-family:Kai;src:url\(fonts/WenKai\.woff2\)[^}]*\}", html)
        if old:
            html = html[:old.start()] + ''.join(faces) + html[old.end():]
            files.remove('fonts/WenKai.woff2')
            files.extend(kfiles)
            log('文楷切成', len(kfiles), '片')
        else:
            log('没找到文楷 @font-face，不切片')
            kc = None

    # 2. 压缩
    if node_ok():
        html = re.sub(r'(<style>)(.*?)(</style>)', lambda m: m.group(1) + esbuild(m.group(2), 'css') + m.group(3), html, flags=re.S)
        for f in css_files:
            fp = os.path.join(out, f)
            t = esbuild(open(fp, encoding='utf8').read(), 'css')
            open(fp, 'w', encoding='utf8').write(t)
    else:
        log('没有 node/esbuild（在 src/reader 下 npm ci），不压缩')

    # （试过 <link rel=preload> 预载 Jomo/文楷第 1 片：慢网下跟 HTML、CSS 抢带宽，首屏反而晚 0.9 秒，不用）

    open(p, 'w', encoding='utf8').write(html)
    size1 = sum(os.path.getsize(os.path.join(out, f)) for f in ['index.html'] + css_files + js_files)
    log(f'程序文件 {size0 // 1024}K → {size1 // 1024}K')
