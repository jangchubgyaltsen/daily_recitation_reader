/* 同音字和别名搜索（上线线程 12-15；由 redesign/build/gen_search.py 生成，别直接改）
   同音字算一样（按拼音分组，不分声调，zh/z、ch/c、sh/s、in/ing、en/eng 不分，另加 尼呢、咪美、舍啥、嗡唵、巴贝呗、萨娑）；
   rituals/search-aliases.list 里同一行的词算一样；咒语的汉字音译也能搜（「嗡嘛呢」→ 观音心咒）。
   首页寻经 searchRes() 和编辑页 ritHits() 原来的匹配没命中时调 kHit()，命中算第 3 档。 */
(()=>{
const PY=__PY__;
const AL=__AL__;
const MT=__MT__;
const PYM={};PY.split('|').forEach(g=>{for(const c of g)PYM[c]=g[0]});
const norm=t=>[...String(t||'').toLowerCase().replace(/[་།༔\s·・（）()，,、。．.「」《》\-—]/g,'')].map(c=>PYM[c]||c).join('');
const ALK={};AL.forEach((g,i)=>g.forEach(w=>{const k=norm(w);if(k)ALK[k]='\u0001'+i+'\u0002'}));
const ks=Object.keys(ALK).sort((a,b)=>b.length-a.length);
const ALRE=ks.length?new RegExp(ks.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g'):null;
const alias=s=>ALRE?s.replace(ALRE,m=>ALK[m]):s;
const H={};
function hay(k,zh,al,cat){const key=k+'\u0003'+zh;let h=H[key];if(!h){const n=[zh,...(al||[]),cat||'',MT[k]||''].map(norm).join('|');h=H[key]=[n,alias(n)]}return h}
window.kHit=(k,zh,al,cat,q)=>{const n=norm(q);if(!n)return false;const h=hay(k,zh,al,cat);return h[0].includes(n)||(!!ALRE&&h[1].includes(alias(n)))};
})();
