"""CSS 剪枝：删掉选择器里要求某属性取某些值（不在 :not() 里）的选择器项；整条规则都删光就删规则，空 @media 也删。
prune(css, pred) ：pred(selector_item)->True 表示这一项永远匹配不到。"""
import re
def split_top(s, ch=','):
    out=[];d=0;cur='';q=None
    for c in s:
        if q:
            cur+=c
            if c==q:q=None
            continue
        if c in '"\'':q=c;cur+=c;continue
        if c in '([':d+=1
        elif c in ')]':d-=1
        if c==ch and d==0:out.append(cur);cur=''
        else:cur+=c
    out.append(cur);return out
def parse(css,i=0):
    """返回 [(kind, prelude, body)]，kind: 'rule' | 'at'(块) | 'raw'(注释/分号语句)"""
    items=[];n=len(css)
    while i<n:
        if css.startswith('/*',i):
            j=css.find('*/',i)+2;items.append(('raw',css[i:j],None));i=j;continue
        if css[i]=='}':return items,i+1
        if css[i].isspace():
            j=i
            while j<n and css[j].isspace():j+=1
            items.append(('raw',css[i:j],None));i=j;continue
        # 读到 { 或 ;
        j=i;q=None;d=0
        while j<n:
            c=css[j]
            if q:
                if c==q:q=None
            elif c in '"\'':q=c
            elif css.startswith('/*',j):j=css.find('*/',j)+1
            elif c=='(':d+=1
            elif c==')':d-=1
            elif d==0 and c in '{;}':break
            j+=1
        pre=css[i:j]
        if j>=n or css[j]=='}':items.append(('raw',pre,None));i=j;continue
        if css[j]==';':items.append(('raw',pre+';',None));i=j+1;continue
        if pre.lstrip().startswith('@') and re.match(r'\s*@(media|supports|container|layer|document)',pre):
            sub,k=parse(css,j+1);items.append(('at',pre,sub));i=k;continue
        # 普通规则（含 @font-face/@keyframes 等）：找配对的 }
        k=j+1;d=1;q=None
        while k<n and d:
            c=css[k]
            if q:
                if c==q:q=None
            elif c in '"\'':q=c
            elif css.startswith('/*',k):k=css.find('*/',k)+1
            elif c=='{':d+=1
            elif c=='}':d-=1
            k+=1
        items.append(('rule',pre,css[j+1:k-1]));i=k
    return items,i
def emit(items,pred,stats):
    out=''
    for kind,pre,body in items:
        if kind=='raw':out+=pre;continue
        if kind=='at':
            inner=emit(body,pred,stats)
            if inner.strip()=='' or re.fullmatch(r'(\s|/\*.*?\*/)*',inner,re.S):stats['at']+=1;continue
            out+=pre+'{'+inner+'}';continue
        if pre.lstrip().startswith('@'):out+=pre+'{'+body+'}';continue
        sels=split_top(pre)
        keep=[s for s in sels if not pred(s)]
        stats['sel']+=len(sels)-len(keep)
        if not keep:stats['rule']+=1;continue
        out+=','.join(keep)+'{'+body+'}'
    return out
def strip_not(sel):
    # 去掉 :not(...) 里的内容，只看正向条件
    out='';i=0
    while i<len(sel):
        if sel.startswith(':not(',i):
            d=0;j=i+4
            while j<len(sel):
                if sel[j]=='(':d+=1
                elif sel[j]==')':
                    d-=1
                    if d==0:break
                j+=1
            i=j+1;continue
        out+=sel[i];i+=1
    return out
def attr_pred(dead):
    """dead: {attr: set(值)} —— 正向要求 [data-attr=值] 的选择器项永远匹配不到"""
    def p(sel):
        s=strip_not(sel)
        for m in re.finditer(r'\[data-([\w-]+)\s*=\s*["\']?([^"\'\]]+)["\']?\]',s):
            if m.group(1) in dead and m.group(2) in dead[m.group(1)]:return True
        return False
    return p
def prune(css,pred):
    items,_=parse(css);stats={'sel':0,'rule':0,'at':0}
    return emit(items,pred,stats),stats
if __name__=='__main__':
    import sys
    css=open(sys.argv[1]).read();o,st=prune(css,attr_pred({'s':{'night','daily','large'}}));print(st,len(css),len(o))
