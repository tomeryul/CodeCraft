/* =====================================================================
   Does the program of an earlier drawing build a later one?
   ---------------------------------------------------------------------
   CC_PLANS.LIST (js/game/plan-maker.js) promises that it does not: not with
   other numbers in it, not turned round, not in other pieces, two of them made
   one included. That promise is why there is always a next program to write,
   so a drawing that joins the list goes through here first:

     node scripts/plan-check.js            all of it, on every core (minutes)
     node scripts/plan-check.js 40000      no more than so many runs a program

   Two searches. `reach` runs a program with EVERY choice of its numbers up to 12
   and looks what comes out up in the list; what is left unsaid by a number that
   was never read is not run twice. `field` is for a program that looks over a
   rectangle tile by tile and asks four or five questions there: too many choices
   to run, so the drawing says how big the field is and only the questions'
   numbers are tried, all of them. test/build-code.js runs the first one short.
   ===================================================================== */
const fs = require('fs'), path = require('path'), vm = require('vm');

function plans(file) {
  const box = {}; vm.createContext(box);
  vm.runInContext(fs.readFileSync(file || path.join(__dirname, '../js/game/plan-maker.js'), 'utf8') + ';this.CC_PLANS=CC_PLANS', box);
  return box.CC_PLANS;
}
const MOST = 12, FIELD = /^R(\d+)\(R(\d+)\((.*)m\)rrR\2\(m\)lml\)$/;
/* two pieces of a program can be the same one: what may become what */
const SAME = { 1: [[0]], 2: [[0, 1], [0, 0]], 3: [[0, 1, 2], [0, 0, 1], [0, 1, 0], [0, 1, 1], [0, 0, 0]] };
/* a question as it is written in a program, its number asked for by `slot` */
const ask = (q, slot) => {
  const n = typeof q[2] === 'number' ? slot(q) : q[2], v = q[1];
  return q[0] === '%' ? `${v}%${n}===0` : q[0] === '+' ? `(${v}+${n})%2===0` : q[0] === '=' ? `${v}===${n}` : q[0] === '!' ? `${v}!==${n}` : `${v}${q[0]}${n}`;
};

/* ---------------- every choice of its numbers ----------------
   A program becomes one function of the numbers in it, `v`. It hands back -1 when
   a drawing gets too big or a run too long, with `used` the last number it had
   read by then: the ones after it need not be tried. */
const SIDE = 64, MID = SIDE / 2, cells = new Uint8Array(SIDE * SIDE), when = new Int32Array(SIDE * SIDE), laid = new Int32Array(4096);
let turn = 0;
function made(ast) {
  const slots = [], V = 'ijkq'; let code = '', loops = 0;
  const slot = d => { slots.push(d); code += `if(used<${slots.length - 1})used=${slots.length - 1};`; return `v[${slots.length - 1}]`; };
  const go = (list, deep) => {
    for (const b of list) {
      if (b.t === 'p') code += `{const at=(y+${MID})*${SIDE}+x+${MID};if(when[at]!==turn){when[at]=turn;laid[n++]=at;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x1-x0>12||y1-y0>12)return used-1000;}cells[at]=${b.n};}`;
      else if (b.t === 'm') code += 'x+=DX[d];y+=DY[d];if(x>24||x<-24||y>24||y<-24||++steps>900)return used-1000;';
      else if (b.t === 'r') code += 'd=(d+1)&3;';
      else if (b.t === 'l') code += 'd=(d+3)&3;';
      else if (b.t === 'R') {
        const [a, op] = Array.isArray(b.n) ? b.n : [b.n, 0], z = V[deep], end = 'n' + loops++;
        const many = typeof a === 'number' ? slot({ lo: 1, hi: MOST, loop: 1 }) : !op ? a : op === '*' ? a + '*' + slot({ lo: 1, hi: 4 }) : op === 'r' ? slot({ lo: 3, hi: 10 }) + '-' + a : a + op + slot({ lo: 0, hi: 3 });
        code += `for(let ${z}=1,${end}=${many};${z}<=${end};${z}++){if(++steps>900)return used-1000;`; go(b.b, deep + 1); code += '}';
      }
      else if (b.t === 'I') {
        const one = b.q.l.map(q => ask(q, () => slot({ lo: q[0] === '%' ? 2 : 1, hi: q[0] === '%' ? 4 : MOST })));
        code += `if(${one.join(b.q.j === '|' ? '||' : '&&')}){`; go(b.b, deep); code += '}else{'; go(b.e, deep); code += '}';
      }
    }
  };
  go(ast, 0);
  const run = new Function('v', 'cells', 'when', 'laid', 'turn', 'out', `const DX=[0,1,0,-1],DY=[-1,0,1,0];let x=0,y=0,d=1,steps=0,n=0,used=-1,x0=99,x1=-99,y0=99,y1=-99;${code}out[0]=n;out[1]=x1-x0+1;out[2]=y1-y0+1;return 1;`);
  return { run, slots };
}
/* [the earlier one, the later one, the numbers], for the programs `mine` says */
function reach(P, o) {
  const L = P.LIST, by = new Map(), hits = []; let runs = 0, cut = 0;
  const sign = (n, w, h, kinds) => n + ':' + Math.min(w, h) + 'x' + Math.max(w, h) + ':' + Object.values(kinds).sort((a, b) => a - b).join();
  L.forEach((q, i) => {
    const D = P.draw(q).cells, s = P.norm(D), kinds = {}; for (const c of D) kinds[c[2]] = (kinds[c[2]] || 0) + 1;
    const k = sign(D.length, s.w, s.h, kinds), id = P.canon(D).id; if (!by.has(k)) by.set(k, new Map());
    if (!by.get(k).has(id)) by.get(k).set(id, []); by.get(k).get(id).push(i);
  });
  L.forEach((q, i) => {
    if (/\{/.test(q.s) || !o.mine(i)) return;
    const { run, slots } = made(P.read(q.s)), v = new Int32Array(slots.length), out = new Int32Array(3), seen = new Set(); let left = o.budget;
    const look = () => {
      const n = out[0], kinds = [0, 0, 0, 0, 0, 0]; if (n < 5) return; for (let k = 0; k < n; k++) kinds[cells[laid[k]]]++;
      const have = [0, 1, 2, 3, 4, 5].filter(k => kinds[k]);
      for (const to of SAME[have.length] || [[0, 1, 2, 3, 4, 5]]) {
        const sum = {}; have.forEach((k, z) => { sum[to[z]] = (sum[to[z]] || 0) + kinds[k]; });
        const ids = by.get(sign(n, out[1], out[2], sum)); if (!ids) continue;
        const D = []; for (let k = 0; k < n; k++) { const at = laid[k]; D.push([at % SIDE - MID, (at / SIDE | 0) - MID, to[have.indexOf(cells[at])] + 1]); }
        for (const j of ids.get(P.canon(D).id) || []) if (j > i && !seen.has(j)) { seen.add(j); hits.push([i, j, v.join()]); }
      }
    };
    /* the first number that has to change, for anything else to come out; -1 when there were enough runs */
    const go = k => {
      if (k === slots.length) { runs++; if (--left < 0) return -1; const r = run(v, cells, when, laid, ++turn, out); if (r < 0) return Math.max(0, r + 1000); look(); return k; }
      const s = slots[k];
      for (let n = s.lo; n <= s.hi; n++) { v[k] = n; const r = go(k + 1); if (r < k) return r; if (r === k && s.loop) break; }
      return slots.length;
    };
    if (go(0) >= 0 || !o.any) return;
    /* some of the rest of them, anywhere */
    cut++; for (let z = 0; z < o.any; z++) { slots.forEach((s, k) => { v[k] = s.lo + Math.floor(o.dice() * (s.hi - s.lo + 1)); }); runs++; if (run(v, cells, when, laid, ++turn, out) > 0) look(); }
  });
  return { hits, runs, cut };
}

/* ---------------- a field, and every number its questions could have ---------------- */
function field(P, o) {
  const L = P.LIST, hits = [];
  const T = L.map(q => {
    const s = P.norm(P.draw(q).cells), name = {}; let kinds = 0; const g = Array.from({ length: s.h }, () => new Array(s.w).fill(-1));
    for (const [x, y, k] of s.c) { if (!(k in name)) name[k] = kinds++; g[y][x] = name[k]; }
    const all = [], seen = new Set(); let t = g;
    for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { const k = JSON.stringify(t); if (!seen.has(k)) { seen.add(k); all.push(t); } const w = t; t = w[0].map((_, x) => w.map(row => row[x]).reverse()); } t = g.map(r => r.slice().reverse()); }
    return { all, kinds, open: s.c.length < s.w * s.h };
  });
  L.forEach((q, i) => {
    const m = FIELD.exec(q.s); if (!m || !o.mine(i)) return;
    const slots = [], say = list => list.map(b => b.t === 'p' ? `r=${b.n};` : `if(${b.q.l.map(c => ask(c, () => { slots.push(c); return `v[${slots.length - 1}]`; })).join(b.q.j === '|' ? '||' : '&&')}){${say(b.b)}}else{${say(b.e)}}`).join('');
    const tile = new Function('i', 'j', 'v', 'let r=7;' + say(P.read(m[3])) + 'return r;'), v = new Array(slots.length).fill(1), name = new Int8Array(8);
    const pieces = new Set(m[3].match(/[a-f]/g)).size, much = slots.filter(c => c[0] !== '%').length > 4;
    for (let j = i + 1; j < L.length; j++) {
      if (T[j].kinds > pieces) continue;
      /* one more on a side is a row that stays empty */
      const more = T[j].open && !much ? 1 : 0; let found = '';
      for (const g of T[j].all) for (let a = 0; a <= more; a++) for (let b = 0; b <= more; b++) for (let y0 = 0; y0 <= a; y0++) for (let x0 = 0; x0 <= b; x0++) {
        if (found) break;
        const h = g.length + a, w = g[0].length + b, all = [];
        for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) all.push([y, x, (g[y - 1 - y0] || [])[x - 1 - x0]]);
        /* from all over it, so that a wrong one is known at once */
        const at = [], used = new Set(); for (let k = 0, z = 0; k < all.length; k++) { z = (z + 37) % all.length; while (used.has(z)) z = (z + 1) % all.length; used.add(z); at.push(all[z]); }
        const fits = () => { name.fill(-9); name[7] = -1; for (const c of at) { const r = tile(c[0], c[1], v), is = c[2] === undefined ? -1 : c[2]; if (name[r] === -9) { if (is < 0) return false; name[r] = is; } else if (name[r] !== is) return false; } return true; };
        const go = k => { if (k === slots.length) return fits(); const c = slots[k], hi = c[0] === '%' ? 4 : (c[1] === 'i' ? h : w) + 1; for (v[k] = c[0] === '%' ? 2 : 1; v[k] <= hi; v[k]++) if (go(k + 1)) return true; return false; };
        if (go(0)) found = [h, w].concat(v).join();
      }
      if (found) hits.push([i, j, found]);
    }
  });
  return { hits };
}

module.exports = { plans, reach, field };
if (require.main === module) {
  const { fork } = require('child_process'), P = plans(), budget = +process.argv[2] || 2e7, show = (how, l) => l.forEach(([i, j, n]) => console.log(`❌ ${how}: ${i} ${P.LIST[i].s} builds ${j} ${P.LIST[j].s} with ${n}`));
  if (process.env.PLAN_PART) {
    const [part, of] = process.env.PLAN_PART.split('/').map(Number), mine = i => i % of === part, a = reach(P, { mine, budget, any: 0 }), b = field(P, { mine });
    show('numbers', a.hits); show('field', b.hits); process.send([a.runs, a.hits.length + b.hits.length]);
  } else {
    const n = Math.max(1, require('os').cpus().length); let runs = 0, bad = 0, left = n;
    for (let k = 0; k < n; k++) fork(__filename, process.argv.slice(2), { env: Object.assign({}, process.env, { PLAN_PART: k + '/' + n }) })
      .on('message', ([r, b]) => { runs += r; bad += b; }).on('exit', c => { if (c) bad++; if (!--left) { console.log(`${bad ? '❌' : '✅'} ${P.LIST.length} drawings, ${runs} runs, ${bad} built by an earlier program`); process.exit(bad ? 1 : 0); } });
  }
}
