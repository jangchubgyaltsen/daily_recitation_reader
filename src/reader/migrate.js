/* 老用户数据迁移：旧版阅读器把组合、常用、早晚课都存在 localStorage 'reader' 一个键里，新版分开存在 kt1.*。
   第一次打开新版时转一次；新版已经有组合就不动。 */
(()=>{try{
 const L=localStorage;if(L.getItem('kt1.migrated'))return;
 const raw=L.getItem('reader');L.setItem('kt1.migrated','1');if(!raw)return;
 const o=JSON.parse(raw)||{};const J=(k,v)=>L.setItem('kt1.'+k,JSON.stringify(v));
 if(Array.isArray(o.combos)&&o.combos.length&&!L.getItem('kt1.combos')){
  const out=o.combos.filter(c=>c&&Array.isArray(c.items)).map((c,ci)=>{
   const items=[],rep={},seen={};let k=0;
   c.items.forEach(it=>{if(!it)return;let id,n=null;
    if(it.rest){id='@an~m'+ci+'x'+(k++);n=Math.max(1,Math.round((+it.sec||300)/60))}
    else if(it.rid){id=it.rid;if(it.chant){if(+it.n>0)n=+it.n}else if(+it.n>1)n=+it.n}
    else return;
    items.push(id);seen[id]=(seen[id]||0)+1;const key=seen[id]>1?id+'#'+seen[id]:id;if(n!=null)rep[key]=n});
   const r={key:'u'+String(c.id||ci).replace(/[^\w-]/g,''),name:String(c.name||'组合'),items,when:o.morning===c.id?'am':o.evening===c.id?'pm':''};
   if(Object.keys(rep).length)r.rep=rep;return r}).filter(c=>c.items.length||c.name);
  if(out.length)J('combos',out)}
 if(Array.isArray(o.fav)&&o.fav.length&&!L.getItem('kt1.fav'))J('fav',o.fav.filter(x=>typeof x==='string'));
}catch(e){}})();
