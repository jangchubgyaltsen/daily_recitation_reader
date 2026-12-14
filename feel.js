/* ===== 手感（PWA「像 App」修补，线程「排查 PWA 常见手感 bug」12-13）=====
   4 安卓返回键/返回手势：一层一层关，回到首页后「再按一次退出」
   8 iOS 上 :active 按下效果要有 touchstart 监听才会出现
   10 iOS 键盘收起后视口不复原：收起时让页面重新量一次 */
(()=>{
const $=s=>document.querySelector(s);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- 8 ---------- */
document.addEventListener('touchstart',()=>{},{passive:true});

/* ---------- 4 返回键 ---------- */
const vis=el=>!!(el&&el.getClientRects().length);
/* 从最上层往下：能关就关一层，返回 true；什么都没关返回 false */
const closers=[
  ()=>{const b=$('#app .crn .crnb');if(!b)return false;b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return true},        // 改名小框
  ()=>{const m=$('#fbm.on');if(!m)return false;const x=[...m.querySelectorAll('button')].find(b=>/取消|关闭|算了/.test(b.textContent));if(x)x.click();else m.classList.remove('on');return true}, // 意见反馈
  ()=>{if(!$('#mkhost')||!self.mkMorning)return false;mkMorning.close();return true},                                              // 早课小卡
  ()=>{const s=$('#sheet.show');if(!s)return false;const b=s.querySelector('[data-a=cbx]')||s.querySelector('[data-a=close]');if(b&&vis(b))b.click();else s.classList.remove('show');return true}, // 设置、目录、编辑组合（有改动时第一次只问「放弃改动？」）
  ()=>{const b=$('#kx [data-a=cbclose]');if(!$('#kx'))return false;if(b)b.click();else $('#kx').remove();return true},          // 打开的组合
  ()=>{const r=$('#read');if(!r||r.classList.contains('off'))return false;const b=r.querySelector('[data-a=back]')||r.querySelector('[data-a=shut]');if(!b)return false;b.click();return true}, // 书页 → 首页
  ()=>{const e=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});document.dispatchEvent(e);return e.defaultPrevented}, // 首页：菜单、搜索、展开的卡、月历……（首页线程的 Esc 逐步退）
];
const layerOpen=()=>!!($('.cbm')||$('#app .crn')||$('#fbm.on')||$('#mkhost')||$('#sheet.show')||$('#kx')||($('#read')&&!$('#read').classList.contains('off')));

let guard=false,lastExitTip=0;
/* w 12-14：iPhone/iPad 没有返回键，不垫历史——这样从屏幕左边往右划不会退回上一层（iOS 的边缘返回手势只在有历史时生效） */
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const arm=()=>{if(guard||iOS)return;history.pushState({feel:1},'');guard=true};
addEventListener('popstate',()=>{
  guard=false;
  let did=false;for(const c of closers){try{if(c()){did=true;break}}catch(e){}}
  if(did){setTimeout(()=>{if(layerOpen()||standalone)arm()},0);return}
  /* 已在首页最外层 */
  if(standalone){const t=$('#toast');if(t){t.textContent='再按一次退出';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}
    lastExitTip=Date.now();setTimeout(()=>{if(!guard)arm()},2000)}
});
/* 有一层打开了就垫一笔历史，返回键先关它 */
let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;if(!guard&&layerOpen())arm()})})
  .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
/* 装到桌面后：首页也先垫一笔，按返回先提示「再按一次退出」 */
if(standalone)arm();

/* ---------- 10 键盘收起后重新量高度 ---------- */
document.addEventListener('focusout',e=>{
  if(!e.target.matches||!e.target.matches('input,textarea'))return;
  setTimeout(()=>{
    const a=document.activeElement;if(a&&a.matches&&a.matches('input,textarea'))return; // 只是换到另一个输入框，键盘没收
    if(document.scrollingElement&&document.scrollingElement.scrollTop)scrollTo(0,0);   // iOS 把整页顶上去后没放回来
    if(standalone){const st=$('#stage');if(st){const d=st.style.display;st.style.display='none';void st.offsetHeight;st.style.display=d}} // iOS 桌面版：逼它重新量视口
  },150);
});
})();
