// Scenes for quant puzzle reels (social/scripts/quant-reel.mjs). Each scene draws the puzzle's objects
// and runs the puzzle live on screen (the research says hits show the puzzle RUNNING from the first
// frame). A scene builder gets (P, T, r): the puzzle, the voice timeline and a seeded random source,
// and returns:
//   html, css   what to draw (absolutely positioned on the 1080x1920 page, between the header and captions)
//   js          defines function scene(t){...}; may call setSim(on, leftHtml, hit, okText, runsText)
//   sfx         [[t, freq, amp, decay], ...] extra sound effects
//   pops        times things pop in (for the pop sound)
//   ticks       times a row/label lights up (for the tick sound)
//   ok          whether this random run looks fair (the renderer tries seeds until ok)
// The answer is never shown; the counter only shows what happened in this run.

import { esc, tex } from './lib.mjs';

export const LIME = '#b8f03a',
  RED = '#e5484d',
  GREY = '#bdbdbd';

const lineEnd = (T, line) => (line + 1 < T.starts.length - 1 ? T.starts[line + 1] : T.endAt);
const simEnd = (T) => T.endAt - 0.6;
const simStart = (P, T) => (T.cold ? 0.15 : T.starts[P.simLine ?? 2] + 0.15);
const r3 = (x) => +x.toFixed(3);

// ---------------------------------------------------------------- dice
const PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};
function dieSvg(n, k) {
  const pips = [1, 2, 3, 4, 5, 6]
    .map((f) => `<g class="f" data-f="${f}"${f === n ? '' : ' style="display:none"'}>${PIPS[f].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.2" fill="url(#pip)"/>`).join('')}</g>`)
    .join('');
  const rot = (((k * 7919) % 15) - 7) * 0.9;
  return `<svg class="die" viewBox="-6 -6 112 112" style="--r:${rot.toFixed(1)}deg">
<rect class="glow" x="-2" y="-2" width="104" height="104" rx="23" fill="none" stroke="${LIME}" stroke-width="6"/>
<rect x="3" y="3" width="94" height="94" rx="19" fill="url(#ivory)" stroke="#bdb39f" stroke-width="1.5"/>
<rect x="7" y="6" width="86" height="40" rx="16" fill="#fff" opacity=".35"/>${pips}</svg>`;
}

function dice(P, T, r) {
  const DIE = P.die || 116,
    GAP = Math.round(DIE * 0.22),
    ROW = DIE + GAP;
  const nRows = P.rows.length,
    cols = Math.max(...P.rows.map((x) => x.faces.length));
  const gridH = nRows * DIE + (nRows - 1) * GAP;
  const TOP = Math.round(430 + (550 - gridH) / 2);
  const labelW = P.labelW ?? 330;
  const LEFT = P.left ?? Math.max(64, Math.round((1080 - (cols * DIE + (cols - 1) * GAP + 18 + labelW)) / 2));
  const popAt = T.cold ? -0.15 : T.popAt;
  const pops = [];
  let k = 0;
  const grid = P.rows
    .map((row, i) => {
      const on = T.starts[row.line];
      const off = lineEnd(T, row.line);
      return row.faces
        .map((f, j) => {
          const at = popAt + 0.15 + k * 0.05;
          if (!T.cold) pops.push(at + 0.1);
          const html = `<div class="cell" data-rest="${f}" data-pop="${at.toFixed(3)}" data-hi="${on.toFixed(3)}" data-lo="${off.toFixed(3)}" style="left:${LEFT + j * (DIE + GAP)}px;top:${TOP + i * ROW}px">${dieSvg(f, k)}</div>`;
          k++;
          return html;
        })
        .join('');
    })
    .join('');
  const labelX = LEFT + cols * DIE + (cols - 1) * GAP + 18;
  const labels = P.rows
    .filter((row) => row.label)
    .map(
      (row) => `<div class="lab" data-hi="${T.starts[row.line].toFixed(3)}" data-lo="${lineEnd(T, row.line).toFixed(3)}" style="left:${labelX}px;top:${TOP + P.rows.indexOf(row) * ROW + DIE / 2}px">
<div class="arrow" data-grow="${T.starts[row.line].toFixed(3)}"><i></i><b></b></div>
<div class="write m" data-write="${(T.starts[row.line] + 0.3).toFixed(3)}" data-dur="0.8">${tex(row.label)}</div></div>`,
    )
    .join('');

  // simulation: tumble on landing, rest faces while explained, then live re-rolls during the question
  const pick = (odds) => {
    const sum = odds.reduce((a, b) => a + b, 0);
    let x = r() * sum;
    for (let f = 0; f < 6; f++) if ((x -= odds[f]) < 0) return f + 1;
    return 6;
  };
  const anyFace = () => 1 + Math.floor(r() * 6);
  const rest = P.rows.flatMap((row) => row.faces);
  const ev = [];
  const tumbleEnd = T.cold ? T.starts[P.popLine] + 0.3 : T.popAt + 1.35;
  for (let t = T.popAt + (T.cold ? 0 : 0.15); t < tumbleEnd; t += 0.09) ev.push({ t, faces: rest.map(anyFace), shake: 1 });
  ev.push({ t: tumbleEnd, faces: rest });
  const st = { n: 0, hits: 0 };
  const q0 = T.starts[P.simLine ?? T.starts.length - 2];
  const step = P.step || 0.62;
  for (let t = q0 + 0.2; t < simEnd(T) - 0.2; t += step) {
    ev.push({ t, faces: rest.map(anyFace), shake: 1 }, { t: t + 0.1, faces: rest.map(anyFace), shake: 1 });
    const faces = P.rows.flatMap((row) => row.faces.map(() => pick(row.odds || [1, 1, 1, 1, 1, 1])));
    const res = P.trial(faces, st);
    ev.push({ t: t + 0.2, faces, s: res });
  }
  const sfx = [];
  for (const [i, e] of ev.entries()) {
    if (e.shake) sfx.push([e.t, 1500 + (i % 5) * 160, 0.035, 70]);
    if (e.s?.hit) sfx.push([e.t, 1046.5, 0.07, 7]);
  }
  return {
    html: grid + labels,
    css: `.cell{position:absolute;width:${DIE}px;height:${DIE}px}
.die{width:100%;height:100%;transform:rotate(var(--r));filter:drop-shadow(0 6px 8px rgba(0,0,0,.55));overflow:visible}
.glow{opacity:0}
.lab{position:absolute;display:flex;align-items:center;gap:18px;transform:translateY(-50%)}
.lab.on .arrow i{background:${LIME}}
.lab.on .arrow b{border-left-color:${LIME}}
.arrow{position:relative;width:56px;height:20px;transform-origin:left center}
.arrow i{position:absolute;left:0;top:8px;width:42px;height:4px;background:${GREY};border-radius:2px}
.arrow b{position:absolute;right:0;top:0;border-left:18px solid ${GREY};border-top:10px solid transparent;border-bottom:10px solid transparent}`,
    js: `const EV=${JSON.stringify(ev.map((e) => ({ ...e, t: r3(e.t) })))};
const cells=$('.cell');
function scene(t){
  let e=null, s=null; for(const x of EV){ if(x.t<=t){ e=x; if(x.s) s=x.s; } else break; }
  cells.forEach((c,i)=>{ const f=e?e.faces[i]:+c.dataset.rest; for(const g of c.querySelectorAll('.f')) g.style.display=+g.dataset.f===f?'':'none';
    const j=e&&e.shake?(((i*37+Math.floor(t*30))%9)-4):0; const d=c.querySelector('.die'); d.style.translate=(j*2)+'px '+(-Math.abs(j)*2)+'px'; d.style.rotate=(j*3)+'deg'; });
  if(s) setSim(true, s.l, s.hit, s.ok||'', s.r); else setSim(false);
}`,
    sfx,
    pops,
    ticks: P.rows.map((row) => T.starts[row.line]),
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- ants walking the edges of a polygon
function ants(P, T, r) {
  const n = P.n;
  const cx = 540,
    cy = n === 3 ? 740 : 715,
    R = n === 3 ? 270 : 265;
  const a0 = n === 3 ? -90 : -135;
  const C = [...Array(n)].map((_, i) => {
    const a = ((a0 + (360 / n) * i) * Math.PI) / 180;
    return [r3(cx + R * Math.cos(a)), r3(cy + R * Math.sin(a))];
  });
  const D = 1.3; // one run
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, safe: 0 };
  for (let t = t0; t + D <= simEnd(T) + 0.3; t += D + 0.15) {
    const d = [...Array(n)].map(() => (r() < 0.5 ? 1 : -1));
    const crash = [];
    for (let i = 0; i < n; i++) {
      const j = (i + d[i] + n) % n;
      if ((j + d[j] + n) % n === i && i < j) crash.push([i, j]);
    }
    st.n++;
    if (!crash.length) st.safe++;
    runs.push({ t0: r3(t), d, crash, k: st.n, safe: st.safe });
  }
  const pops = T.cold ? [] : C.map((_, i) => T.popAt + 0.2 + i * 0.14);
  const sfx = [];
  for (const run of runs) {
    for (let u = 0.3; u < 0.95; u += 0.11) sfx.push([run.t0 + u, 2300, 0.018, 60]);
    if (run.crash.length) sfx.push([run.t0 + 0.65, 140, 0.16, 9], [run.t0 + 0.65, 90, 0.1, 7]);
    else sfx.push([run.t0 + 1.0, 1046.5, 0.08, 6], [run.t0 + 1.08, 1318.5, 0.06, 6]);
  }
  const ant = (i) => `<g class="ant" id="ant${i}"><g class="legs">
<path d="M-4 0 L-12 -15 M-4 0 L-12 15 M2 0 L2 -17 M2 0 L2 17 M6 0 L15 -14 M6 0 L15 14" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"/></g>
<ellipse cx="-17" cy="0" rx="14" ry="10.5" fill="currentColor"/><ellipse cx="0" cy="0" rx="8.5" ry="6.5" fill="currentColor"/><circle cx="14" cy="0" r="7.5" fill="currentColor"/>
<path d="M18 -4 Q26 -12 30 -10 M18 4 Q26 12 30 10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
  const chev = (i) => `<path class="chev" id="chev${i}" d="M0 -20 L30 0 L0 20 Z" fill="${LIME}"/>`;
  const edges = C.map((p, i) => {
    const q = C[(i + 1) % n];
    return `<line class="edge" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
  }).join('');
  const corners = C.map((p) => `<circle class="corner" cx="${p[0]}" cy="${p[1]}" r="12"/>`).join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="ants" viewBox="0 0 1080 1920" width="1080" height="1920">${edges}${corners}
<g id="bursts"></g>${C.map((_, i) => chev(i)).join('')}${C.map((_, i) => ant(i)).join('')}</svg>`,
    css: `.ants{position:absolute;left:0;top:0;overflow:visible}
.edge{stroke:#5a5a5a;stroke-width:7;stroke-linecap:round}
.corner{fill:#2a2a2a;stroke:#7a7a7a;stroke-width:3}
.ant{color:#f2f2f2}
.ant.hit{color:${LIME}}
.ant.bad{color:${RED}}
.burst{fill:none;stroke:${RED};stroke-width:6}`,
    js: `const C=${JSON.stringify(C)}, RUNS=${JSON.stringify(runs)}, N=${n}, D=${D}, POP=${popAt.toFixed(3)};
const antEls=[...Array(N)].map((_,i)=>document.getElementById('ant'+i)), chevs=[...Array(N)].map((_,i)=>document.getElementById('chev'+i));
const bursts=document.getElementById('bursts'), edgeEls=$('.edge');
const ang=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
function scene(t){
  const draw=cl((t-POP)/0.6); edgeEls.forEach(e=>{e.style.strokeDasharray='600';e.style.strokeDashoffset=(600*(1-draw)).toFixed(1);});
  let run=null, done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+0.95) done=x; }
  if(run && t>run.t0+D) run=null;
  const u = run ? t-run.t0 : 0, p = cl((u-0.3)/0.65);
  let html='';
  for(let i=0;i<N;i++){
    const d = run ? run.d[i] : 1, j=(i+d+N)%N, crashing = run && run.crash.some(c=>c.includes(i));
    const pe = crashing ? Math.min(p,0.5) : p;
    const x=C[i][0]+(C[j][0]-C[i][0])*pe, y=C[i][1]+(C[j][1]-C[i][1])*pe;
    const a=ang(C[i],C[j]);
    const pop = POP<0 ? 1 : back((t-POP-0.2-i*0.14)/0.35);
    const g=antEls[i]; g.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+a.toFixed(1)+') scale('+(1.75*Math.max(0,pop)).toFixed(3)+')');
    g.style.opacity = POP<0 ? 1 : cl((t-POP-0.2-i*0.14)/0.15);
    const moving = run && p>0 && p<1 && !(crashing && p>=0.5);
    g.querySelector('.legs').setAttribute('transform', moving ? 'scale(1 '+(1+0.25*Math.sin(t*38+i)).toFixed(3)+')' : '');
    g.classList.toggle('bad', !!(crashing && p>=0.5)); g.classList.toggle('hit', !!(run && !run.crash.length && p>=1));
    const ch=chevs[i]; const show = run && u>0.02 && u<0.42;
    ch.style.opacity = show ? cl((u-0.02)/0.1) : 0;
    const cxp=C[i][0]+Math.cos(a*Math.PI/180)*82, cyp=C[i][1]+Math.sin(a*Math.PI/180)*82;
    ch.setAttribute('transform','translate('+cxp.toFixed(1)+' '+cyp.toFixed(1)+') rotate('+a.toFixed(1)+')');
  }
  if(run && p>=0.5) for(const [i,j] of run.crash){ const mx=(C[i][0]+C[j][0])/2, my=(C[i][1]+C[j][1])/2, g=cl((p-0.5)/0.25);
    html+='<circle class="burst" cx="'+mx+'" cy="'+my+'" r="'+(18+g*38).toFixed(1)+'" opacity="'+(1-g*0.5).toFixed(2)+'"/>'; }
  bursts.innerHTML=html;
  if(done) setSim(true, done.crash.length?'<b class="bad">Collision</b>':'<b class="hit">No collision</b>', !done.crash.length, '', 'safe in '+done.safe+' of '+done.k+' runs'); else setSim(false);
}`,
    sfx,
    pops,
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a stick broken at two random points
function stick(P, T, r) {
  const X0 = 140,
    L = 800,
    Y = 500,
    TH = 30;
  const D = 1.75;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, ok: 0 };
  for (let t = t0; t + D <= simEnd(T) + 0.35; t += D + 0.12) {
    const u = [r(), r()].sort((a, b) => a - b);
    const parts = [u[0], u[1] - u[0], 1 - u[1]];
    const ok = Math.max(...parts) < 0.5;
    st.n++;
    if (ok) st.ok++;
    runs.push({ t0: r3(t), u: u.map(r3), parts: parts.map(r3), ok, k: st.n, okc: st.ok });
  }
  const COLS = ['#f4f4f4', '#8fb8ff', '#ffb86b'];
  const sfx = [];
  for (const run of runs) {
    sfx.push([run.t0 + 0.08, 2600, 0.05, 40], [run.t0 + 0.16, 2400, 0.05, 40]);
    if (run.ok) sfx.push([run.t0 + 0.95, 1046.5, 0.08, 6], [run.t0 + 1.03, 1318.5, 0.06, 6]);
    else sfx.push([run.t0 + 0.95, 160, 0.12, 9]);
  }
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<div class="stk" id="whole" style="left:${X0}px;top:${Y}px;width:${L}px"></div>
${COLS.map((c, i) => `<div class="stk part" id="pt${i}" style="background:${c}"></div>`).join('')}
<div class="cut" id="cut0"></div><div class="cut" id="cut1"></div>
<div class="half" id="half" style="left:${X0 + L / 2}px"></div>
<svg class="tri" viewBox="0 0 1080 1920" width="1080" height="1920"><g id="tri"></g></svg>`,
    css: `.stk{position:absolute;height:${TH}px;border-radius:${TH / 2}px;background:linear-gradient(#f7f1e3,#d8cdb4);box-shadow:0 4px 10px rgba(0,0,0,.5)}
.part{opacity:0}
.part.bad{outline:5px solid ${RED};outline-offset:3px}
.cut{position:absolute;width:6px;height:70px;background:${RED};border-radius:3px;opacity:0}
.half{position:absolute;top:${Y - 30}px;height:250px;border-left:4px dashed #777;opacity:0}
.tri{position:absolute;left:0;top:0;overflow:visible}`,
    js: `const RUNS=${JSON.stringify(runs)}, X0=${X0}, L=${L}, Y=${Y}, TH=${TH}, D=${D}, POP=${popAt.toFixed(3)}, COLS=${JSON.stringify(COLS)};
const whole=document.getElementById('whole'), pts=[0,1,2].map(i=>document.getElementById('pt'+i)), cuts=[0,1].map(i=>document.getElementById('cut'+i)), half=document.getElementById('half'), tri=document.getElementById('tri');
function scene(t){
  const pp = POP<0 ? 1 : back((t-POP-0.15)/0.4);
  whole.style.transform='scaleX('+Math.max(0,pp).toFixed(3)+')'; whole.style.opacity = POP<0 ? 1 : cl((t-POP-0.15)/0.15);
  let run=null, done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+0.95) done=x; }
  if(run && t>run.t0+D) run=null;
  if(!run){ whole.style.visibility=''; pts.forEach(p=>p.style.opacity=0); cuts.forEach(c=>c.style.opacity=0); half.style.opacity=0; tri.innerHTML=''; }
  else {
    const u=t-run.t0, drop=cl(u/0.2), split=ease((u-0.28)/0.32);
    cuts.forEach((c,i)=>{ c.style.left=(X0+run.u[i]*L-3)+'px'; c.style.top=(Y-20-(1-drop)*60)+'px'; c.style.opacity = u<0.3 ? drop : 1-cl((u-0.3)/0.15); });
    whole.style.visibility = u<0.28 ? '' : 'hidden';
    let x=0; const longest=run.parts.indexOf(Math.max(...run.parts));
    run.parts.forEach((w,i)=>{ const p=pts[i]; const fromX=X0+x*L, toX=X0, toY=Y+i*72-0;
      p.style.left=(fromX+(toX-fromX)*split)+'px'; p.style.top=(Y+(toY-Y)*split)+'px'; p.style.width=(w*L)+'px'; p.style.opacity = u<0.28?0:1;
      p.classList.toggle('bad', !run.ok && u>0.9 && i===longest); x+=w; });
    half.style.opacity = cl((u-0.62)/0.2);
    if(run.ok && u>0.85){ const s=0.55*L, a=run.parts[0]*s, b=run.parts[1]*s, c=run.parts[2]*s;
      const ax=(c*c+b*b-a*a)/(2*c), h=Math.sqrt(Math.max(0,b*b-ax*ax)), ox=540-c/2, oy=960, g=cl((u-0.85)/0.3);
      const A=[ox,oy], B=[ox+c,oy], P3=[ox+ax,oy-h];
      const seg=(p,q,col)=>'<line x1="'+p[0].toFixed(1)+'" y1="'+p[1].toFixed(1)+'" x2="'+(p[0]+(q[0]-p[0])*g).toFixed(1)+'" y2="'+(p[1]+(q[1]-p[1])*g).toFixed(1)+'" stroke="'+col+'" stroke-width="12" stroke-linecap="round"/>';
      tri.innerHTML=seg(A,B,COLS[2])+seg(A,P3,COLS[1])+seg(B,P3,COLS[0]);
    } else if(!run.ok && u>0.85){ const g=cl((u-0.85)/0.2); tri.innerHTML='<text x="540" y="900" text-anchor="middle" font-family="Segoe UI,system-ui,sans-serif" font-size="46" font-weight="700" fill="${RED}" opacity="'+g.toFixed(2)+'">too long</text>'; }
    else tri.innerHTML='';
  }
  if(done) setSim(true, done.ok?'<b class="hit">Triangle</b>':'<b class="bad">No triangle</b>', done.ok, '', done.okc+' of '+done.k+' breaks'); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : [T.popAt + 0.2],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- coin flips until a pattern appears
function coins(P, T, r) {
  const PER = 8,
    SZ = 104,
    GAP = 16,
    X0 = Math.round((1080 - (PER * SZ + (PER - 1) * GAP)) / 2),
    Y0 = 500;
  const FLIP = 0.24,
    HOLD = 0.75;
  const t0 = simStart(P, T);
  const tries = [];
  const st = { lens: [], maxLen: 0 };
  let t = t0;
  const pat = P.pattern; // e.g. 'HH'
  while (t < simEnd(T) - 0.6) {
    const seq = [];
    while (!seq.join('').endsWith(pat)) seq.push(r() < 0.5 ? 'H' : 'T');
    const end = t + seq.length * FLIP;
    if (end + 0.2 > simEnd(T)) break;
    st.lens.push(seq.length);
    st.maxLen = Math.max(st.maxLen, seq.length);
    tries.push({ t0: r3(t), seq: seq.join(''), k: st.lens.length, lens: [...st.lens] });
    t = end + HOLD;
  }
  const sfx = [];
  for (const tr of tries) {
    for (let i = 0; i < tr.seq.length; i++) sfx.push([tr.t0 + i * FLIP + 0.12, tr.seq[i] === 'H' ? 1900 : 1500, 0.04, 30]);
    sfx.push([tr.t0 + tr.seq.length * FLIP, 1046.5, 0.08, 6], [tr.t0 + tr.seq.length * FLIP + 0.08, 1318.5, 0.06, 6]);
  }
  const popAt = T.cold ? -1 : T.popAt;
  const slot = (i) => `<div class="coin" id="cn${i}" style="left:${X0 + (i % PER) * (SZ + GAP)}px;top:${Y0 + Math.floor(i / PER) * (SZ + 24)}px"><span></span></div>`;
  return {
    html: `<div class="big" id="big"><span>H</span></div>${[...Array(PER * 3)].map((_, i) => slot(i)).join('')}`,
    css: `.coin,.big{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',system-ui,sans-serif;font-weight:800;opacity:0;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 6px 12px rgba(0,0,0,.5)}
.coin{width:${SZ}px;height:${SZ}px;font-size:52px}
.big{left:${540 - 120}px;top:${520}px;width:240px;height:240px;font-size:120px}
.H{background:radial-gradient(circle at 35% 30%,#fbe7a6,#d9a93c);color:#4a3508}
.T{background:radial-gradient(circle at 35% 30%,#eef1f5,#9aa3ae);color:#22262b}
.coin.win{outline:6px solid ${LIME};outline-offset:4px}`,
    js: `const TRIES=${JSON.stringify(tries)}, FLIP=${FLIP}, HOLD=${HOLD}, POP=${popAt.toFixed(3)}, T0=${t0.toFixed(3)}, PAT=${JSON.stringify(pat)};
const slots=$('.coin'), big=document.getElementById('big');
function scene(t){
  const pre = t < T0;
  big.style.opacity = pre ? (POP<0?1:cl((t-POP-0.15)/0.15)) : 0;
  if(pre){ const sp=Math.cos(t*9); const face=sp>=0?'H':'T'; big.className='big '+face; big.querySelector('span').textContent=face;
    big.style.transform='scaleX('+Math.max(0.06,Math.abs(sp)).toFixed(3)+') scale('+(POP<0?1:Math.max(0,back((t-POP-0.15)/0.4))).toFixed(3)+')'; }
  let tr=null, done=null; for(const x of TRIES){ if(t>=x.t0) tr=x; if(t>=x.t0+x.seq.length*FLIP) done=x; }
  slots.forEach(s=>{s.style.opacity=0; s.classList.remove('win');});
  if(tr && t < tr.t0+tr.seq.length*FLIP+HOLD-0.05){
    const shown=Math.min(tr.seq.length, Math.floor((t-tr.t0)/FLIP)+1);
    for(let i=0;i<shown;i++){ const s=slots[i]; if(!s) break; const c=tr.seq[i]; const ft=cl((t-tr.t0-i*FLIP)/0.18);
      s.className='coin '+c; s.querySelector('span').textContent=c; s.style.opacity=1; s.style.transform='scaleY('+Math.max(0.08,ft).toFixed(3)+')';
      if(done===tr && i>=tr.seq.length-PAT.length) s.classList.add('win'); }
  }
  if(done) setSim(true, PAT.split('').join(' ')+' after <b class="hit">'+done.seq.length+'</b> flips', true, '', 'tries so far: '+done.lens.join(', ')); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : [T.popAt + 0.2],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}


// ---------------------------------------------------------------- people boarding a plane (lost boarding pass)
// White pictogram people (the reference look, owner 2026-12-12) queue under a row of seats, then board one by
// one; person 1 sits anywhere, the rest take their own seat or a random free one. Runs repeat live.
export const PERSON = (cls = '', id = '') =>
  `<g class="person ${cls}"${id ? ` id="${id}"` : ''}><circle cx="0" cy="-62" r="17"/><rect x="-22" y="-40" width="44" height="54" rx="14"/>
<rect x="-36" y="-38" width="12" height="46" rx="6"/><rect x="24" y="-38" width="12" height="46" rx="6"/>
<rect x="-19" y="8" width="16" height="56" rx="7"/><rect x="3" y="8" width="16" height="56" rx="7"/></g>`;
function plane(P, T, r) {
  const n = P.n || 8;
  const SW = 96, GAP = 22, L = Math.round((1080 - (n * SW + (n - 1) * GAP)) / 2);
  const X = [...Array(n)].map((_, i) => L + SW / 2 + i * (SW + GAP));
  const SY = 560, QY = 860; // seated figure centre, queue figure centre
  const STEP = 0.24, HOLD = 0.75;
  const D = n * STEP + HOLD;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, hits: 0, chain: 0 };
  for (let t = t0; t + n * STEP + 0.3 <= simEnd(T) + 0.25; t += D + 0.2) {
    const free = new Set(X.map((_, i) => i));
    const seat = [], rand = [];
    for (let k = 0; k < n; k++) {
      let s;
      if (k > 0 && free.has(k)) s = k;
      else {
        const f = [...free];
        s = f[Math.floor(r() * f.length)];
        rand.push(k);
      }
      free.delete(s);
      seat.push(s);
    }
    const hit = seat[n - 1] === n - 1;
    st.n++;
    if (hit) st.hits++;
    if (rand.length > 2) st.chain++;
    if (st.n === 1) st.first = seat[0];
    runs.push({ t0: r3(t), seat, rand, hit, k: st.n, h: st.hits });
  }
  const pops = T.cold ? [] : X.map((_, i) => T.popAt + 0.25 + i * 0.07);
  const sfx = [];
  for (const run of runs) {
    for (let k = 0; k < n; k++) sfx.push([run.t0 + k * STEP + 0.18, run.rand.includes(k) ? 520 : 880, 0.035, 30]);
    const e = run.t0 + n * STEP;
    if (run.hit) sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
    else sfx.push([e, 160, 0.12, 9]);
  }
  const seats = X.map((x, i) => `<g class="seat" transform="translate(${x} ${SY})"><rect x="-${SW / 2}" y="-70" width="${SW}" height="118" rx="18"/><rect class="back" x="-${SW / 2 - 8}" y="-62" width="${SW - 16}" height="22" rx="8"/><text y="98">${i + 1}</text></g>`).join('');
  const people = X.map((_, i) => PERSON('', 'p' + i)).join('');
  const tags = X.map((x, i) => `<text class="tk${i === 0 ? ' lost' : ''}" id="tk${i}" x="${x}" y="${QY + 112}">${i === 0 ? '?' : '#' + (i + 1)}</text>`).join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="plane" viewBox="0 0 1080 1920" width="1080" height="1920">
<rect class="cabin" x="${L - 30}" y="${SY - 100}" width="${n * SW + (n - 1) * GAP + 60}" height="190" rx="40"/>${seats}${tags}${people}</svg>`,
    css: `.plane{position:absolute;left:0;top:0;overflow:visible}
.cabin{fill:#111;stroke:#3a3a3a;stroke-width:4}
.seat rect{fill:#262626;stroke:#6a6a6a;stroke-width:3}
.seat rect.back{fill:#333;stroke:none}
.seat text{fill:#9a9a9a;font:600 34px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.person{fill:#f4f4f4}
.person.rand{fill:#f0a640}
.person.hit{fill:${LIME}}
.person.bad{fill:${RED}}
.tk{fill:#bdbdbd;font:600 34px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.tk.lost{fill:#f0a640;font-size:44px}
.note{fill:#7a7a7a;font:500 28px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}`,
    js: `const X=${JSON.stringify(X)}, RUNS=${JSON.stringify(runs)}, N=${n}, STEP=${STEP}, D=${D}, SY=${SY}, QY=${QY}, POP=${popAt.toFixed(3)};
const ppl=[...Array(N)].map((_,i)=>document.getElementById('p'+i)), tks=[...Array(N)].map((_,i)=>document.getElementById('tk'+i));
function scene(t){
  let run=null, done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+N*STEP) done=x; }
  if(run && t>run.t0+D) run=null;
  for(let i=0;i<N;i++){
    const pop = POP<0 ? 1 : back((t-POP-0.25-i*0.07)/0.35);
    let x=X[i], y=QY, sc=1, cls='';
    if(run){ const u=(t-run.t0-i*STEP)/STEP; const p=ease(u); const s=run.seat[i];
      if(u>0){ x=X[i]+(X[s]-X[i])*p; y=QY+(SY-QY)*p; sc=1-0.32*p - (u<1?0.06*Math.sin(Math.PI*u):0);
        cls = run.rand.includes(i) ? 'rand' : '';
        if(i===N-1 && u>=1) cls = run.hit ? 'hit' : 'bad'; } }
    const g=ppl[i]; g.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+(sc*Math.max(0,pop)).toFixed(3)+')');
    g.style.opacity = POP<0 ? 1 : cl((t-POP-0.25-i*0.07)/0.15);
    g.setAttribute('class','person '+cls);
    tks[i].style.opacity = (POP<0 ? 1 : cl((t-POP-0.6-i*0.07)/0.2)) * (run && t>run.t0+i*STEP ? 0.25 : 1);
  }
  if(done) setSim(true, 'Last: '+(done.hit?'<b class="hit">own seat</b>':'<b class="bad">wrong seat</b>'), done.hit, '', done.h+' of '+done.k+' runs'); else setSim(false);
}`,
    sfx,
    pops,
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a ticket queue and a till with no change
// Twenty people in two rows, ten holding a $5 note and ten a $10, shuffled each run. A five goes into the
// till; a ten takes one out as change. An empty till when a ten steps up stops the run.
function queue(P, T, r) {
  const n = P.n || 20,
    per = n / 2;
  const SP = 92,
    L = Math.round(540 - ((per - 1) * SP) / 2);
  const ROWY = [640, 820];
  const at = (i) => [L + (i % per) * SP, ROWY[Math.floor(i / per)]];
  const STEP = 0.2,
    HOLD = 0.8;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, ok: 0, stops: [] };
  let t = t0;
  while (true) {
    const q = [...Array(per).fill(5), ...Array(per).fill(10)];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [q[i], q[j]] = [q[j], q[i]];
    }
    let till = 0,
      stop = -1;
    const lv = [0];
    for (let i = 0; i < n; i++) {
      if (q[i] === 5) till++;
      else if (till === 0) {
        stop = i;
        break;
      } else till--;
      lv.push(till);
    }
    const served = stop < 0 ? n : stop + 1;
    if (t + served * STEP + 0.3 > simEnd(T) + 0.2) break;
    st.n++;
    if (stop < 0) st.ok++;
    st.stops.push(stop);
    runs.push({ t0: r3(t), q, stop, lv, k: st.n, ok: st.ok });
    t += served * STEP + HOLD;
  }
  const sfx = [];
  for (const run of runs) {
    const served = run.stop < 0 ? n : run.stop + 1;
    for (let i = 0; i < served - (run.stop < 0 ? 0 : 1); i++) sfx.push([run.t0 + i * STEP + 0.1, run.q[i] === 5 ? 1400 : 1000, 0.035, 35]);
    const e = run.t0 + served * STEP;
    if (run.stop < 0) sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
    else sfx.push([e - STEP + 0.1, 160, 0.12, 9]);
  }
  const pops = T.cold ? [] : [...Array(n)].map((_, i) => T.popAt + 0.2 + i * 0.03);
  const people = [...Array(n)].map((_, i) => PERSON('', 'q' + i)).join('');
  const tags = [...Array(n)].map((_, i) => `<text class="qt" id="qt${i}" x="${at(i)[0]}" y="${at(i)[1] + 82}"></text>`).join('');
  const NOTE = 46,
    NG = 10,
    NX = 540 - (per * NOTE + (per - 1) * NG) / 2 + 60;
  const notes = [...Array(per)].map((_, i) => `<rect class="note" id="nt${i}" x="${NX + i * (NOTE + NG)}" y="430" width="${NOTE}" height="70" rx="7"/>`).join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="queue" viewBox="0 0 1080 1920" width="1080" height="1920">
<text class="tl" x="${NX - 28}" y="478">till</text><rect class="tillbox" x="${NX - 12}" y="418" width="${per * NOTE + (per - 1) * NG + 24}" height="94" rx="14"/>${notes}
${people}${tags}<polyline id="lvl" class="lvl" points=""/><line class="zero" x1="${L - 30}" y1="960" x2="${L + (per - 1) * SP + 30}" y2="960"/></svg>`,
    css: `.queue{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}
.person.done{fill:#6d6d6d}
.person.cur{fill:#fff}
.person.hit{fill:${LIME}}
.person.bad{fill:${RED}}
.qt{fill:#d8d8d8;font:700 28px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.qt.ten{fill:#f0a640}
.tillbox{fill:none;stroke:#555;stroke-width:3}
.tl{fill:#9a9a9a;font:600 32px 'Segoe UI',system-ui,sans-serif;text-anchor:end}
.note{fill:#6fae55;stroke:#cfe8c4;stroke-width:2;opacity:0}
.lvl{fill:none;stroke:${LIME};stroke-width:5;stroke-linejoin:round;stroke-linecap:round}
.zero{stroke:#555;stroke-width:3;stroke-dasharray:10 10}`,
    js: `const RUNS=${JSON.stringify(runs)}, N=${n}, PER=${per}, SP=${SP}, L=${L}, ROWY=${JSON.stringify(ROWY)}, STEP=${STEP}, HOLD=${HOLD}, POP=${popAt.toFixed(3)};
const qp=[...Array(N)].map((_,i)=>document.getElementById('q'+i)), qt=[...Array(N)].map((_,i)=>document.getElementById('qt'+i));
const nts=[...Array(PER)].map((_,i)=>document.getElementById('nt'+i)), lvl=document.getElementById('lvl');
const at=(i)=>[L+(i%PER)*SP, ROWY[Math.floor(i/PER)]];
function scene(t){
  let run=RUNS[0], done=null; for(const x of RUNS){ if(t>=x.t0) run=x; const sv=x.stop<0?N:x.stop+1; if(t>=x.t0+sv*STEP) done=x; }
  const u=t-run.t0, served=run.stop<0?N:run.stop+1;
  const k = u<0 ? -1 : Math.min(served-1, Math.floor(u/STEP));
  const fin = u >= served*STEP;
  for(let i=0;i<N;i++){
    const pop = POP<0 ? 1 : back((t-POP-0.2-i*0.03)/0.35);
    const [x,y]=at(i); let cls='', sc=0.62, dy=0;
    if(i<k || (i===k && fin)){ cls='done'; if(fin && run.stop<0) cls='hit'; if(i===run.stop) cls='bad'; }
    if(i===k && !fin){ cls = i===run.stop ? 'bad' : 'cur'; sc=0.7; dy=-8; }
    if(fin && i===run.stop) { cls='bad'; sc=0.7; }
    const g=qp[i]; g.setAttribute('transform','translate('+x+' '+(y+dy)+') scale('+(sc*Math.max(0,pop)).toFixed(3)+')');
    g.style.opacity = POP<0 ? 1 : cl((t-POP-0.2-i*0.03)/0.15);
    g.setAttribute('class','person '+cls);
    const v = run.q[i]; qt[i].textContent='$'+v; qt[i].setAttribute('class','qt'+(v===10?' ten':''));
    qt[i].style.opacity = (POP<0 ? 1 : cl((t-POP-0.6)/0.3)) * (i<k||(i===k&&fin) ? (i===run.stop?1:0.35) : 1);
  }
  const till = k<0 ? 0 : run.lv[Math.min(k+1, run.lv.length-1)];
  nts.forEach((e,i)=>{ e.style.opacity = i<till ? 1 : 0; });
  const pts=[]; const m = k<0 ? 0 : Math.min(k+1, run.lv.length-1);
  for(let i=0;i<=m;i++){ const x=L-30+i*((PER-1)*SP+60)/N, y=960-Math.min(run.lv[i],6)*13; pts.push(x.toFixed(1)+','+y.toFixed(1)); }
  if(run.stop>=0 && k===run.stop){ const x=L-30+(run.stop+1)*((PER-1)*SP+60)/N; pts.push(x.toFixed(1)+','+(960+13).toFixed(1)); }
  lvl.setAttribute('points', u<0 ? '' : pts.join(' ')); lvl.style.stroke = run.stop>=0 && k===run.stop ? '${RED}' : '${LIME}';
  if(done) setSim(true, done.stop<0 ? '<b class="hit">Everyone served</b>' : 'Stuck at person <b class="bad">'+(done.stop+1)+'</b>', done.stop<0, '', 'no waiting: '+done.ok+' of '+done.k+' queues'); else setSim(false);
}`,
    sfx,
    pops,
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a frog hopping round a ring of lily pads
// The frog starts on pad 1 and hops to a random neighbour; pads it has visited turn lime. The run ends when
// the last unvisited pad is reached (red ring), then the pond resets.
function pond(P, T, r) {
  const n = P.n || 12;
  const cx = 540,
    cy = 690,
    R = 215;
  const C = [...Array(n)].map((_, i) => {
    const a = ((-90 + (360 / n) * i) * Math.PI) / 180;
    return [r3(cx + R * Math.cos(a)), r3(cy + R * Math.sin(a))];
  });
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, lasts: [], hops: [] };
  let t = t0;
  while (true) {
    const hop = st.n === 0 ? P.hop || 0.11 : P.fastHop || 0.075;
    const path = [0];
    const seen = new Set([0]);
    while (seen.size < n) {
      const p = path.at(-1);
      const q = (p + (r() < 0.5 ? 1 : n - 1)) % n;
      path.push(q);
      seen.add(q);
    }
    const end = t + (path.length - 1) * hop;
    if (end + 0.3 > simEnd(T) + 0.2) break;
    st.n++;
    st.lasts.push(path.at(-1));
    st.hops.push(path.length - 1);
    runs.push({ t0: r3(t), hop, path, last: path.at(-1), k: st.n, lasts: [...st.lasts] });
    t = end + 0.9;
  }
  const sfx = [];
  for (const run of runs) {
    run.path.slice(1).forEach((_, i) => {
      if (i % (run.hop > 0.09 ? 2 : 4) === 0) sfx.push([run.t0 + (i + 1) * run.hop, 1700 + (i % 3) * 140, 0.025, 45]);
    });
    const e = run.t0 + (run.path.length - 1) * run.hop;
    sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
  }
  const pads = C.map((p, i) => `<g class="pad" id="pd${i}" transform="translate(${p[0]} ${p[1]})"><path d="M0 0 L38 -14 A40 40 0 1 0 38 14 Z" transform="rotate(${(-90 + (360 / n) * i + 180).toFixed(1)})"/></g>`).join('');
  const labels = C.map((p, i) => {
    const a = ((-90 + (360 / n) * i) * Math.PI) / 180;
    return `<text class="pn" x="${r3(cx + (R - 72) * Math.cos(a))}" y="${r3(cy + (R - 72) * Math.sin(a) + 11)}">${i + 1}</text>`;
  }).join('');
  const frog = `<g id="frog"><g class="frog">
<path d="M-14 8 Q-34 14 -36 34 M14 8 Q34 14 36 34 M-12 -10 Q-30 -16 -32 -30 M12 -10 Q30 -16 32 -30" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/>
<ellipse cx="0" cy="4" rx="19" ry="23" fill="currentColor"/><ellipse cx="0" cy="-18" rx="16" ry="12" fill="currentColor"/>
<circle cx="-9" cy="-26" r="6.5" fill="currentColor"/><circle cx="9" cy="-26" r="6.5" fill="currentColor"/>
<circle cx="-9" cy="-27" r="2.6" fill="#111"/><circle cx="9" cy="-27" r="2.6" fill="#111"/></g></g>`;
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="pond" viewBox="0 0 1080 1920" width="1080" height="1920"><circle class="water" cx="${cx}" cy="${cy}" r="${R + 40}"/>
${pads}${labels}<circle id="ring" class="ring" r="58" cx="0" cy="0"/>${frog}</svg>`,
    css: `.pond{position:absolute;left:0;top:0;overflow:visible}
.water{fill:#0b1a24;stroke:#1d3646;stroke-width:3}
.pad path{fill:#1f2a1f;stroke:#6a7a6a;stroke-width:3}
.pad.v path{fill:#4f7a1a;stroke:${LIME}}
.pn{fill:#8a8a8a;font:600 30px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.pn.start{fill:#fff}
.ring{fill:none;stroke:${RED};stroke-width:8;opacity:0}
.frog{color:#f4f4f4}`,
    js: `const C=${JSON.stringify(C)}, RUNS=${JSON.stringify(runs)}, N=${n}, CX=${cx}, CY=${cy}, R=${R}, POP=${popAt.toFixed(3)};
const pds=[...Array(N)].map((_,i)=>document.getElementById('pd'+i)), frog=document.getElementById('frog'), ring=document.getElementById('ring'), pns=$('.pn');
pns[0].classList.add('start');
function scene(t){
  let run=RUNS[0], done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+(x.path.length-1)*x.hop) done=x; }
  const u=t-run.t0, H=run.path.length-1;
  const s = u<0 ? 0 : Math.min(H, u/run.hop), k=Math.floor(s), f=s-k;
  const fin = s>=H;
  const seen=new Set(); for(let i=0;i<=Math.min(H,k);i++) seen.add(run.path[i]);
  for(let i=0;i<N;i++){ const pop = POP<0 ? 1 : back((t-POP-0.2-i*0.04)/0.35);
    pds[i].setAttribute('transform','translate('+C[i][0]+' '+C[i][1]+') scale('+Math.max(0,pop).toFixed(3)+')');
    pds[i].classList.toggle('v', seen.has(i)); }
  const a = run.path[Math.min(k,H)], b = run.path[Math.min(k+1,H)];
  let ang0=-90+360/N*a, ang1=-90+360/N*b; if(ang1-ang0>180) ang1-=360; if(ang0-ang1>180) ang1+=360;
  const g = fin ? 0 : ease(f), ang=(ang0+(ang1-ang0)*g)*Math.PI/180;
  const x=CX+R*Math.cos(ang), y=CY+R*Math.sin(ang), lift = fin ? 0 : Math.sin(Math.PI*f);
  const dir = ang1>=ang0 ? 1 : -1;
  const fp = POP<0 ? 1 : back((t-POP-0.75)/0.35);
  frog.setAttribute('transform','translate('+x.toFixed(1)+' '+(y-lift*18).toFixed(1)+') rotate('+(ang*180/Math.PI+90+(dir>0?90:-90)).toFixed(1)+') scale('+((1.05+lift*0.35)*Math.max(0,fp)).toFixed(3)+')');
  frog.style.opacity = POP<0 ? 1 : cl((t-POP-0.75)/0.15);
  if(fin && u < H*run.hop+0.85){ ring.setAttribute('cx',C[run.last][0]); ring.setAttribute('cy',C[run.last][1]); ring.style.opacity=cl((u-H*run.hop)/0.12); } else ring.style.opacity=0;
  if(done) setSim(true, 'Last pad: <b class="bad">'+(done.last+1)+'</b>', false, '', 'last pads so far: '+done.lasts.map(x=>x+1).join(', ')); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : C.map((_, i) => T.popAt + 0.2 + i * 0.04),
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

export const SCENES = { dice, ants, stick, coins, plane, queue, pond };
export { esc };
