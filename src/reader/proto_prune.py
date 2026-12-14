"""原型 index.html 里删确定没用的样式和代码（原型照样能用，预览栏/看得见的开关都保留）：
- [data-s=night|daily|large]：旧三种风格，S.s 固定 pecha
- 藏起来（hidden）且初始值写死（不读 localStorage）的变体开关：别的取值的样式永远用不到
- homeNight/homeDaily/homeLarge 三个函数及引用
用法：python3 proto_prune.py <index.html>（就地改）"""
import re,sys,json,subprocess
import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cssprune import prune
from optimize import make_pred
p=sys.argv[1];s=open(p,encoding='utf8').read();n0=len(s.encode())
m=re.search(r"\[(\['qesw','qe'\].*?)\]\.forEach\(\(\[id,k\]\)=>\{",s,re.S)
v=re.search(r"let v0=(.*?);set\(v0\)\}\);",s[m.end():],re.S)
pairs=re.findall(r"\['(\w+)','(\w+)'\]",m.group(1))
js=("const keys=%s;const o={};for(const k of keys){const ls={get:(a,d)=>'__LS__'};let v0=%s;o[k]=v0}console.log(JSON.stringify(o))")%(json.dumps([k for _,k in pairs]),v.group(1))
val=json.loads(subprocess.run(['node','-e',js],capture_output=True,text=True,check=True).stdout)
nav=re.search(r'<nav id="sw".*?</nav>',s,re.S).group(0)
fixed={}
for sid,k in pairs:
    hid=re.search(r'<span id="%s" class="sw3" hidden>'%sid,nav)
    if hid and val[k] not in (None,'__LS__',''):fixed[k]=str(val[k])
# 跟 optimize 一样：别处会改的不剪
scripts=''.join(re.findall(r'<script>(.*?)</script>',s,re.S))
setline=s[m.start():m.end()+v.end()];pos=scripts.find(setline)
rest=re.sub(r"\{let v='[^']*';APP\.dataset\.\w+=v;",'{',scripts[:pos])+scripts[pos+len(setline):]
for k in list(fixed):
    if re.search(r'dataset\.%s\s*=(?!=)|dataset\[.%s|setAttribute\(.data-%s|\sdata-%s='%(k,k,k,k),rest):del fixed[k]
fixed['s']='pecha'
print('剪',fixed)
pred=make_pred(fixed)
# 只剪主样式表那一块（最大的 <style>）
blocks=list(re.finditer(r'(<style>)(.*?)(</style>)',s,re.S));big=max(blocks,key=lambda b:len(b.group(2)))
o,st=prune(big.group(2),pred);s=s[:big.start(2)]+o+s[big.end(2):];print(st)
# 三个旧风格首页函数
for fn in ['homeNight','homeDaily','homeLarge']:
    i=s.find('function %s('%fn);j=s.find('\nfunction ',i+10)
    assert i>0 and j>i;s=s[:i]+s[j+1:]
a="const f={pecha:homePecha,night:homeNight,daily:homeDaily,large:homeLarge}[S.s];"
assert s.count(a)==1;s=s.replace(a,"const f=homePecha;/* 12-14 精简：旧三种风格（夜灯/日课/大字）的首页已删，S.s 固定 pecha */")
assert 'homeNight' not in s and 'homeDaily' not in s and 'homeLarge' not in s
open(p,'w',encoding='utf8').write(s);print('bytes',n0,'->',len(s.encode()))
