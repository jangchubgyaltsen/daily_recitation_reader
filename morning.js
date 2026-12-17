/* 早课扉页（线程「设计每天开启时的早课小卡」12-13 定稿；源 redesign/morning/，由 build_shared.py 生成，别直接改这里）
   每天第一次打开（凌晨 3 点算新一天）在 #app 上盖一层扉页：发心 → 观想 → 偈颂 → 元音/辅音/缘起咒轮（宽屏三咒并排一页）→ 百字明 ×21，上下滑；
   ▶ 按遍数自动往下翻；「我已读过」记 localStorage mk.read，当天不再出现。
   用 Shadow DOM 跟经函原型的样式完全隔开；样式在 morning.css。设置面板最下面加一行「语加持 · 再看一次」（w 12-17：不叫扉页）。组合里的「语加持」(speech-blessing) 也用 open({onDone}) 打开这套咒轮页。 */
(function(){
const SL1=[['spd','转一圈',6,60,1,36,'秒'],['tilt','倾斜',.18,.7,.01,.34,''],['sh','咒轮区高',200,460,10,250,'px'],['sh3','百字明咒轮区高',240,460,10,340,'px'],['lfs','咒轮字号',70,200,5,180,'%']];
const SL2=[['bos','藏文字号',14,28,.5,19,'px'],['phs','音译字号',11,18,.5,13,'px'],['ut','翻走动画',.2,1.2,.05,.6,'秒'],['acl','播放演示加速',1,30,1,10,'×']];
const SL3=[['bzT','圈数',1.5,4,.1,3,'圈'],['bzR0','内圈大小',.1,.6,.02,.32,''],['bzR1','外圈大小',.7,1.2,.02,1.16,''],['bzF','字号',8,28,.5,24,'px'],['bzTy','倾斜',.3,.85,.01,.71,'']];
const SL=SL1.concat(SL2,SL3);
const S={dev:'ph',mode:'3d',acc:'0',seed:'a',c3:'gold',lk:'color',lot:'none',sky:'0',yq:'1',glow:'1',vz:'1',rep:'7',show:'both',cnt:'0',dayh:3,vsw:'B'};SL.forEach(x=>S[x[0]]=x[5]);
let host=null,root=null,scr=null;
// 咒轮上的字：按 w 12-13 发来的观想说明（元音 16、辅音 34、缘起咒）
const RING=[
 {c:'#ff5a45',g:'rgba(255,80,60,.8)',r:.34,fs:17,t:'ཨ ཨཱ ཨི ཨཱི ཨུ ཨཱུ རྀ རཱྀ ལྀ ལཱྀ ཨེ ཨཻ ཨོ ཨཽ ཨཾ ཨཿ'.split(' ')},
 {c:'#fbf6ea',g:'rgba(255,255,255,.75)',r:.62,fs:15.5,t:'ཀ ཁ ག གྷ ང ཙ ཚ ཛ ཛྷ ཉ ཊ ཋ ཌ ཌྷ ཎ ཏ ཐ ད དྷ ན པ ཕ བ བྷ མ ཡ ར ལ ཝ ཤ ཥ ས ཧ ཀྵ'.split(' ')},
 {c:'#5d9bff',g:'rgba(80,140,255,.85)',r:.9,fs:14.5,t:'ཨོྃ ཡེ དྷརྨཱ ཧེ ཏུ པྲ བྷ ཝཱ ཧེ ཏུནྟེ ཥཱནྟ ཐཱ ག ཏོ ཧྱ བ དཏ ཏེ ཥཱཉྩ ཡོ ནི རོ དྷ ཨེ ཝཾ བཱ དཱི མ ཧཱ ཤྲ མ ཎཿ སྭཱ ཧཱ'.split(' ')},
 {spiral:1,c:'#eef0ff',g:'rgba(205,215,255,.9)',r:.9,fs:12,t:'ཨོྃ བཛྲ ས ཏྭ ས མ ཡ མ ནུ པ ལ ཡ བཛྲ ས ཏྭ ཏྭེ ནོ པ ཏིཥྛ དྲྀ ཌྷོ མེ བྷ ཝ སུ ཏོཥྱོ མེ བྷ ཝ སུ པོཥྱོ མེ བྷ ཝ ཨ ནུ རཀྟོ མེ བྷ ཝ སརྦ སིདྡྷི མྨེ པྲ ཡཙྪ སརྦ ཀརྨ སུ ཙ མེ ཙིཏྟཾ ཤྲི ཡཾ ཀུ རུ ཧཱུྃ ཧ ཧ ཧ ཧ ཧོཿ བྷ ག ཝཱན སརྦ ཏ ཐཱ ག ཏ བཛྲ མ མེ མུཉྩ བཛྲཱི བྷ ཝ མ ཧཱ ས མ ཡ ས ཏྭ ཨཱཿ'.split(' ')}];
// 偈颂：藏文照 Lotsawa House 无畏洲《共与不共前行》藏文版原文；音译、汉文是 w 12-13 发来的
const VERSE=[
 ['ལྕེ་དབང་རཾ་ཡིག་ལས་བྱུང་མེས་བསྲེགས་ནས། །','杰旺让意利雄美扎内','舌根让字现出火焚烧'],
 ['འོད་དམར་རྣམ་པའི་རྡོ་རྗེ་རྩེ་གསུམ་སྦུགས།','奥玛南波多杰贼森布','种种红光三尖金刚管'],
 ['ཨཱ་ལི་ཀཱ་ལིའི་མཐའ་བསྐོར་རྟེན་འབྲེལ་སྙིང་། །','啊勒嘎利塔果丹宅酿','元音辅音围绕缘起咒'],
 ['མུ་ཏིག་ཕྲེང་བ་ལྟ་བུའི་ཡིག་འབྲུ་ལས། །','摩德昌瓦达布耶这利','文字咒语宛若珍珠鬘'],
 ['འོད་འཕྲོས་རྒྱལ་བ་སྲས་བཅས་མཆོད་པས་མཉེས། །','奥楚嘉瓦这吉巧贝您','放光诸佛佛子欢喜供'],
 ['སླར་འདུས་ངག་སྒྲིབ་དག་ནས་གསུང་རྡོ་རྗེའི། །','拉迪阿智达内颂多吉','复摄净语障成语金刚'],
 ['བྱིན་རླབས་དངོས་གྲུབ་ཐམས་ཅད་ཐོབ་པར་བསམ།','辛拉欧哲檀嘉托巴桑','明观获得加持诸悉地']];
const ringC=k=>k===2&&S.c3==='gold'?{c:'#f2c14e',g:'rgba(242,193,78,.85)'}:{c:RING[k].c,g:RING[k].g};
const EXT='1px 1px 0 #b9c0dc,2px 2px 0 #8e96b8,3px 3px 0 #6e7698,4px 4px 3px rgba(0,0,40,.45)';
const OAH=['ཨོྃ','ཨཱཿ','ཧཱུྃ'],OAHC=['#fbf6ea','#ff5a45','#5d9bff'];
const LIGHT='念时：咒轮转动，每个字放出与本字同色的光，光端化现种种供品供养十方诸佛菩萨；光收回融入咒字，清净无始以来的语业，得诸佛语加持。';
// 念诵的藏文、音译照仪轨库 rituals/speech-blessing.txt、vajrasattva-100.txt；sec = 播放时一遍大约几秒（没有录音，先估）
const P=[
 {k:'fx',n:'发心',sec:8},
 {k:'prep',n:'语加持 · 观想',sec:20},
 {k:'verse',n:'偈颂',sec:20},
 {n:'元音咒',ring:0,sec:4,sub:'红色 · 十六元音',vz:[LIGHT],
  al:'ཨོྃ|嗡/ཨ་ཨཱ|阿阿/ཨི་ཨཱི|额额/ཨུ་ཨཱུ|呜呜/རྀ་རཱྀ|热热/ལྀ་ལཱྀ|勒勒/ཨེ་ཨཻ|唉唉/ཨོ་ཨཽ|哦哦/ཨཾ་ཨཿ|昂阿'},
 {n:'辅音咒',ring:1,sec:7,sub:'白色 · 三十四辅音',vz:[LIGHT],
  al:'ཀ་ཁ་ག་གྷ་ང|嘎卡嘎嘎阿/ཙ་ཚ་ཛ་ཛྷ་ཉ|匝擦匝匝Nia/ཊ་ཋ་ཌ་ཌྷ་ཎ|扎叉扎扎那/ཏ་ཐ་ད་དྷ་ན|达塔达达那/པ་ཕ་བ་བྷ་མ|巴帕巴巴玛/ཡ་ར་ལ་ཝ|雅Ra拉瓦/ཤ་ཥ་ས་ཧ་ཀྵ|夏卡萨哈嘉/འགྲུབ་པར་གྱུར་ཅིག|哲巴杰吉/སྭཱ་ཧཱ།|索哈'},
 {n:'缘起咒',ring:2,sec:8,sub:'缘起咒',vz:[LIGHT],
  al:'ཨོྃ་ཡེ་དྷརྨཱ|嗡耶达儿玛/ཧེ་ཏུ་པྲ་བྷ་ཝཱ|黑德抓巴瓦/ཧེ་ཏུན་ཏེ་ཥཱན|黑登得堪/ཏ་ཐཱ་ག་ཏོ|达塔嘎多/ཧྱ་ཝ་དཏ།|哈雅瓦达/ཏེ་ཥཱཉྩ|得堪匝/ཡོ་ནི་རོ་དྷ|哟呢若达/ཨེ་ཝཾ་ཝཱ་དཱི|诶旺巴德/མ་ཧཱ་ཤྲ་མ་ཎཿ|玛哈夏儿玛那/སྭཱ་ཧཱ།|索哈'},
 {n:'金刚萨埵百字明',fix:21,sec:22,ring:3,sub:'银白 · 百字明',
  al:'ཨོྃ་བཛྲ་ས་ཏྭ་ས་མ་ཡ།|嗡班匝儿萨埵萨玛雅/མ་ནུ་པ་ལ་ཡ།|玛呢巴拉雅/བཛྲ་ས་ཏྭ་ཏྭེ་ནོ་པ།|班匝儿萨埵第诺巴/ཏིཥྛ་དྲྀ་ཌྷོ་མེ་བྷ་ཝ།|第叉哲卓美巴瓦/སུ་ཏོཥྱོ་མེ་བྷ་ཝ།|色多卡哟美巴瓦/སུ་པོཥྱོ་མེ་བྷ་ཝ།|色波卡哟美巴瓦/ཨ་ནུ་རཀྟོ་མེ་བྷ་ཝ།|阿呢Ra多美巴瓦/སརྦ་སིདྡྷི་མྨེ་པྲ་ཡཙྪ།|萨儿瓦色德玛美抓雅匝/སརྦ་ཀརྨ་སུ་ཙ་མེ།|萨儿瓦噶儿玛色匝美/ཙིཏྟཾ་ཤྲི་ཡཾ་ཀུ་རུ་ཧཱུྃ།|则当西儿样格热吽/ཧ་ཧ་ཧ་ཧ་ཧོཿ|哈哈哈哈吙/བྷ་ག་ཝཱན།|巴嘎万/སརྦ་ཏ་ཐཱ་ག་ཏ།|萨儿瓦达塔嘎达/བཛྲ་མ་མེ་མུཉྩ།|班匝儿玛美门匝/བཛྲཱི་བྷ་ཝ།|班则儿巴瓦/མ་ཧཱ་ས་མ་ཡ|玛哈萨玛雅/ས་ཏྭ་ཨཱཿ|萨埵阿'}];
let cntv={},stages=[],raf=0,t0=performance.now(),last=performance.now(),cur=0,L=[];
const play={on:false,t:0};
const key=()=>{const d=new Date(Date.now()-S.dayh*3600e3);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const seen=()=>{try{return localStorage.getItem('mk.read')===key()}catch(e){return false}};
// 播放键跟阅读页同款：方角金线框里的实心三角，播放中金底+两竖（w 12-14）
const PIC=on=>`<svg viewBox="0 0 24 24" class="fi">${on?'<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>':'<path d="M8 5l11 7-11 7z"/>'}</svg>`;
const reps=p=>p.k?1:(p.fix||+S.rep);
function pageHTML(p,j){
 if(p.k==='fx')return `<div class="pg fxp"><div class="tx"><div class="fxh">前行发心殊胜</div><div class="fxt">为了使遍等虚空的<br>一切有情<br>都能安置于佛地，<br>发无上殊胜的<br>菩提心。</div><div class="fxd">往下滑</div></div></div>`;
 if(p.k==='verse')return `<div class="pg vpg"><div class="tx"><div class="nm">语加持 · 偈颂</div><div class="vls" style="--vr:${Math.ceil(VERSE.length/2)}">${VERSE.map(v=>`<div class="vl"><div class="bo">${v[0]}</div>${v[1]?`<div class="ph">${v[1]}</div>`:''}<div class="zh">${v[2]}</div></div>`).join('')}</div><div class="src">藏文出自无畏洲《龙钦心髓前行》ངག་བྱིན་བརླབ（Lotsawa House 藏文版）</div></div></div>`;
 if(p.k==='prep')return `<div class="pg prep"><div class="tx"><div class="nm">${p.n}</div><div class="bo" style="font-size:34px;margin-top:4px">ཨོྃ་ཨཱཿཧཱུྃ།</div><div class="ph">嗡 啊 吽</div>
  <div class="vz">先念「嗡啊吽」。这三个字是十方三世诸佛菩萨身口意的象征，非常有加持力。</div>
  <div class="bigseed">རཾ</div>
  <div class="vz">在自己舌头上面的中间，观想一个红色的梵文 <b class="t">རཾ</b>（燃）字，是火的种子字，本质为诸佛菩萨的智慧。<b class="t">རཾ</b> 字变成火焰，烧掉无始以来说妄语、粗语、绮语、离间语，造了无数恶业的舌头，让它不复存在、变为空性。</div>
  <div class="vz">空性当中，火焰发出红光，红光凝聚，变成横卧的三股半金刚杵；杵腰中空，空中有很小的莲花和平面的月轮。月轮上观想三圈咒字，见后面的咒轮。</div></div></div>`;
 if(p.k==='duo')return `<div class="pg duo"><div class="duo2">${p.subs.map(q=>{const m=pageHTML(q,j).match(/^<div class="pg ?([^"]*)">([\s\S]*)<\/div>$/);return `<div class="col ${m[1]}">${m[2]}</div>`}).join('')}</div></div>`;
 if(p.k==='tri')return `<div class="pg tri"><div class="tri3">${p.subs.map((q,i)=>`<div class="col" data-c="${i}">${colHTML(q,j+'-'+i,1)}</div>`).join('')}</div><div class="vz tl">${LIGHT}</div></div>`;
 return `<div class="pg">${colHTML(p,j)}</div>`;}
function colHTML(p,j,noL){
 const st=p.ring!=null?`<div class="stage${S.mode==='flat'?' flat':''}" data-ring="${p.ring}"><div class="lt"></div><div class="cap">${S.lk==='silver'&&p.ring<3?p.sub.replace(/^.色 · /,''):(p.ring===2?(S.c3==='gold'?'金色 · ':'蓝色 · '):'')+p.sub}</div></div>`:'';
 const vz=(p.vz||[]).filter(t=>!(noL&&t===LIGHT)).map(t=>`<div class="vz">${t}</div>`).join('');
 return `${st}<div class="tx" data-i="${j}" data-n="${reps(p)}"><div class="nm">${p.n}<em>×${reps(p)}</em></div><div class="al">${p.al.split('/').map(g=>{const [b,h]=g.split('|');return `<span class="gw"><b class="bo">${b}</b><i class="ph">${h}</i></span>`}).join('')}</div><div class="dots">${'<i></i>'.repeat(reps(p))}</div>${vz}</div>`;}
// 宽屏（≥900 宽）：元音、辅音、缘起三咒并排一页（w 12-13）
const wide3=()=>scr.clientWidth>=900;
function merge3(A){const r=[];let t=null,d=null;A.forEach(p=>{if(p.k==='prep'||p.k==='verse'){if(!d){d={k:'duo',n:'观想 · 偈颂',sec:0,subs:[]};r.push(d)}d.subs.push(p);d.sec+=p.sec}else if(p.ring!=null&&p.ring<3){if(!t){t={k:'tri',n:'三咒',subs:[]};r.push(t)}t.subs.push(p)}else r.push(p)});return r}
function render(){
 L=wide3()?merge3(P):P;play.on=false;play.t=0;
 const cls=`${S.show==='bo'?'hideph ':S.show==='ph'?'hidebo ':''}${S.cnt==='1'?'cnt ':'nocnt '}${S.vz==='1'?'':'novz'}${L!==P?' w3':''} vs${S.vsw}`;
 const d=new Date();
 cntv={};scr.innerHTML=(`<div class="cover ${cls}"><div class="top">早 课<small>${d.getMonth()+1}月${d.getDate()}日</small></div>
 <div class="leaf"><div class="pages">${L.map(pageHTML).join('')}</div><div class="pgd">${L.map((x,i)=>`<i${i?'':' class="on"'}></i>`).join('')}</div><div class="rp"><i></i></div></div>
 <div class="kf"><button class="pl" data-a="play" aria-label="播放">${PIC(false)}</button><button data-a="ok">我已读过</button></div></div>`);
 cur=0;buildStages();paintDots();bind();fitPages();document.fonts?.ready.then(()=>setTimeout(fitPages,50));[400,1200,2500].forEach(t=>setTimeout(fitPages,t));}
// 百字明这一页：咒轮和全文一屏放下，放不下就把文字整体等比缩小
document.fonts?.addEventListener('loadingdone',()=>{if(scr)setTimeout(fitPages,30)});
/* 提速（12-14）：fitPages 一次要逐步试 12 个缩放、每试一次整页重排；打开时会被叫 6–7 次（字体到、定时器、样式到、尺寸变）。
   页高、页宽、已载入字体、字号都没变时结果一定一样，直接跳过。 */
function fitKey(pg,txs){const c=getComputedStyle(pg);let n=0;if(document.fonts&&document.fonts.check){/* 12-14 第四轮：只看这一页用到的字有没有到齐（文楷切成 8 片后，首页的字一片片到也会让「已载入字体数」变，扉页就白白重量好几轮） */if(!pg._ff){const fs=new Set([c.fontFamily]);pg.querySelectorAll('*').forEach(e=>fs.add(getComputedStyle(e).fontFamily));pg._ff=[...fs];pg._tt=pg.textContent}n=pg._ff.map(ff=>{try{return document.fonts.check('16px '+ff,pg._tt)?1:0}catch(e){return 'x'}}).join('')}else if(document.fonts)for(const f of document.fonts)if(f.status==='loaded')n++;return [pg.parentElement.clientHeight,pg.clientWidth,n,c?c.fontFamily+c.fontSize:''].join('|')}
/* 12-14 第四轮：咒轮那几页在扉页下面好几屏，开机先不量；离看得见不到两屏时才量（往下滑、▶ 自动翻页都会先量好），其余趁手机空闲一页一页量 */
let fitIdle=0;const fitNear=pg=>{const P=pg.closest('.pages');if(!P)return true;const r=pg.getBoundingClientRect(),q=P.getBoundingClientRect();return r.top-q.top<P.clientHeight*2.2&&r.bottom-q.top>-P.clientHeight};
const fitLater=()=>{if(fitIdle)return;const ri=window.requestIdleCallback||(f=>setTimeout(f,300));fitIdle=1;ri(()=>{fitIdle=0;if(!scr)return;const pg=[...scr.querySelectorAll('.pg')].find(x=>x._fitPend);if(pg)fitPages(pg)},{timeout:3000})};
function fitPages(only){if(!scr||scr.style.visibility==='hidden')return;let pend=0;/* 样式表还没到（扉页藏着）时量出来的都作废，等 ready() 再量 */
 /* 提速（12-14 第四轮）：几页一起二分——每一步先把所有页的缩放都设好，再一起量高度，一次重排量完所有页（原来一页一页量，每页 12 次重排）；结果跟原来逐页量完全一样 */
 const L=[];scr.querySelectorAll('.pg').forEach(pg=>{if(!pg.querySelector('.stage')&&!pg.classList.contains('duo'))return;const txs=[...pg.querySelectorAll('.tx'),...pg.querySelectorAll('.vz.tl')];if(only&&only.nodeType&&pg!==only){if(pg._fitPend)pend=1;return}const fk=fitKey(pg,txs);if(pg._fk===fk){pg._fitPend=0;return}if(!(only&&only.nodeType)&&!fitNear(pg)){pg._fitPend=1;pend=1;return}pg._fitPend=0;pg._fk=fk;L.push({pg,Z:z=>txs.forEach(t=>t.style.zoom=z)})});if(pend)fitLater();if(!L.length)return;
 L.forEach(o=>o.Z(1));L.forEach(o=>{o.PH=o.pg.parentElement.clientHeight});const A=L.filter(o=>o.pg.offsetHeight>o.PH+1);if(!A.length)return;A.forEach(o=>{o.lo=.3;o.hi=1});
 for(let k=0;k<12;k++){A.forEach(o=>{o.m=(o.lo+o.hi)/2;o.Z(o.m)});A.forEach(o=>{if(o.pg.offsetHeight<=o.PH+1)o.lo=o.m;else o.hi=o.m})}A.forEach(o=>o.Z((Math.floor(o.lo*1000)/1000-.004).toFixed(3)))}
function stars(W,H){let h='';const rnd=(a=>()=>(a=(a*16807)%2147483647)/2147483647)(7);
 for(let i=0;i<Math.round(W*H/900);i++){const r=rnd()*1.1+.25,x=(rnd()*W).toFixed(1),y=(rnd()*H).toFixed(1),o=(.25+rnd()*.6).toFixed(2);h+=`<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="#fff" opacity="${o}"/>`;if(rnd()<.12)h+=`<circle cx="${x}" cy="${y}" r="${(3+rnd()*5).toFixed(1)}" fill="url(#sg)"/>`}
 return `<svg class="sky" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="sg"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".3" stop-color="#cfd6ff" stop-opacity=".45"/><stop offset="1" stop-color="#8f9cff" stop-opacity="0"/></radialGradient></defs>${h}</svg>`}
// 螺旋：从里往外，字距相等（里圈字少、外圈字多）
function spiral(n,T=2,r0=.3,r1=1){const end=T*2*Math.PI;let lo=.01,hi=1,out;
 for(let k=0;k<40;k++){const sp=(lo+hi)/2;let th=0;const a=[];for(let i=0;i<n;i++){const r=r0+(r1-r0)*th/end;a.push({a:th,r});th+=sp/r}
  if(th>end)hi=sp;else lo=sp;out=a;out.sp=sp;out.gap=(r1-r0)/T*Math.sign(r1-r0)}
 return out}
// 莲花月轮（照 w 12-13 第二张参考图）：多层尖瓣白莲，上托一块白月轮，背后放光
function lotusSVG(W,H,cx,cy,rx,ty,sty){
 const d=rx*ty*.5,P=[],tiers=sty==='C'?2:5;
 for(let k=0;k<tiers;k++){const n=12+k*4,r=rx*(.8+.25*k),cyk=cy+d*.6+k*rx*.1,L=rx*(.1+.08*k),up=rx*(.46-.06*k),off=k%2?.5:0;
  for(let i=0;i<n;i++){const f=(i+off)/n*Math.PI*2,sn=Math.sin(f),cs=Math.cos(f),w=Math.PI*2/n*r*.78;
   const bx=cx+r*sn,by=cyk+r*cs*ty,tx=cx+(r+L)*sn,tyy=cyk+(r+L)*cs*ty-up,ux=cs,uy=-sn*ty; // 切向
   const lx=bx-ux*w,ly=by-uy*w,qx=bx+ux*w,qy=by+uy*w,mx=(bx+tx)/2,my=(by+tyy)/2;
   P.push({z:r*cs+k*.01,k,cs,p:`M${lx.toFixed(1)},${ly.toFixed(1)} Q${(mx-ux*w*.95).toFixed(1)},${(my-uy*w*.95).toFixed(1)} ${tx.toFixed(1)},${tyy.toFixed(1)} Q${(mx+ux*w*.95).toFixed(1)},${(my+uy*w*.95).toFixed(1)} ${qx.toFixed(1)},${qy.toFixed(1)} Z`})}}
 P.sort((a,b)=>a.z-b.z);
 const fill=sty==='C'?'none':sty==='B'?'url(#pb)':'url(#pa)',stroke=sty==='C'?'#e9c770':sty==='B'?'#f0b9c4':'rgba(205,215,255,.9)';
 const pet=P.map(o=>`<path d="${o.p}" fill="${fill}" stroke="${stroke}" stroke-width="${sty==='C'?1.1:.8}" opacity="${sty==='C'?.55+.4*(o.cs+1)/2:1}"/>`).join('');
 // 月轮：侧面一圈 + 顶面
 const top=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx*ty}" fill="${sty==='C'?'rgba(255,255,255,.12)':'url(#mt)'}" stroke="${sty==='C'?'#e9c770':'rgba(255,255,255,.9)'}" stroke-width="1"/>`;
 const side=`<path d="M${cx-rx},${cy} A${rx},${rx*ty} 0 0 0 ${cx+rx},${cy} L${cx+rx},${cy+d} A${rx},${rx*ty} 0 0 1 ${cx-rx},${cy+d} Z" fill="${sty==='C'?'rgba(255,255,255,.06)':'url(#ms)'}" stroke="${sty==='C'?'#e9c770':'none'}" stroke-width="1"/>`;
 let rays='';if(sty==='A'){for(let i=0;i<36;i++){const a=i/36*Math.PI*2+.05,L=Math.max(W,H)*1.1,sw=.035;rays+=`<path d="M${cx},${cy+d*2} L${cx+Math.cos(a-sw)*L},${cy+d*2+Math.sin(a-sw)*L} L${cx+Math.cos(a+sw)*L},${cy+d*2+Math.sin(a+sw)*L}Z" fill="#fff" opacity="${(.05+((i*37)%7)/70).toFixed(3)}"/>`}}
 return `<svg class="lotus" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0"><defs>
 <radialGradient id="pa" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef1ff"/><stop offset="1" stop-color="#c9d3fb"/></radialGradient>
 <radialGradient id="pb" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#fffaf4"/><stop offset=".65" stop-color="#fbe7ea"/><stop offset="1" stop-color="#f1bfc9"/></radialGradient>
 <radialGradient id="mt" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#e4e9ff"/><stop offset=".8" stop-color="#cdd6fa"/><stop offset="1" stop-color="#f4f6ff"/></radialGradient>
 <linearGradient id="ms" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e8ecff"/><stop offset="1" stop-color="#b8c3ee"/></linearGradient>
 <filter id="gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sty==='A'?6:3}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity="${sty==='C'?.15:.55}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
 ${rays}<ellipse cx="${cx}" cy="${cy+rx*.35}" rx="${rx*2.1}" ry="${rx*1.1}" fill="url(#halo)"/>
 <g filter="${sty==='C'?'':'url(#gl)'}">${pet}${side}${top}</g></svg>`}
function buildStages(){
 stages=[...scr.querySelectorAll('.stage')].map(st=>{
  const ring=+st.dataset.ring,W=st.clientWidth,H=st.clientHeight,flat=S.mode==='flat',k1=Math.min(W,H/(flat?1:.62))/300;
  const rings=RING.map((g,k)=>({k,g,on:k===ring||(S.acc==='1'&&k<ring&&ring<3)})).filter(x=>x.on);
  const lt=st.querySelector('.lt'),sp=[];lt.innerHTML='';st.querySelector('.sky')?.remove();if(S.sky==='1')st.insertAdjacentHTML('afterbegin',stars(W,H));
  const SPI=spiral(RING[3].t.length,S.bzT,S.bzR0,S.bzR1),SP2=spiral(RING[2].t.length,1.55,1,.66);rings.forEach(({k})=>{const g=Object.assign({},RING[k],ringC(k));const dim=k!==ring;g.t.forEach((t,i)=>{const e=document.createElement('span');e.textContent=t;
   e.style.color=g.c;e.style.fontSize=(g.spiral?S.bzF:(g.fs*(S.acc==='1'?1:1.15)*S.lfs/100*k1))+'px';if(S.lk==='silver'){e.style.color='#f3f5ff';e.style.textShadow=EXT}else if(S.glow==='1')e.style.textShadow=g.spiral?`0 0 3px ${g.g},0 0 8px ${g.g}`:`0 0 4px ${g.g},0 0 10px ${g.g},0 0 18px ${g.g}`;
   e.style.transformOrigin=flat?'50% 50%':'50% 100%';lt.appendChild(e);const n=g.t.length;sp.push(g.spiral?{e,k,a:SPI[i].a,r:SPI[i].r,dim,sp:SPI.sp,gap:Math.abs(SPI.gap)}:k===2&&S.acc!=='1'&&S.yq==='2'?{e,k,a:SP2[i].a,r:SP2[i].r*.9,dim,sp:SP2.sp*.9,gap:Math.abs(SP2.gap)*.9}:{e,k,a:(k===1?-1:1)*i/(n+1.3)*Math.PI*2,dir:k===1?-1:1,r:S.acc==='1'?g.r:.84,dim,n:n+1.3,first:i===0})})});
  const LOT=S.lot!=='none'&&!flat&&ring!==3;
  let ty=flat?1:(ring===3?S.bzTy:S.tilt),cx=W/2,cy=flat?H/2:LOT?H*.47:H*.6,R0=flat?Math.min(W,H)*.42:LOT?Math.min(W*.32,H*.3/ty):Math.min(W*.46,H*.4/ty);
  // 百字明：照 w 的数值排，再等比缩到咒轮区放得下
  let FIT=1;if(ring===3&&!flat){R0=Math.min(W,H*1.12)*.46; // 宽屏时螺旋不跟着页宽变大缩小，保持手机上的比例（w 12-13）
const fs=S.bzF,lh=fs*1.7,lw=fs*1.3,Ro=R0*S.bzR1;
   FIT=Math.min(1,(W/2-6)/(Ro+lw/2),(H*.94)/(2*Ro*ty+lh));R0*=FIT;
   const tot=2*R0*S.bzR1*ty+lh*FIT;cy=(H-tot)/2+R0*S.bzR1*ty+lh*FIT;
   const BIG=st.closest('.w3')?1.3:1; // 宽屏左右排时百字明咒轮字再放大（w 12-13）
   sp.forEach(o=>{if(o.k===3)o.e.style.fontSize=fs*FIT*BIG+'px'})}
  st.querySelector('.lotus')?.remove();st.classList.toggle('skybg',S.sky==='1');st.classList.toggle('lightbg',LOT&&S.lot==='A');
  if(LOT&&!st.querySelector('.lotus')){st.querySelector('.lt').insertAdjacentHTML('beforebegin',lotusSVG(W,H,cx,cy,R0*1.0,ty,S.lot))}
  if(S.seed!=='no'||ring===3){const e=document.createElement('span');e.className='seed';
   const ch=ring===3?'ཧཱུྃ':S.seed==='a'?'ཨ':S.seed==='ram'?'རཾ':OAH[ring],c=ring===3?'#eef0ff':S.seed==='a'?ringC(ring).c:S.seed==='ram'?'#ff5a45':OAHC[ring];
   e.textContent=ch;e.style.color=c;e.style.fontSize=(flat?44:52)*k1*Math.min(1.25,S.lfs/120)*(ring===3?.62:1)+'px';
   if(S.lk==='silver'){e.style.color='#f3f5ff';e.style.textShadow=EXT}else if(S.glow==='1')e.style.textShadow=`0 0 6px ${c},0 0 16px ${c},0 0 28px ${c}`;
   e.style.transform=flat?`translate(${cx}px,${cy}px) translate(-50%,-55%)`:`translate(${cx}px,${cy}px) translate(-50%,-92%)`;e.style.zIndex=500;lt.appendChild(e)}
  // 首字略大略亮，跟末字之间留一个空，看得出从哪开始
  sp.forEach(o=>{if(o.first){o.e.style.fontSize=parseFloat(o.e.style.fontSize)*1.15+'px';o.e.style.filter='brightness(1.25)'}});
  // 书页底：不要黑底，字直接在纸上。白字加墨色细边，其余换成纸上看得清的深色，光晕改淡
  st.classList.toggle('paper',S.sky==='2');if(S.sky==='2'){const PM={'#ff5a45':['#b5301c','rgba(200,60,30,.35)'],'#fbf6ea':['#fffdf6','rgba(120,90,50,.0)'],'#f2c14e':['#a8740a','rgba(200,150,40,.35)'],'#5d9bff':['#2b5cc4','rgba(60,110,220,.3)'],'#eef0ff':['#56617e','rgba(90,110,160,.25)'],'#f3f5ff':['#56617e','rgba(90,110,160,.25)']};
   const toHex=c=>{const m=c.match(/\d+/g);return m?'#'+m.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join(''):c};
   lt.querySelectorAll('span').forEach(e=>{const h=toHex(e.style.color),m=PM[h];if(!m)return;e.style.color=m[0];
    if(h==='#fbf6ea'){const o='#6b5236';e.style.textShadow=`0 0 .6px ${o},.5px .5px 0 ${o},-.5px .5px 0 ${o},.5px -.5px 0 ${o},-.5px -.5px 0 ${o},0 1px 3px rgba(80,55,30,.35)`}
    else e.style.textShadow=S.glow==='1'?`0 0 6px ${m[1]},0 1px 1px rgba(60,40,20,.25)`:'none';e.style.filter=''})}
  // 字跟字不重叠：按字距和前后排的间隔把每一圈的字缩到放得下（w 12-13）
  const G={};sp.forEach(o=>(G[o.k]=G[o.k]||[]).push(o));
  Object.values(G).forEach(L=>{if(L[0].k===3)return;let mw=0,mh=0;L.forEach(o=>{mw=Math.max(mw,o.e.offsetWidth);mh=Math.max(mh,o.e.offsetHeight-4)});
   const o=L[0],rmin=Math.min(...L.map(x=>x.r))*R0,space=o.sp?o.sp*R0:2*Math.PI*rmin/o.n;
   const hl=flat?(o.gap?o.gap*R0:rmin*.6):(o.gap?o.gap*R0*ty:2*rmin*ty);
   const sc=Math.min(1,.86*space/mw,.9*hl/mh);
   if(sc<1)L.forEach(x=>x.e.style.fontSize=parseFloat(x.e.style.fontSize)*sc+'px')});
  const sd=lt.querySelector('.seed');if(sd&&!flat){const rmin=Math.min(...sp.map(x=>x.r))*R0,lim=rmin*ty*.95,h=sd.offsetHeight-6;if(h>lim)sd.style.fontSize=parseFloat(sd.style.fontSize)*lim/h+'px'}
  sp.forEach(o=>{o.e.style.opacity=o.dim?.45:1})/* 不变的值只写一次 */;
  return {st,sp,cx,cy,R0,ty,flat};});
 /* 卡顿修（首页线程 12-14）：只转看得见（及上下各一屏内）的咒轮，翻到别页的不再每帧改几百个字的样式 */
 io?.disconnect();const pg=scr.querySelector('.pages');if(self.IntersectionObserver&&pg){io=new IntersectionObserver(es=>es.forEach(e=>{const s=stages.find(x=>x.st===e.target);if(s)s.vis=e.isIntersecting}),{root:pg,rootMargin:'100% 0px'});stages.forEach(s=>io.observe(s.st))}
 if(!raf)raf=requestAnimationFrame(tick);}
let io=null;
function tick(now){
 if(!host||!host.isConnected){raf=0;return}
 raf=requestAnimationFrame(tick);
 const dt=Math.min(.1,(now-last)/1000);last=now;
 const rot=-(now-t0)/1000/S.spd*Math.PI*2; // 从上看顺时针：正前方的字往左走
 stages.forEach(s=>{if(!s.st.isConnected||s.vis===false)return;
  s.sp.forEach(o=>{const th=(o.dir||1)*rot+o.a,r=s.R0*o.r,x=Math.sin(th)*r,c=Math.cos(th);let tr,z;
   if(s.flat){tr=`translate(${s.cx+x}px,${s.cy+c*r}px) translate(-50%,-50%) rotate(${-th}rad)`;z=1}
   // 立体：正反面一样亮；宽度按 cos 连续变化（转到侧面变窄、背面自然成反字），不跳
   else{const sc=1+.14*c;tr=`translate(${s.cx+x}px,${s.cy+c*r*s.ty}px) translate(-50%,-100%) scale(${(sc*c).toFixed(4)},${sc.toFixed(4)})`;z=Math.round(500+c*400)}
   o.e.style.transform=tr;o.e.style.zIndex=z;});});
 if(play.on)stepPlay(dt);}
function stepPlay(dt){
 const p=L[cur];if(!p){stop();return}
 if(p.k==='tri'){play.t+=dt*S.acl;const pg=scr.querySelectorAll('.pg')[cur];let t=play.t,tot=0,act=-1;p.subs.forEach(q=>tot+=q.sec*reps(q));
  p.subs.forEach((q,i)=>{const d=q.sec*reps(q),em=pg.querySelectorAll('.col')[i]?.querySelector('.nm em'),col=pg.querySelectorAll('.col')[i];if(act<0&&t<d){act=i;if(em)em.textContent=`${Math.min(reps(q),Math.floor(t/q.sec)+1)} / ${reps(q)}`}else if(em)em.textContent='×'+reps(q);if(act<0)t-=d;col?.classList.toggle('on',act===i)});
  const rp=scr.querySelector('.rp i');if(rp)rp.style.width=Math.min(100,play.t/tot*100)+'%';
  if(play.t>=tot){pg.querySelectorAll('.col').forEach(c=>c.classList.remove('on'));if(cur<L.length-1){play.t=0;go(cur+1)}else stop()}return}
 const per=p.sec,n=reps(p),dur=per*n;play.t+=dt*S.acl;
 const k=Math.min(n,Math.floor(play.t/per));
 const em=scr.querySelectorAll('.pg')[cur]?.querySelector('.nm em');if(em&&!p.k)em.textContent=`${Math.min(n,k+1)} / ${n}`;
 if(!p.k&&S.cnt==='1'){cntv[cur]=k;paintDots()}
 const rp=scr.querySelector('.rp i');if(rp)rp.style.width=Math.min(100,play.t/dur*100)+'%';
 if(play.t>=dur){if(em&&!p.k)em.textContent='×'+n;if(cur<L.length-1){play.t=0;go(cur+1)}else stop()}}
function stop(){play.on=false;const b=scr.querySelector('[data-a=play]');if(b){b.innerHTML=PIC(false);b.classList.remove('ing');b.setAttribute('aria-label','播放')}scr.querySelector('.cover')?.classList.remove('playing');
 scr.querySelectorAll('.nm em').forEach((e,i)=>{})}
function paintDots(){scr.querySelectorAll('.tx[data-i]').forEach(el=>{const c=cntv[el.dataset.i]||0;el.querySelectorAll('.dots i').forEach((d,k)=>d.classList.toggle('on',k<c))})}
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;scr.appendChild(e);requestAnimationFrame(()=>e.classList.add('on'));setTimeout(()=>{e.classList.remove('on');setTimeout(()=>e.remove(),400)},1500)}
function go(i){const pg=scr.querySelector('.pages');if(!pg)return;const n=pg.children.length;i=Math.max(0,Math.min(n-1,i));pg.scrollTo({top:pg.children[i].offsetTop,behavior:'smooth'})}
function bind(){
 const pg=scr.querySelector('.pages');if(!pg)return;
 const upd=()=>{let c=0;[...pg.children].forEach((x,j)=>{if(x.offsetTop<=pg.scrollTop+pg.clientHeight*.35)c=j});if(pg.scrollTop+pg.clientHeight>=pg.scrollHeight-2)c=pg.children.length-1;if(c!==cur){const em=scr.querySelectorAll('.pg')[cur]?.querySelector('.nm em');if(em&&!L[cur].k)em.textContent='×'+reps(L[cur]);cur=c;play.t=0}
  scr.querySelectorAll('.pgd i').forEach((d,j)=>d.classList.toggle('on',j===cur));
  const rp=scr.querySelector('.rp i');if(rp&&!play.on)rp.style.width='0'};
 let fq=0;pg.onscroll=()=>{upd();if(!fq)fq=requestAnimationFrame(()=>{fq=0;fitPages()})};upd();
 scr.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
  if(a==='play'){play.on=!play.on;b.innerHTML=PIC(play.on);b.classList.toggle('ing',play.on);b.setAttribute('aria-label',play.on?'暂停':'播放');scr.querySelector('.cover').classList.toggle('playing',play.on);if(play.on&&cur===L.length-1&&play.t>0)play.t=0;return}
  const read=a==='ok';stop();
  if(read)try{localStorage.setItem('mk.read',key())}catch(e){}
  scr.querySelector('.cover').classList.add('out');setTimeout(()=>{const f=read?onDone:null;close();if(f)f()},S.ut*1000);
  if(!read)toast('下次打开还会出现')});
 scr.querySelectorAll('.tx[data-i]').forEach(el=>el.onclick=e=>{if(S.cnt!=='1'||play.on)return;const i=el.dataset.i,n=+el.dataset.n;
  cntv[i]=Math.min(n,(cntv[i]||0)+1);paintDots();if(cntv[i]===n)setTimeout(()=>go(cur+1),400)});}
function vars(){const R=scr.style;R.setProperty('--bos',S.bos+'px');R.setProperty('--phs',S.phs+'px');R.setProperty('--ut',S.ut+'s');R.setProperty('--sh',S.sh+'px');R.setProperty('--sh3',S.sh3+'px')}
let ro=null,lastW3=null,onDone=null;
function close(){unpre();onDone=null;if(!host)return;stop();if(raf){cancelAnimationFrame(raf);raf=0}ro?.disconnect();ro=null;io?.disconnect();io=null;host?.remove();host=root=scr=null;stages=[]}
/* 闪动修（首页线程 12-14）：Shadow DOM 里的 <link> 是异步载入的，样式到之前扉页是没样式的字、底下首页透出来。
   样式没到时扉页先铺一层纸色、内容先藏着；第一次载入后把样式文字记下来，之后再打开（设置里「再看一次」）直接同步套上，不再闪 */
let CSS=null;const unpre=()=>document.documentElement.classList.remove('mkpre');
/* open({onDone}) ：组合里的「语加持」点开时用，读完（我已读过）后回调接着念下一部（w 12-17） */
function open(o){const app=document.getElementById('app');if(!app||host){unpre();return}onDone=o&&o.onDone||null;
 host=document.createElement('div');host.id='mkhost';host.style.cssText='position:absolute;inset:0;z-index:2147483000';
 root=host.attachShadow({mode:'open'});
 if(CSS!=null){const st=document.createElement('style');st.textContent=CSS;root.appendChild(st)}
 else{host.style.background='#efe4c9';const ln=document.createElement('link');ln.rel='stylesheet';ln.href='morning.css';const h0=host;let rdy=0;const ready=()=>{if(rdy||h0!==host||!scr||!ln.sheet)return;rdy=1;try{CSS=[...ln.sheet.cssRules].map(r=>r.cssText).join('\n')}catch(e){}host.style.background='';scr.style.visibility='';
  /* 先让套好样式的第一页画出来（第一页没有咒轮）；底下首页取消隐藏、量咒轮、缩字放到下一轮，跟原来 load 之后再排一样 */setTimeout(()=>{unpre();if(h0!==host||!scr)return;if(lastW3!==wide3()){lastW3=wide3();render()}else{buildStages();fitPages()}},0)};
  /* 样式表一解析好（ln.sheet 有了）就露出，不等 load 事件（它常要晚近一秒） */const chk=()=>{if(rdy||h0!==host)return;if(ln.sheet)ready();else requestAnimationFrame(chk)};requestAnimationFrame(chk);
  ln.onload=()=>{if(!rdy){ready();return}/* 跟原来一样：load 之后（字体可能也到了）再量一遍咒轮 */if(h0!==host||!scr)return;if(lastW3!==wide3()){lastW3=wide3();render()}else{buildStages();fitPages()}};ln.onerror=()=>{if(h0!==host||!scr)return;host.style.background='';scr.style.visibility='';unpre()};root.appendChild(ln)}
 scr=document.createElement('div');scr.className='scr';if(CSS==null)scr.style.visibility='hidden';root.appendChild(scr);app.appendChild(host);vars();lastW3=wide3();render();if(CSS!=null)unpre();
 // 跨过宽屏界线（转 iPad、拉窗口）时重排：三咒并排 ↔ 一咒一页
 ro=new ResizeObserver(()=>{if(!scr)return;const w=wide3();if(w!==lastW3){lastW3=w;stop();render()}else{buildStages();fitPages()}});ro.observe(host)}
self.mkMorning={open,close,seen,reset:()=>{try{localStorage.removeItem('mk.read')}catch(e){}}};
const pn=document.getElementById('pn');
function addRow(){if(!pn||pn.querySelector('.mkrw'))return;const hd=pn.querySelector('.hd b');if(!hd||hd.textContent.trim()!=='设置')return;
 const r=document.createElement('div');r.className='rw mkrw';r.innerHTML='<span>语加持</span><div class="sg"><button type="button">再看一次</button></div>';
 r.querySelector('button').onclick=()=>open();
 const fb=pn.querySelector('.fbrw');fb?pn.insertBefore(r,fb):pn.appendChild(r)}
if(pn){new MutationObserver(addRow).observe(pn,{childList:true});addRow()}
// 原型顶栏加「↺ 扉页」：清掉今天读过的记号并马上打开（w 12-13，演示用，正式版删）
const sw=document.getElementById('sw');if(sw&&!document.getElementById('mkrst')){const b=document.createElement('button');b.id='mkrst';b.type='button';b.textContent='↺ 语加持';b.style.cssText='flex:none;background:none;border:1px solid #6a625a;color:#e8dcc4;border-radius:16px;padding:5px 12px;font-size:13px;cursor:pointer;margin-left:8px;white-space:nowrap';b.title='重新显示早课扉页';b.onclick=()=>{try{localStorage.removeItem('mk.read')}catch(e){}close();open()};const rot=document.getElementById('rot');rot?sw.insertBefore(b,rot):sw.appendChild(b)}
const go0=()=>{if(!seen())open();else unpre()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go0);else go0();
})();
