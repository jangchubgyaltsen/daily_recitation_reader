// 打包版去掉原型脚手架：预览开关的代码、按固定开关值永远走不到的分支、没人调用的函数。原型不受影响。
// 用法：node strip.js <主脚本.js> <别的脚本文本.txt> <固定值.json> > 新主脚本.js
// 固定值.json：{dataset: {k: v}, swIds: [...]}（由 strip_preview.py 算好传进来）
// 做法（都在语法树上做，不靠正则猜）：
//  1. 删掉只跟预览开关有关的语句：false&&…、给 #xxsw 绑事件/改按钮高亮的语句
//  2. 开关初始化那一大段换成直接写定值
//  3. 函数里读 APP.dataset.k（k 是定值）换成字面量，S.s 换成 'pecha'，然后把 '12'==='3' 这种算出来、
//     if(false)/false&&x/cond?a:b 这类剪掉
//  4. 反复删「整份程序里再没有任何地方提到名字」的函数声明（别的脚本里提到也算提到）
const fs = require('fs');
const acorn = require('acorn');
const walk = require('acorn-walk');
const [, , mainPath, otherPath, fixedPath] = process.argv;
let src = fs.readFileSync(mainPath, 'utf8');
const other = fs.readFileSync(otherPath, 'utf8');
const FX = JSON.parse(fs.readFileSync(fixedPath, 'utf8'));
const DS = FX.dataset, SW = new Set(FX.swIds);
const stats = {stmt: 0, fold: 0, fn: 0};

const parse = s => acorn.parse(s, {ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, ranges: true});

// 按区间批量改字符串（从后往前）
function apply(s, edits) {
  // 被别的修改整个包住的（里层）丢掉，只留外层
  edits = edits.filter(e => !edits.some(o => o !== e && o[0] <= e[0] && o[1] >= e[1] && (o[0] < e[0] || o[1] > e[1])));
  edits.sort((a, b) => b[0] - a[0]);
  let last = Infinity;
  for (const [a, b, t] of edits) {
    if (b > last) continue; // 重叠的跳过（外层已改）
    s = s.slice(0, a) + t + s.slice(b);
    last = a;
  }
  return s;
}

// 语句所在的「语句列表」位置能不能直接删（在块/程序体里）
function stmtEdits(ast, pred) {
  const E = [];
  walk.fullAncestor(ast, (n, anc) => {
    if (n.type !== 'ExpressionStatement') return;
    const p = anc[anc.length - 2];
    if (!p || !(p.type === 'BlockStatement' || p.type === 'Program')) return;
    if (pred(n)) E.push([n.start, n.end, ';']);
  });
  return E;
}

// ---- 1+2. 预览开关语句 ----
{
  const ast = parse(src);
  const txt = n => src.slice(n.start, n.end);
  const swRef = t => /getElementById\('(\w+)'\)/.test(t) && SW.has(t.match(/getElementById\('(\w+)'\)/)[1]) ||
    [...t.matchAll(/'#(\w+)[ ']/g)].some(m => SW.has(m[1]));
  const E = stmtEdits(ast, n => {
    const t = txt(n), e = n.expression;
    if (t.startsWith("[['qesw','qe']")) return false; // 下面单独换
    if (e.type === 'LogicalExpression' && e.operator === '&&' && e.left.type === 'Literal' && e.left.value === false) return true;
    // 只做开关的事：绑开关点击、给开关按钮加 .on、监听开关按钮
    if (swRef(t) && t.length < 2000) return true;
    return false;
  });
  // 开关初始化 → 定值
  walk.simple(ast, {ExpressionStatement(n) {
    const t = txt(n);
    if (t.startsWith("[['qesw','qe']")) {
      E.push([n.start, n.end, '{const F=' + JSON.stringify(FX.switchVals) + ';for(const k in F){APP.dataset[k]=F[k];ls.set(k,F[k])}}']);
    }
  }});
  stats.stmt += E.length;
  src = apply(src, E);
}

// ---- 3. 常量折叠 ----
const lit = v => typeof v === 'string' ? JSON.stringify(v) : String(v);
function isLit(n) { return n && n.type === 'Literal' && (typeof n.value === 'string' || typeof n.value === 'boolean' || typeof n.value === 'number'); }
function litVal(n) { return n.value; }
for (let round = 0; round < 6; round++) {
  const ast = parse(src);
  const E = [];
  const startAt = FX.foldAfter ? src.indexOf(FX.foldAfter) : 0;
  // 只在函数体里、或开关初始化之后折叠（之前执行的顶层代码可能在设定值之前读）
  walk.fullAncestor(ast, (n, anc) => {
    const inFn = anc.some(a => a !== n && (a.type === 'FunctionDeclaration' || a.type === 'FunctionExpression' || a.type === 'ArrowFunctionExpression'));
    if (!inFn && n.start < startAt) return;
    const p = anc[anc.length - 2];
    if (n.type === 'MemberExpression' && !n.computed && n.property.name in DS &&
        n.object.type === 'MemberExpression' && !n.object.computed && n.object.property.name === 'dataset' &&
        n.object.object.type === 'Identifier' && n.object.object.name === 'APP') {
      if (p && ((p.type === 'AssignmentExpression' && p.left === n) || p.type === 'UpdateExpression' || (p.type === 'UnaryExpression' && p.operator === 'delete'))) return;
      // (APP.dataset.k||'1') 这种也直接变字面量
      E.push([n.start, n.end, lit(DS[n.property.name])]);
    }
    if (n.type === 'MemberExpression' && !n.computed && n.property.name === 's' && n.object.type === 'Identifier' && n.object.name === 'S' &&
        p && p.type === 'BinaryExpression') {
      E.push([n.start, n.end, "'pecha'"]);
    }
    if (n.type === 'BinaryExpression' && isLit(n.left) && isLit(n.right) && ['===', '!==', '==', '!='].includes(n.operator)) {
      const a = litVal(n.left), b = litVal(n.right);
      const v = n.operator[0] === '=' ? a === b : a !== b;
      E.push([n.start, n.end, String(v)]);
    }
    if (n.type === 'LogicalExpression' && isLit(n.left)) {
      const v = litVal(n.left);
      if (n.operator === '||') E.push([n.start, n.end, v ? src.slice(n.left.start, n.left.end) : '(' + src.slice(n.right.start, n.right.end) + ')']);
      if (n.operator === '&&') E.push([n.start, n.end, v ? '(' + src.slice(n.right.start, n.right.end) + ')' : src.slice(n.left.start, n.left.end)]);
    }
    if (n.type === 'ConditionalExpression' && isLit(n.test)) {
      const k = litVal(n.test) ? n.consequent : n.alternate;
      E.push([n.start, n.end, '(' + src.slice(k.start, k.end) + ')']);
    }
    if (n.type === 'UnaryExpression' && n.operator === '!' && isLit(n.argument) && typeof n.argument.value === 'boolean') {
      E.push([n.start, n.end, String(!n.argument.value)]);
    }
    if (n.type === 'IfStatement' && isLit(n.test) && typeof n.test.value === 'boolean') {
      const k = n.test.value ? n.consequent : n.alternate;
      // 分支里有 let/const/function 声明时包一层块，免得作用域变
      E.push([n.start, n.end, k ? '{' + src.slice(k.start, k.end) + '}' : ';']);
    }
    if (n.type === 'ExpressionStatement' && isLit(n.expression) && p && (p.type === 'BlockStatement' || p.type === 'Program') && !n.directive) {
      E.push([n.start, n.end, ';']);
    }
  });
  if (!E.length) break;
  stats.fold += E.length;
  // 去掉被外层包含的（外层先改，内层下一轮再看）
  E.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const keep = [];
  let end = -1;
  for (const e of E) { if (e[0] >= end) { keep.push(e); end = e[1]; } }
  src = apply(src, keep);
}

// ---- 4. 没人提到的函数 ----
for (let round = 0; round < 10; round++) {
  const ast = parse(src);
  const decl = new Map(); // name -> [nodes]
  walk.fullAncestor(ast, (n, anc) => {
    if (n.type === 'FunctionDeclaration' && n.id) {
      const p = anc[anc.length - 2];
      if (p && (p.type === 'BlockStatement' || p.type === 'Program')) {
        if (!decl.has(n.id.name)) decl.set(n.id.name, []);
        decl.get(n.id.name).push(n);
      }
    }
  });
  // 每个名字被提到的次数（不算声明自己的名字、不算函数体内部的自我引用）
  const refs = new Map();
  walk.full(ast, n => {
    if (n.type === 'Identifier' && decl.has(n.name)) {
      const own = decl.get(n.name).some(d => d.id === n || (n.start >= d.start && n.end <= d.end));
      if (!own) refs.set(n.name, (refs.get(n.name) || 0) + 1);
    }
  });
  // 页面里没有 onclick="…" 之类按名字字符串调用，也没有 window[名字]；只看别的脚本有没有按全局名用到
  const strText = other;
  const E = [];
  for (const [name, ds] of decl) {
    if (ds.length !== 1) continue;
    if (refs.get(name)) continue;
    if (new RegExp('\\b' + name.replace(/\$/g, '\\$') + '\\b').test(strText)) continue;
    E.push([ds[0].start, ds[0].end, '']);
  }
  if (!E.length) break;
  stats.fn += E.length;
  src = apply(src, E);
}
parse(src); // 还能解析
process.stderr.write('[strip] ' + JSON.stringify(stats) + '\n');
process.stdout.write(src);
