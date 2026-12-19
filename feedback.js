/* 用户反馈（反馈闭环线程负责；表单配置见项目记忆 reader-feedback-loop）
   w 12-12：不做浮动按钮，入口放在设置面板（#pn）最下面一行「意见反馈」，由本文件自己插入，不改 sheet()。点开只有一个输入框。附带信息后台自动带上。
   直接 POST 到 Google 表单；发不出去（没网）就存本地队列，联网/下次打开自动补发。
   在 Artifact 预览里外部请求被拦，就改成打开已填好的 Google 表单让用户点提交。 */
(()=>{
const VER='proto-2026-12-12c';
const FORM='https://docs.google.com/forms/d/e/1FAIpQLScbkr-M57QB3Ay3WUJn5I_l-htKVCmodI1C_Aag7_pu62ryLQ/';
const E_TXT='entry.319823495',E_INFO='entry.1199262923';
const K='kt1.fb.';
const lg=(k,d)=>{try{const v=localStorage.getItem(K+k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const ss=(k,v)=>{try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}};
const app=document.getElementById('app');if(!app)return;
const uid=lg('uid',null)||(()=>{const u='u'+Math.random().toString(36).slice(2,8);ss('uid',u);return u})();

const css=`#fbm{position:absolute;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:rgba(40,25,10,.35)}
#fbm.on{display:flex}#fbm .bx{width:min(92%,420px);background:#fbf6e8;border:1px solid #c9a55a;border-radius:12px;padding:14px;box-shadow:0 12px 36px rgba(60,30,0,.3);display:grid;gap:10px}
#fbm textarea{width:100%;min-height:120px;resize:vertical;border:1px solid #d8c294;border-radius:8px;background:#fffdf6;color:#3a2a14;font:16px/1.5 "Noto Serif SC",serif;padding:10px;box-sizing:border-box}
#fbm textarea:focus{outline:2px solid #c9a55a;outline-offset:1px}
#fbm .rw{display:flex;gap:8px;justify-content:flex-end;align-items:center}#fbm .ms{flex:1;font-size:13px;color:#8a6a3a}
#fbm button,#fbm a.go{min-height:40px;padding:0 16px;border-radius:8px;border:1px solid #c9a55a;background:transparent;color:#6b4a1c;font:15px "Noto Serif SC",serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#fbm .sd,#fbm a.go{background:#8a1c1c;border-color:#8a1c1c;color:#fbf6e8}#fbm .sd:disabled{opacity:.4}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const m=document.createElement('div');m.id='fbm';
m.innerHTML='<div class="bx" role="dialog" aria-label="反馈"><textarea id="fbt" placeholder="哪里不对、哪里不好用，想要什么……"></textarea><div class="rw"><span class="ms" id="fbs"></span><button type="button" data-x="c">取消</button><button type="button" class="sd" data-x="s">发送</button></div></div>';
app.appendChild(m);
const ta=m.querySelector('#fbt'),ms=m.querySelector('#fbs'),sd=m.querySelector('.sd');

/* 设置面板里插一行「意见反馈」：面板每次重画都补上 */
const pn=document.getElementById('pn');
function addRow(){if(!pn||pn.querySelector('.fbrw'))return;const hd=pn.querySelector('.hd b');if(!hd||hd.textContent.trim()!=='设置')return;
 const r=document.createElement('div');r.className='rw fbrw';r.innerHTML='<span>意见反馈</span><div class="sg"><button type="button" data-fb="1">写反馈</button></div>';pn.appendChild(r)}
if(pn){new MutationObserver(addRow).observe(pn,{childList:true});addRow();
 pn.addEventListener('click',e=>{const b=e.target.closest('button[data-fb]');if(b&&pn.contains(b)&&b.closest('.fbrw')){e.stopPropagation();openM()}},true)}/* 只认设置面板「意见反馈」那行的按钮，别的面板（编辑页等）点什么都不管 */
/* 附带信息 */
function info(){const o={ver:VER,uid,time:new Date().toLocaleString('zh-CN',{hour12:false})};
 try{const rd=document.getElementById('read');
  if(rd&&!rd.classList.contains('off')){o.page='阅读页';o.text=(document.getElementById('ti')||{}).textContent||'';
   const P=document.getElementById('page');if(P&&P.scrollWidth>P.clientWidth+4&&P.clientWidth){o.at='第'+(Math.round(P.scrollLeft/P.clientWidth)+1)+'/'+Math.round(P.scrollWidth/P.clientWidth)+'页'}
   else if(P&&P.scrollHeight>P.clientHeight){o.at='滚动'+Math.round(P.scrollTop/Math.max(1,P.scrollHeight-P.clientHeight)*100)+'%'}}
  else{const ed=app.querySelector('.ced');o.page=ed&&ed.offsetParent?'编辑组合':'首页'}
  o.style=app.dataset.s||'';}catch(e){}
 o.dev=(navigator.userAgent.match(/iPhone|iPad|Android|Macintosh|Windows|Linux/)||['?'])[0]+' '+screen.width+'x'+screen.height+' app'+app.clientWidth+'x'+app.clientHeight;
 return JSON.stringify(o)}

/* 发送与离线队列 */
const q=()=>lg('q',[]);
async function post(it){const f=new URLSearchParams();f.set(E_TXT,it.t);f.set(E_INFO,it.i);
 await fetch(FORM+'formResponse',{method:'POST',mode:'no-cors',body:f})}
let flushing=false;
async function flush(){if(flushing||!navigator.onLine)return;flushing=true;try{let a=q();while(a.length){try{await post(a[0])}catch(e){break}a=q().slice(1);ss('q',a)}}finally{flushing=false}}
const prefill=it=>FORM+'viewform?usp=pp_url&'+E_TXT+'='+encodeURIComponent(it.t)+'&'+E_INFO+'='+encodeURIComponent(it.i);

function openM(){m.classList.add('on');ms.textContent='';sd.disabled=false;sd.style.display='';const g=m.querySelector('a.go');g&&g.remove();ta.value=lg('draft','');setTimeout(()=>ta.focus(),50)}
function closeM(){m.classList.remove('on')}
ta.addEventListener('input',()=>ss('draft',ta.value));
m.addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(e.target===m)return closeM();if(!x)return;
 if(x.dataset.x==='c')return closeM();
 const t=ta.value.trim();if(!t){ta.focus();return}
 const it={t,i:info()};sd.disabled=true;
 if(!navigator.onLine){ss('q',[...q(),it]);ss('draft','');ta.value='';ms.textContent='没网，已存下，联网后自动发';setTimeout(closeM,1400);return}
 try{await post(it);ss('draft','');ta.value='';ms.textContent='已收到，谢谢';setTimeout(closeM,1100)}
 catch(err){/* 预览环境拦了外部请求：改成打开已填好的表单 */
  ms.textContent='点右边按钮，在表单里提交';sd.style.display='none';
  const g=document.createElement('a');g.className='go';g.href=prefill(it);g.target='_blank';g.rel='noopener';g.textContent='去提交';
  g.addEventListener('click',()=>{ss('draft','');setTimeout(closeM,300)});x.parentNode.appendChild(g)}});
window.addEventListener('online',flush);flush();
})();
