#!/usr/bin/env python3
"""把经函原型（redesign/styles）打包成线上 PWA 版。

用法：python3 build_site.py <输出目录（仓库根）>

原型本身不改：预览栏、演示开关等只在这里剥掉。
来源：
  redesign/styles/   index.html + reader/home/editor/gate/feel.css + feedback/feel/morning.js/css + zl.js + r/（有录音的 8 部覆盖）
  redesign/proto/    index.json、r/、assets/*.mp3、assets/*.woff2
  app/fonts/NotoSerifTibetan.woff2、redesign/build/MaShanZodiac.woff2（生肖字，Ma Shan Zheng 子集，OFL）
  audio/sfx/bowl.mp3（安住结束钵声）
"""
import hashlib, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

P = '/mnt/project-files'
ST = os.environ.get('ST', P + '/redesign/styles')  # 可指向别的原型副本（测试用）
PR = P + '/redesign/proto'
OUT = sys.argv[1]

# w 12-14 口述的首次打开默认字云名单（排前的大）
DEFAULT_CLOUD = ['meal-offering', 'longevity-dharani', 'flower-offering-mantra', 'speech-blessing',
                 'leftover-food-mantra', 'samantabhadra-dedication', 'epidemic-mantra', 'spitting-mantra',
                 'circumambulation-mantra', 'prostration-multiplying-mantra', 'bodily-waste-mantra',
                 'toilet-mantra', 'nose-blowing-mantra', 'samantabhadra-aspiration', 'sukhavati-aspiration',
                 'guru-yoga', 'dedication-verse']


def rd(p):
    return open(p, encoding='utf8').read()


def sub1(s, a, b, label):
    n = s.count(a)
    if n != 1:
        raise SystemExit(f'[{label}] 期望出现 1 次，实际 {n} 次：{a[:80]}')
    return s.replace(a, b)


def subre(s, pat, b, label, flags=re.S):
    s2, n = re.subn(pat, b, s, count=1, flags=flags)
    if n != 1:
        raise SystemExit(f'[{label}] 没找到：{pat[:80]}')
    return s2


def build_html():
    s = rd(ST + '/index.html')
    # 预览外框：顶栏、「今天」假日期、谷歌字体
    s = sub1(s, '<nav id="sw"', '<nav id="sw" hidden', 'sw')  # 预览顶栏：留着元素（脚本会绑事件），藏起来
    s = subre(s, r'<script>/\* 预览用：把"今天"假定为这一天.*?</script>', '', 'preview')
    s = subre(s, r'<link rel="preconnect" href="https://fonts.googleapis.com">\s*', '', 'gf0')
    s = subre(s, r'<link rel="stylesheet" href="https://fonts.googleapis.com/css2\?family=Ma\+Shan\+Zheng[^>]*>\s*', '', 'gf1')
    s = subre(s, r'<link rel="stylesheet" href="https://fonts.googleapis.com/css2\?family=Noto\+Sans\+SC[^>]*>', '''<style>
@font-face{font-family:"Noto Serif Tibetan";src:url(fonts/NotoSerifTibetan.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Ma Shan Zheng";src:url(fonts/MaShanZodiac.woff2) format("woff2");font-display:swap;unicode-range:U+30-39,U+5154,U+571f,U+5e74,U+6728,U+6c34,U+706b,U+725b,U+72d7,U+732a,U+7334,U+7f8a,U+864e,U+86c7,U+94c1,U+9a6c,U+9e21,U+9f20,U+9f99}
/* 正式版：铺满整个屏幕，没有预览机框 */
#stage{height:100%!important;padding:0!important}
#app{width:100%!important;height:100%!important;border-radius:0!important;box-shadow:none!important}
#app::before,#app::after{content:none!important}
#sw,#plan,#rot{display:none!important}
/* w 12-14：iOS 26 Safari 灵动岛那一条按 body 底色上色——跟 #app 底色同步 */
html,body{background:#efe3c9}
</style>''', 'gf2')
    s = subre(s, r'<title>[^<]*</title>', '''<title>藏汉课诵</title>
<meta name="description" content="喇荣课诵藏汉对照阅读器：藏文、意义、音译、汉文逐词对齐，可听念诵录音。">
<meta name="theme-color" content="#7a2318">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="藏汉课诵">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">''', 'title')

    # 路由：不再按 #phone/#desk 切机框，一律铺满
    s = sub1(s, 'function route(){let h=location.hash.slice(1);', "function route(){let h='phone';", 'route')
    s = sub1(s, 'document.body.dataset.dev=r;', "document.body.dataset.dev='full';", 'dev')
    # 挡页演示开关
    s = sub1(s, "if(h==='#mi-demo')ls.set('midemo',1);", '', 'midemo')

    # 安住结束：真钵声（audio/sfx/bowl.mp3，CC0）
    s = subre(s, r'function bell\(\)\{try\{const C=window\.__ac.*?\}catch\(e\)\{\}\}',
              "function bell(){try{const a=window.__bowl||(window.__bowl=new Audio('sfx/bowl.mp3'));a.currentTime=0;const p=a.play();if(p)p.catch(()=>{})}catch(e){}}", 'bell')

    # 假的使用次数换成：默认名单打底 + 近 30 天真实打开次数
    dc = json.dumps(DEFAULT_CLOUD)
    s = subre(s, r"const USE_S=\{[^}]*\};",
              "const USE_S=(()=>{const o={};" + dc + ".forEach((id,i,a)=>o[id]=(a.length-i)/a.length);"
              "const c=ls.get('cnt',{}),t0=Date.now()-30*864e5;Object.keys(c).forEach(id=>{const n=(c[id]||[]).filter(t=>t>t0).length;if(n)o[id]=(o[id]||0)+n});return o})();",
              'USE_S')
    s = subre(s, r"const USE_C=\{[^}]*\};",
              "const USE_C=(()=>{const o={morning:.2,evening:.1};const c=ls.get('cnt',{}),t0=Date.now()-30*864e5;Object.keys(c).forEach(id=>{const n=(c[id]||[]).filter(t=>t>t0).length;if(n)o[id]=(o[id]||0)+n});return o})();",
              'USE_C')
    s = subre(s, r"const seed=\{morning:n-1\*H[^}]*\};", "const seed={};", 'seed')
    # 每次打开记一笔（只留近 30 天）
    s = sub1(s, "{const u=ls.get('used',{});u[key]=Date.now();ls.set('used',u)}",
             "{const u=ls.get('used',{});u[key]=Date.now();ls.set('used',u);const c=ls.get('cnt',{}),t0=Date.now()-30*864e5;c[key]=[...(c[key]||[]).filter(t=>t>t0),Date.now()].slice(-200);ls.set('cnt',c)}",
             'cnt')

    # 老用户数据迁移（旧版全存在 localStorage 'reader'），放在主程序之前
    mig = rd(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'migrate.js'))
    s = sub1(s, '<script src="zl.js"></script>', '<script>' + mig + '</script>\n<script src="zl.js"></script>', 'mig')

    # 离线：注册 service worker
    s = s.replace('</body>', '''<script>/* body 底色跟 #app 同步（灵动岛那条）。12-14 提速：#app 属性一变就 getComputedStyle 会逼浏览器当场重算整页样式，改成攒到下一帧只读一次 */(()=>{const A=document.getElementById('app');if(!A)return;let q=0;const sync=()=>{q=0;const c=getComputedStyle(A).backgroundColor;if(c&&c!=='rgba(0, 0, 0, 0)'&&c!==sync.c){sync.c=c;document.documentElement.style.background=document.body.style.background=c}};const later=()=>{if(!q){q=1;requestAnimationFrame(sync)}};sync();addEventListener('click',()=>setTimeout(later,80),true);new MutationObserver(later).observe(A,{attributes:true})})()</script>
<script>if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))</script>
</body>''', 1)
    # 预览栏、方案页、变体开关代码、走不到的分支、没人调用的函数（strip_preview.py / strip.js）
    import strip_preview
    s = strip_preview.strip(s, ''.join(rd(f'{ST}/{f}') for f in ['morning.js', 'feedback.js', 'feel.js', 'backup.js', 'search.js']) + rd(f'{PR}/zl.js'))
    assert 'fonts.googleapis' not in s and 'PREVIEW_DATE' not in s 
    return s


def main():
    os.makedirs(OUT, exist_ok=True)
    files = []

    def put(src, rel):
        dst = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(src, dst)
        files.append(rel)

    def write(rel, text):
        dst = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, 'w', encoding='utf8').write(text)
        files.append(rel)

    write('index.html', build_html())
    for f in ['reader.css', 'home.css', 'editor.css', 'gate.css', 'feel.css', 'morning.css',
              'feedback.js', 'feel.js', 'morning.js', 'backup.js', 'search.js']:
        put(f'{ST}/{f}', f)
    put(f'{PR}/zl.js', 'zl.js')
    put(f'{PR}/index.json', 'index.json')
    for f in sorted(os.listdir(PR + '/r')):
        src = f'{ST}/r/{f}' if os.path.exists(f'{ST}/r/{f}') else f'{PR}/r/{f}'
        put(src, 'r/' + f)
    audio = []
    for f in sorted(os.listdir(PR + '/assets')):
        if f.endswith('.mp3'):
            put(f'{PR}/assets/{f}', 'assets/' + f)
            audio.append('assets/' + f)
    put(f'{PR}/assets/Jomolhari.woff2', 'fonts/Jomolhari.woff2')
    put(f'{PR}/assets/WenKai.woff2', 'fonts/WenKai.woff2')
    put(f'{P}/app/fonts/NotoSerifTibetan.woff2', 'fonts/NotoSerifTibetan.woff2')
    put(os.path.dirname(os.path.abspath(__file__)) + '/MaShanZodiac.woff2', 'fonts/MaShanZodiac.woff2')
    put(f'{P}/audio/sfx/bowl.mp3', 'sfx/bowl.mp3')
    put(f'{P}/pages/icon-180.png', 'icon-180.png')
    put(f'{P}/pages/icon-512.png', 'icon-512.png')
    write('manifest.webmanifest', json.dumps({
        'name': '藏汉课诵', 'short_name': '藏汉课诵', 'start_url': './', 'scope': './',
        'display': 'standalone', 'background_color': '#efe3c9', 'theme_color': '#7a2318',
        'icons': [{'src': 'icon-180.png', 'sizes': '180x180', 'type': 'image/png'},
                  {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'}]},
        ensure_ascii=False, indent=1))

    import optimize
    optimize.run(OUT, files)

    shell = [f for f in files if not f.startswith('assets/')]
    h = hashlib.sha1()
    for f in sorted(files):
        h.update(f.encode())
        h.update(open(os.path.join(OUT, f), 'rb').read())
    ver = h.hexdigest()[:10]
    sw = rd(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sw.tmpl.js'))
    sw = sw.replace('__VER__', ver).replace('__SHELL__', json.dumps(['./'] + shell, ensure_ascii=False)) \
           .replace('__AUDIO__', json.dumps(audio, ensure_ascii=False))
    write('sw.js', sw)
    print('ok', ver, len(files), 'files')


main()
