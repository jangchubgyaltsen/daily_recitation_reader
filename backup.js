/* 备份导出导入（上线线程 12-15；w 12-14 定要做）
   设置面板（#pn，标题「设置」）里「意见反馈」上面自动插一行「备份」：导出 / 导入。不改 sheet()。
   导出：localStorage 里 kt1.* 全部（反馈队列 kt1.fb.* 除外）存成一个 json 文件；手机能分享文件就弹分享（可存到「文件」、微信等），否则直接下载。
   注意：#app 本身带 data-bk（经函样式），所以按钮用 data-bkx，否则设置面板里点什么都会弹出选文件（12-16 用户反馈）。
   导入：选 json 文件 → 确认框 → 用备份替换现在的 kt1.*（反馈的除外）→ 重新载入。 */
(()=>{
const P='kt1.',SKIP='kt1.fb.';
const app=document.getElementById('app'),pn=document.getElementById('pn');if(!app||!pn)return;

const css=`#bkm{position:absolute;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:rgba(40,25,10,.35)}
#bkm.on{display:flex}#bkm .bx{width:min(88%,380px);background:#fbf6e8;border:1px solid #c9a55a;border-radius:12px;padding:16px;box-shadow:0 12px 36px rgba(60,30,0,.3);display:grid;gap:12px;color:#3a2a14;font:15px/1.6 "Noto Serif SC",Kai,serif}
#bkm .rw{display:flex;gap:8px;justify-content:flex-end}
#bkm button{min-height:40px;padding:0 16px;border-radius:8px;border:1px solid #c9a55a;background:transparent;color:#6b4a1c;font:15px "Noto Serif SC",Kai,serif;cursor:pointer}
#bkm .ok{background:#8a1c1c;border-color:#8a1c1c;color:#fbf6e8}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const m=document.createElement('div');m.id='bkm';
m.innerHTML='<div class="bx" role="dialog" aria-label="备份"><div class="tx"></div><div class="rw"></div></div>';
app.appendChild(m);
const tx=m.querySelector('.tx'),bt=m.querySelector('.rw');
let onOk=null;
function dlg(text,btns){tx.textContent=text;bt.innerHTML='';btns.forEach(([t,f,ok])=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(ok)b.className='ok';b.onclick=()=>{m.classList.remove('on');f&&f()};bt.appendChild(b)});m.classList.add('on')}
m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on')});

const fi=document.createElement('input');fi.type='file';fi.accept='.json,application/json,text/plain';fi.style.display='none';app.appendChild(fi);

function addRow(){if(pn.querySelector('.bkrw'))return;const hd=pn.querySelector('.hd b');if(!hd||hd.textContent.trim()!=='设置')return;
 const r=document.createElement('div');r.className='rw bkrw';r.innerHTML='<span>备份</span><div class="sg"><button type="button" data-bkx="x">导出</button><button type="button" data-bkx="i">导入</button></div>';
 const fb=pn.querySelector('.fbrw');fb?pn.insertBefore(r,fb):pn.appendChild(r)}
new MutationObserver(addRow).observe(pn,{childList:true});addRow();
pn.addEventListener('click',e=>{const b=e.target.closest('button[data-bkx]');if(!b||!pn.contains(b)||!b.closest('.bkrw'))return;/* 只认设置面板「备份」那行（12-19：原型里旧版按 [data-bk] 找，#app 自带 data-bk，编辑页点完成等都弹选文件） */e.stopPropagation();b.dataset.bkx==='x'?exp():fi.click()},true);

const mine=k=>k&&k.startsWith(P)&&!k.startsWith(SKIP);
function dump(){const d={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(mine(k))d[k]=localStorage.getItem(k)}return d}
const pad=n=>String(n).padStart(2,'0');

async function exp(){
 const now=new Date(),day=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
 const data={app:'藏汉课诵',kind:'backup',v:1,time:now.toISOString(),data:dump()};
 const name='kesong-backup-'+day+'.json',txt=JSON.stringify(data);
 const n=(()=>{try{return(JSON.parse(data.data['kt1.combos']||'[]')||[]).length}catch(e){return 0}})();
 try{const f=new File([txt],name,{type:'application/json'});
  if(/iPhone|iPad|Android/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
 dlg('已导出「'+name+'」'+(n?'，含 '+n+' 个组合':'')+'。换手机或清了浏览器数据后，在这里点「导入」选这个文件就能恢复。',[['好',null,1]]);
}

fi.addEventListener('change',()=>{const f=fi.files&&fi.files[0];fi.value='';if(!f)return;
 const rd=new FileReader();rd.onload=()=>{let o;try{o=JSON.parse(rd.result)}catch(e){o=null}
  const d=o&&o.kind==='backup'&&o.data&&typeof o.data==='object'?o.data:null;
  if(!d||!Object.keys(d).some(mine)){dlg('这个文件不是本课诵的备份，没有导入。',[['好',null,1]]);return}
  let n=0;try{n=(JSON.parse(d['kt1.combos']||'[]')||[]).length}catch(e){}
  const t=o.time?new Date(o.time):null,ts=t&&!isNaN(t)?t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())+' ':'';
  dlg('用 '+ts+'的备份'+(n?'（'+n+' 个组合）':'')+'替换现在的组合、常用和设置？现在的会被覆盖。',[['取消'],['替换',()=>{
   const old=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(mine(k))old.push(k)}
   old.forEach(k=>localStorage.removeItem(k));
   Object.keys(d).forEach(k=>{if(mine(k)&&typeof d[k]==='string')try{localStorage.setItem(k,d[k])}catch(e){}});
   localStorage.setItem('kt1.migrated','1');location.reload()},1]])};
 rd.readAsText(f)});
})();
