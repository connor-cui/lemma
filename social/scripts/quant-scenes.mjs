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
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};
function dieSvg(n, k) {
  const pips = [1, 2, 3, 4, 5, 6]
    .map(
      (f) =>
        `<g class="f" data-f="${f}"${f === n ? '' : ' style="display:none"'}>${PIPS[f].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.2" fill="url(#pip)"/>`).join('')}</g>`,
    )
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
      (
        row,
      ) => `<div class="lab" data-hi="${T.starts[row.line].toFixed(3)}" data-lo="${lineEnd(T, row.line).toFixed(3)}" style="left:${labelX}px;top:${TOP + P.rows.indexOf(row) * ROW + DIE / 2}px">
<div class="arrow" data-grow="${T.starts[row.line].toFixed(3)}"><i></i><b></b></div>
<div class="write m" data-write="${(T.starts[row.line] + 0.3).toFixed(3)}" data-dur="0.8">${tex(row.label)}</div></div>`,
    )
    .join('');

  // simulation: tumble on landing, rest faces while explained, then live re-rolls during the question
  const pick = (odds) => {
    const sum = odds.reduce((a, b) => a + b, 0);
    let x = r() * sum;
    for (let f = 0; f < 6; f++) {
      x -= odds[f];
      if (x < 0) return f + 1;
    }
    return 6;
  };
  const anyFace = () => 1 + Math.floor(r() * 6);
  const rest = P.rows.flatMap((row) => row.faces);
  const ev = [];
  const tumbleEnd = T.cold ? T.starts[P.popLine] + 0.3 : T.popAt + 1.35;
  for (let t = T.popAt + (T.cold ? 0 : 0.15); t < tumbleEnd; t += 0.09)
    ev.push({ t, faces: rest.map(anyFace), shake: 1 });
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
    for (let i = 0; i < tr.seq.length; i++)
      sfx.push([tr.t0 + i * FLIP + 0.12, tr.seq[i] === 'H' ? 1900 : 1500, 0.04, 30]);
    sfx.push(
      [tr.t0 + tr.seq.length * FLIP, 1046.5, 0.08, 6],
      [tr.t0 + tr.seq.length * FLIP + 0.08, 1318.5, 0.06, 6],
    );
  }
  const popAt = T.cold ? -1 : T.popAt;
  const slot = (i) =>
    `<div class="coin" id="cn${i}" style="left:${X0 + (i % PER) * (SZ + GAP)}px;top:${Y0 + Math.floor(i / PER) * (SZ + 24)}px"><span></span></div>`;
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
  const SW = 96,
    GAP = 22,
    L = Math.round((1080 - (n * SW + (n - 1) * GAP)) / 2);
  const X = [...Array(n)].map((_, i) => L + SW / 2 + i * (SW + GAP));
  const SY = 560,
    QY = 860; // seated figure centre, queue figure centre
  const STEP = 0.24,
    HOLD = 0.75;
  const D = n * STEP + HOLD;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, hits: 0, chain: 0 };
  for (let t = t0; t + n * STEP + 0.3 <= simEnd(T) + 0.25; t += D + 0.2) {
    const free = new Set(X.map((_, i) => i));
    const seat = [],
      rand = [];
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
    for (let k = 0; k < n; k++)
      sfx.push([run.t0 + k * STEP + 0.18, run.rand.includes(k) ? 520 : 880, 0.035, 30]);
    const e = run.t0 + n * STEP;
    if (run.hit) sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
    else sfx.push([e, 160, 0.12, 9]);
  }
  const seats = X.map(
    (x, i) =>
      `<g class="seat" transform="translate(${x} ${SY})"><rect x="-${SW / 2}" y="-70" width="${SW}" height="118" rx="18"/><rect class="back" x="-${SW / 2 - 8}" y="-62" width="${SW - 16}" height="22" rx="8"/><text y="98">${i + 1}</text></g>`,
  ).join('');
  const people = X.map((_, i) => PERSON('', 'p' + i)).join('');
  const tags = X.map(
    (x, i) =>
      `<text class="tk${i === 0 ? ' lost' : ''}" id="tk${i}" x="${x}" y="${QY + 112}">${i === 0 ? '?' : '#' + (i + 1)}</text>`,
  ).join('');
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

// ---------------------------------------------------------------- a hundred prisoners and a hundred boxes
// The crowd is on the left (prisoner i in row/column order), the boxes on the right. Each prisoner starts at
// their own number and goes to the box named by what they find, so one chain settles everyone on it. A chain
// longer than 50 boxes turns red and ends the run.
function boxes(P, T, r) {
  const N = 100,
    LIMIT = 50;
  const BX = 436,
    BY = 418,
    BP = 56;
  const PX = 66,
    PP = 35;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, freed: 0, longest: [] };
  let t = t0;
  while (true) {
    const step = st.n === 0 ? 0.045 : 0.028;
    const inside = [...Array(N).keys()];
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [inside[i], inside[j]] = [inside[j], inside[i]];
    }
    const seen = new Set();
    const chains = [];
    let at = 0,
      failed = false;
    for (let p = 0; p < N && !failed; p++) {
      if (seen.has(p)) continue;
      const chain = [];
      for (let b = p; !seen.has(b); b = inside[b]) {
        seen.add(b);
        chain.push(b);
      }
      failed = chain.length > LIMIT;
      const opened = failed ? chain.slice(0, LIMIT) : chain;
      chains.push({ at: r3(at), opened, failed });
      at += opened.length * step + (failed ? 0 : 0.06);
    }
    if (t + at + 0.3 > simEnd(T) + 0.2) break;
    st.n++;
    if (!failed) st.freed++;
    st.longest.push(Math.max(...chains.map((c) => c.opened.length)));
    runs.push({ t0: r3(t), dur: r3(at), step, chains, failed, k: st.n, freed: st.freed });
    t += at + 0.95;
  }
  const sfx = [];
  for (const run of runs) {
    for (const c of run.chains) {
      for (let i = 0; i < c.opened.length; i += 10) sfx.push([run.t0 + c.at + i * run.step, 1300 + (i % 30) * 12, 0.022, 45]);
    }
    const e = run.t0 + run.dur;
    if (run.failed) sfx.push([e, 160, 0.12, 9]);
    else sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
  }
  const xy = (i) => [BX + (i % 10) * BP + BP / 2, BY + Math.floor(i / 10) * BP + BP / 2];
  const grid = [...Array(N)]
    .map((_, i) => `<g class="bx" transform="translate(${xy(i)[0]} ${xy(i)[1]})"><rect x="-24" y="-24" width="48" height="48" rx="8"/><text y="8">${i + 1}</text></g>`)
    .join('');
  const crowd = [...Array(N)]
    .map((_, i) => `<g transform="translate(${PX + (i % 10) * PP} ${BY + Math.floor(i / 10) * BP + BP / 2}) scale(.36)">${PERSON('', 'pr' + i)}</g>`)
    .join('');
  const crowdAt = T.cold ? -1 : T.popAt;
  const gridAt = T.cold ? -1 : T.starts[P.gridLine ?? 2];
  return {
    html: `<svg class="boxes" viewBox="0 0 1080 1920" width="1080" height="1920">${crowd}${grid}<polyline id="trail" class="trail" points=""/></svg>`,
    css: `.boxes{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}
.person.hit{fill:${LIME}}
.person.bad{fill:${RED}}
.person.cur{fill:#f0a640}
.bx rect{fill:#1c1c1c;stroke:#6a6a6a;stroke-width:2.5}
.bx text{fill:#bdbdbd;font:600 22px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.bx.open rect{fill:#5a3c12;stroke:#f0a640}
.bx.open text{fill:#fff}
.bx.hit rect{fill:#3f6214;stroke:${LIME}}
.bx.hit text{fill:#fff}
.bx.bad rect{fill:#5c1a1d;stroke:${RED}}
.bx.bad text{fill:#fff}
.trail{fill:none;stroke:#f0a640;stroke-width:4;stroke-linejoin:round;stroke-linecap:round;opacity:.85}`,
    js: `const RUNS=${JSON.stringify(runs)}, N=${N}, CROWD=${crowdAt.toFixed(3)}, GRID=${gridAt.toFixed(3)};
const XY=${JSON.stringify([...Array(N)].map((_, i) => xy(i)))};
const bxs=$('.bx'), prs=[...Array(N)].map((_,i)=>document.getElementById('pr'+i)), trail=document.getElementById('trail');
function scene(t){
  let run=null, done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+x.dur) done=x; }
  const box=Array(N).fill(''), who=Array(N).fill(''); let path=[], found=0, col='#f0a640';
  if(run) for(const c of run.chains){
    const k=Math.floor((t-run.t0-c.at)/run.step)+1; if(k<=0) break;
    const closed=k>c.opened.length;
    const cls=!closed?'open':c.failed?'bad':'hit';
    c.opened.slice(0,k).forEach(b=>{ box[b]=cls; if(closed) who[b]=cls; });
    if(!closed) who[c.opened[0]]='cur';
    if(closed && !c.failed) found+=c.opened.length;
    path=c.opened.slice(0,k); if(closed && !c.failed) path=[...path,c.opened[0]];
    col=cls==='bad'?'${RED}':cls==='hit'?'${LIME}':'#f0a640';
  }
  for(let i=0;i<N;i++){
    const row=Math.floor(i/10)*0.04+(i%10)*0.015;
    bxs[i].setAttribute('class','bx '+box[i]);
    bxs[i].style.opacity = GRID<0 ? 1 : cl((t-GRID-0.15-row)/0.2);
    prs[i].setAttribute('class','person '+who[i]);
    prs[i].style.opacity = CROWD<0 ? 1 : cl((t-CROWD-0.15-row)/0.2);
  }
  trail.setAttribute('points', path.map(b=>XY[b].join(',')).join(' ')); trail.style.stroke=col;
  if(run) setSim(true, done===run ? (run.failed?'<b class="bad">Someone failed</b>':'<b class="hit">All free</b>') : 'Found their name: <b>'+found+'</b>', false, '', done?'all free: '+done.freed+' of '+done.k+' runs':''); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : [crowdAt + 0.2, crowdAt + 0.4, gridAt + 0.2, gridAt + 0.4],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- two penguins racing for a coin pattern
// One stream of flips slides past; the last three coins sit in the window. The first penguin whose pattern
// fills the window gets the fish.
function race(P, T, r) {
  const [A, B] = P.patterns;
  const len = A.length;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { wins: [], lens: [] };
  let t = t0;
  while (true) {
    const flip = st.lens.length === 0 ? 0.34 : 0.24;
    let seq = '';
    while (!seq.endsWith(A) && !seq.endsWith(B)) seq += r() < 0.5 ? 'H' : 'T';
    const end = t + seq.length * flip;
    if (end + 0.3 > simEnd(T) + 0.2) break;
    const win = seq.endsWith(A) ? 0 : 1;
    st.wins.push(win);
    st.lens.push(seq.length);
    runs.push({ t0: r3(t), flip, seq, win, wins: [...st.wins] });
    t = end + 0.95;
  }
  const sfx = [];
  for (const run of runs) {
    for (let i = 0; i < run.seq.length; i++) sfx.push([run.t0 + i * run.flip + 0.1, run.seq[i] === 'H' ? 1900 : 1500, 0.04, 30]);
    const e = run.t0 + run.seq.length * run.flip;
    sfx.push([e, 1046.5, 0.08, 6], [e + 0.08, 1318.5, 0.06, 6]);
  }
  const PX = [235, 845],
    PY = 660,
    CY = 890,
    SP = 112,
    WX = 540; // centre of the newest coin's slot is WX + SP
  const coin = (c, x, y, s, cls = '') =>
    `<g class="cn ${c} ${cls}" transform="translate(${x} ${y}) scale(${s})"><circle r="46"/><text y="17">${c}</text></g>`;
  const penguin = (i) => `<g id="pg${i}"><ellipse class="floe" cx="0" cy="112" rx="120" ry="20"/><g class="penguin">
<path class="body" d="M0 -100 C44 -100 54 -62 56 -20 C66 30 62 100 0 104 C-62 100 -66 30 -56 -20 C-54 -62 -44 -100 0 -100 Z"/>
<path class="belly" d="M0 -42 C30 -42 42 10 38 52 C34 84 18 92 0 92 C-18 92 -34 84 -38 52 C-42 10 -30 -42 0 -42 Z"/>
<path class="body" d="M-54 -22 Q-96 18 -78 58 Q-62 36 -56 18 Z M54 -22 Q96 18 78 58 Q62 36 56 18 Z"/>
<circle class="eye" cx="-17" cy="-66" r="9"/><circle class="eye" cx="17" cy="-66" r="9"/><circle class="pupil" cx="-15" cy="-65" r="4"/><circle class="pupil" cx="15" cy="-65" r="4"/>
<path class="beak" d="M-13 -54 L13 -54 L0 -36 Z"/><path class="beak" d="M-40 104 q18 -14 34 0 z M6 104 q18 -14 34 0 z"/></g></g>`;
  const sign = (i, pat) =>
    `<g class="sign" id="sg${i}"><rect x="${PX[i] - 150}" y="412" width="300" height="104" rx="20"/>${[...pat].map((c, k) => coin(c, PX[i] + (k - (len - 1) / 2) * 90, 464, 0.82)).join('')}</g>`;
  const popAt = T.cold ? -1 : T.popAt;
  const signAt = T.cold ? -1 : T.starts[P.signLine ?? 2];
  return {
    html: `<svg class="race" viewBox="0 0 1080 1920" width="1080" height="1920"><defs><clipPath id="belt"><rect x="60" y="820" width="960" height="140"/></clipPath>
<radialGradient id="gold" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fbe7a6"/><stop offset="1" stop-color="#d9a93c"/></radialGradient>
<radialGradient id="silver" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f5"/><stop offset="1" stop-color="#9aa3ae"/></radialGradient></defs>
${sign(0, A)}${sign(1, B)}<g transform="translate(${PX[0]} ${PY})">${penguin(0)}</g><g transform="translate(${PX[1]} ${PY})">${penguin(1)}</g>
<text class="who" x="${PX[0] + 108}" y="${PY - 40}">you</text><text class="who" x="${PX[1] - 108}" y="${PY - 40}">me</text>
<g id="fish"><path d="M-46 0 C-24 -30 22 -30 44 0 C22 30 -24 30 -46 0 Z M36 0 L74 -26 L74 26 Z"/><circle cx="-26" cy="-5" r="5" fill="#111"/></g>
<g clip-path="url(#belt)" id="flips"></g><rect id="win" class="win" x="${WX - SP * 1.5 + 2}" y="832" width="${SP * 3 - 4}" height="116" rx="24"/></svg>`,
    css: `.race{position:absolute;left:0;top:0;overflow:visible}
.cn.H circle{fill:url(#gold)}
.cn.T circle{fill:url(#silver)}
.cn text{font:800 46px 'Segoe UI',system-ui,sans-serif;text-anchor:middle;fill:#2a2213}
.sign rect{fill:#161616;stroke:#6a6a6a;stroke-width:4}
.sign.hit rect{stroke:${LIME};stroke-width:7}
.body{fill:#f4f4f4}
.belly{fill:#1a1a1a}
.eye{fill:#111}
.pupil{fill:#fff}
.beak{fill:#f0a640}
.hit .body{fill:${LIME}}
.lost .body{fill:#777}
.floe{fill:#17303f;stroke:#2f5a73;stroke-width:3}
.who{fill:#bdbdbd;font:600 34px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
#fish{fill:#7fc4e8}
.win{fill:none;stroke:#8a8a8a;stroke-width:5}`,
    js: `const RUNS=${JSON.stringify(runs)}, SP=${SP}, WX=${WX}, CY=${CY}, PX=${JSON.stringify(PX)}, PY=${PY}, POP=${popAt.toFixed(3)}, SIGN=${signAt.toFixed(3)}, SIGN_GAP=${P.signGap ?? 1.6};
const pgs=[0,1].map(i=>document.getElementById('pg'+i)), sgs=[0,1].map(i=>document.getElementById('sg'+i)), whos=$('.who');
const flips=document.getElementById('flips'), fish=document.getElementById('fish'), win=document.getElementById('win');
function scene(t){
  let run=null, done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+x.seq.length*x.flip) done=x; }
  const fin=run && done===run, u=run?t-run.t0:0;
  const e=fin?u-run.seq.length*run.flip:0;
  for(let i=0;i<2;i++){
    const p=POP<0?1:back((t-POP-0.2-i*0.15)/0.4), hop=fin&&run.win===i?Math.abs(Math.sin(e*9))*16*cl((0.85-e)/0.2):0;
    pgs[i].setAttribute('transform','translate(0 '+(-hop).toFixed(1)+') scale('+Math.max(0,p).toFixed(3)+')');
    pgs[i].setAttribute('class', fin?(run.win===i?'hit':'lost'):'');
    const s=SIGN<0?1:cl((t-SIGN-(i?SIGN_GAP:0.2))/0.25);
    sgs[i].style.opacity=s; whos[i].style.opacity=s; sgs[i].setAttribute('class','sign'+(fin&&run.win===i?' hit':''));
  }
  const g=fin?ease(e/0.35):0, fx=540+(run?PX[run.win]+(run.win?-165:140)-540:0)*g, fy=PY-10+40*g;
  fish.setAttribute('transform','translate('+fx.toFixed(1)+' '+fy.toFixed(1)+') rotate('+(Math.sin(t*3)*6).toFixed(1)+')');
  fish.style.opacity=POP<0?1:cl((t-POP-0.6)/0.2);
  win.style.opacity=run?1:0; win.style.stroke=fin?'${LIME}':'#8a8a8a';
  let h='';
  if(run){ const n=Math.min(run.seq.length, Math.floor(u/run.flip)+1), f=n===run.seq.length&&fin?1:cl((u-(n-1)*run.flip)/0.16);
    for(let i=Math.max(0,n-7);i<n;i++){ const c=run.seq[i], x=WX+SP*(i-n+3-ease(f)), op=i===n-1?f:i<n-3?0.35:1;
      h+='<g class="cn '+c+'" style="opacity:'+op.toFixed(2)+'" transform="translate('+x.toFixed(1)+' '+CY+')"><circle r="46"/><text y="17">'+c+'</text></g>'; } }
  flips.innerHTML=h;
  const flipNo=run?Math.min(run.seq.length, Math.floor(u/run.flip)+1):0;
  if(run) setSim(true, 'Flip <b class="'+(fin?'hit':'')+'">'+flipNo+'</b>', false, '', done?'winners: '+done.wins.map(w=>w?'me':'you').join(', '):''); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : [popAt + 0.2, popAt + 0.35],
    ticks: T.cold ? [] : [signAt + 0.2, signAt + (P.signGap ?? 1.6)],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a gambler's walk between $0 and $20
// He starts with $10 and wins or loses $1 on each fair flip; the run ends at $0 (red) or $20 (lime). The path is
// drawn live as a line chart (the time axis stretches as the run grows), then it fades and a new run starts.
function ladder(P, T, r) {
  const START = P.start ?? 10,
    TOP = P.top ?? 20;
  const X0 = 150,
    X1 = 960,
    Y0 = 955,
    Y1 = 425;
  const yOf = (v) => r3(Y0 - ((Y0 - Y1) * v) / TOP);
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, lens: [], ends: [] };
  let t = t0;
  while (true) {
    const path = [START];
    while (path.at(-1) > 0 && path.at(-1) < TOP && path.length < 900) path.push(path.at(-1) + (r() < 0.5 ? 1 : -1));
    const steps = path.length - 1;
    const dur = Math.min(st.n === 0 ? 2.4 : 2.0, Math.max(st.n === 0 ? 1.6 : 0.8, steps * 0.03));
    const end = t + dur;
    if (end + 0.5 > simEnd(T) + 0.2) break;
    st.n++;
    st.lens.push(steps);
    st.ends.push(path.at(-1));
    runs.push({ t0: r3(t), dur: r3(dur), path, steps, k: st.n, lens: [...st.lens] });
    t = end + 0.6;
  }
  const sfx = [];
  for (const run of runs) {
    for (let i = 1; i <= run.steps; i += Math.max(1, Math.round(run.steps / 24))) sfx.push([run.t0 + (run.dur * i) / run.steps, 1500 + (run.path[i] % 5) * 90, 0.02, 40]);
    const e = run.t0 + run.dur;
    sfx.push(run.path.at(-1) === 0 ? [e, 196, 0.09, 8] : [e, 1046.5, 0.08, 6], [e + 0.08, run.path.at(-1) === 0 ? 147 : 1318.5, 0.06, 6]);
  }
  const grid = [0, 5, 10, 15, 20].map((v) => `<line class="gl${v === 0 ? ' z' : v === TOP ? ' w' : v === START ? ' s' : ''}" x1="${X0}" x2="${X1}" y1="${yOf(v)}" y2="${yOf(v)}"/><text class="gt" x="${X0 - 18}" y="${yOf(v) + 11}">$${v}</text>`).join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="lad" viewBox="0 0 1080 1920" width="1080" height="1920">${grid}<polyline id="trail" class="trail" points=""/><circle id="who" class="who" r="15" cx="${X0}" cy="${yOf(START)}"/><circle id="ring" class="ring" r="30" cx="0" cy="0"/></svg>`,
    css: `.lad{position:absolute;left:0;top:0;overflow:visible}
.gl{stroke:#2c2c2c;stroke-width:3}.gl.z{stroke:${RED};stroke-width:5}.gl.w{stroke:${LIME};stroke-width:5}.gl.s{stroke:#777;stroke-dasharray:10 10}
.gt{fill:#9a9a9a;font:600 32px 'Segoe UI',system-ui,sans-serif;text-anchor:end}
.trail{fill:none;stroke:#f4f4f4;stroke-width:5;stroke-linejoin:round;stroke-linecap:round}
.who{fill:#f4f4f4}.ring{fill:none;stroke:${LIME};stroke-width:8;opacity:0}`,
    js: `const RUNS=${JSON.stringify(runs)}, X0=${X0}, X1=${X1}, Y0=${Y0}, Y1=${Y1}, TOP=${TOP}, POP=${popAt.toFixed(3)};
const trail=document.getElementById('trail'), who=document.getElementById('who'), ring=document.getElementById('ring');
function scene(t){
  let run=RUNS[0], done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+x.dur) done=x; }
  const u=t-run.t0, fin=u>=run.dur, S=run.steps, s=u<0?0:Math.min(S,S*u/run.dur), k=Math.floor(s), f=s-k;
  const xm=Math.max(60,Math.ceil(s)), X=i=>X0+(X1-X0)*i/xm, Y=v=>Y0-(Y0-Y1)*v/TOP;
  const pts=[]; const step=Math.max(1,Math.floor(k/400)); for(let i=0;i<=k;i+=step) pts.push(X(i).toFixed(1)+','+Y(run.path[i]).toFixed(1));
  const a=run.path[Math.min(k,S)], b=run.path[Math.min(k+1,S)], v=a+(b-a)*f;
  pts.push(X(Math.min(S,s)).toFixed(1)+','+Y(v).toFixed(1));
  const live = t>=run.t0-0.05 && !(fin && u>run.dur+0.7);
  trail.setAttribute('points', live?pts.join(' '):''); trail.style.opacity = fin ? cl(1-(u-run.dur-0.35)/0.35) : 1;
  const pop = POP<0 ? 1 : cl((t-POP-0.3)/0.3);
  who.setAttribute('cx',X(Math.min(S,s)).toFixed(1)); who.setAttribute('cy',Y(v).toFixed(1)); who.style.opacity = live ? pop*(fin?cl(1-(u-run.dur-0.35)/0.35):1) : 0;
  who.style.fill = fin ? (run.path[S]===0 ? '${RED}' : '${LIME}') : '#f4f4f4';
  if(fin && u<run.dur+0.7){ ring.setAttribute('cx',X(S).toFixed(1)); ring.setAttribute('cy',Y(run.path[S]).toFixed(1)); ring.style.stroke = run.path[S]===0 ? '${RED}' : '${LIME}'; ring.style.opacity=cl((u-run.dur)/0.1)*cl(1-(u-run.dur-0.4)/0.3); } else ring.style.opacity=0;
  if(t>=run.t0-0.05) setSim(true, 'Flips this run: <b class="bad">'+(fin?S:k)+'</b>', false, '', done&&!(run===done&&u<0.2) ? 'finished runs: '+done.lens.join(', ') : ''); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a three-way duel
// Three pictogram duellists (hit chances 1/3, 2/3, 1) shoot in turn, A first. A's very first shot is drawn as a
// bare muzzle flash with no line (so the animation never shows where it went); after that everyone shoots
// the most accurate rival still alive. The run ends with one survivor (lime); the winners so far are listed.
function duel(P, T, r) {
  const ACC = [1 / 3, 2 / 3, 1],
    NAME = ['A', 'B', 'C'],
    LAB = ['1/3', '2/3', 'always'];
  const POS = [
    [540, 500],
    [250, 790],
    [830, 790],
  ];
  const STEP = P.step ?? 0.55;
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, winners: [] };
  let t = t0;
  while (true) {
    const alive = [true, true, true];
    const shots = [];
    let turn = 0,
      first = true;
    while (alive.filter(Boolean).length > 1 && shots.length < 40) {
      if (alive[turn]) {
        let tg = -1,
          hit = false;
        if (!(turn === 0 && first)) {
          tg = [0, 1, 2].filter((j) => j !== turn && alive[j]).sort((a, b) => ACC[b] - ACC[a])[0];
          hit = r() < ACC[turn];
          if (hit) alive[tg] = false;
        }
        first = false;
        shots.push([turn, tg, hit ? 1 : 0]);
      }
      turn = (turn + 1) % 3;
    }
    if (alive.filter(Boolean).length > 1) continue;
    const w = alive.indexOf(true);
    const dur = shots.length * STEP + 0.5;
    if (t + dur + 0.3 > simEnd(T) + 0.2) break;
    st.n++;
    st.winners.push(w);
    runs.push({ t0: r3(t), shots, w, k: st.n, ws: [...st.winners] });
    t += dur + 0.5;
  }
  const sfx = [];
  for (const run of runs)
    run.shots.forEach((sh, i) => {
      const e = run.t0 + i * STEP + 0.1;
      sfx.push([e, sh[1] < 0 ? 600 : 220, 0.07, 18]);
      if (sh[2]) sfx.push([e + 0.18, 110, 0.1, 10]);
    });
  const people = [0, 1, 2].map((i) => PERSON('', 'd' + i)).join('');
  const labels = [0, 1, 2]
    .map((i) => `<text class="dl" id="dl${i}" x="${POS[i][0]}" y="${POS[i][1] + 100}">${NAME[i]}: ${LAB[i]}</text>`)
    .join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="duel" viewBox="0 0 1080 1920" width="1080" height="1920"><line id="shot" class="shot" x1="0" y1="0" x2="0" y2="0"/><circle id="flash" class="flash" r="26" cx="0" cy="0"/>${people}${labels}</svg>`,
    css: `.duel{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}.person.cur{fill:#fff}.person.dead{fill:${RED}}.person.win{fill:${LIME}}
.dl{fill:#d8d8d8;font:700 40px 'Segoe UI',system-ui,sans-serif;text-anchor:middle}
.shot{stroke:#f4f4f4;stroke-width:6;stroke-linecap:round;opacity:0}
.flash{fill:#f0a640;opacity:0}`,
    js: `const RUNS=${JSON.stringify(runs)}, POS=${JSON.stringify(POS)}, STEP=${STEP}, POP=${popAt.toFixed(3)};
const dp=[0,1,2].map(i=>document.getElementById('d'+i)), dl=[0,1,2].map(i=>document.getElementById('dl'+i));
const shot=document.getElementById('shot'), flash=document.getElementById('flash');
function scene(t){
  let run=RUNS[0], done=null; for(const x of RUNS){ if(t>=x.t0) run=x; if(t>=x.t0+x.shots.length*STEP+0.5) done=x; }
  const u=t-run.t0, S=run.shots.length, k=u<0?-1:Math.min(S,Math.floor(u/STEP)), ph=u<0?0:(u-k*STEP)/STEP;
  const alive=[1,1,1];
  for(let i=0;i<S;i++){ const sh=run.shots[i]; if(sh[2] && (i<k || (i===k && ph>0.45))) alive[sh[1]]=0; }
  const fin = k>=S;
  for(let i=0;i<3;i++){
    const pop = POP<0 ? 1 : back((t-POP-0.2-i*0.12)/0.35);
    const cur = !fin && k>=0 && run.shots[k][0]===i && alive[i];
    const cls = !alive[i] ? 'dead' : (fin && run.w===i ? 'win' : (cur ? 'cur' : ''));
    const sc = (cur ? 0.98 : 0.85)*Math.max(0,pop);
    dp[i].setAttribute('transform','translate('+POS[i][0]+' '+(POS[i][1]+(alive[i]?0:30))+') scale('+sc.toFixed(3)+')'+(alive[i]?'':' rotate(0)'));
    dp[i].style.opacity = (POP<0 ? 1 : cl((t-POP-0.2-i*0.12)/0.15)) * (alive[i]?1:0.55);
    dp[i].setAttribute('class','person '+cls); dl[i].style.opacity = POP<0 ? 1 : cl((t-POP-0.5)/0.3);
  }
  shot.style.opacity=0; flash.style.opacity=0;
  if(!fin && k>=0){ const sh=run.shots[k], a=POS[sh[0]];
    if(ph>0.1 && ph<0.6){
      if(sh[1]<0){ flash.setAttribute('cx',a[0]); flash.setAttribute('cy',a[1]-110); flash.style.opacity=cl(1-(ph-0.1)/0.5); }
      else { const b=POS[sh[1]], m=sh[2]?0:70; shot.setAttribute('x1',a[0]); shot.setAttribute('y1',a[1]-20); shot.setAttribute('x2',b[0]+m); shot.setAttribute('y2',b[1]-20-m); shot.style.strokeDasharray=sh[2]?'none':'14 12'; shot.style.stroke=sh[2]?'${RED}':'#f4f4f4'; shot.style.opacity=cl(1-(ph-0.35)/0.25); }
    } }
  if(t>=run.t0-0.05) setSim(true, 'Last one standing: <b class="hit">'+(fin?'ABC'[run.w]:'?')+'</b>', fin, '', done&&!(run===done&&u<0.2) ? 'winners so far: '+done.ws.map(w=>'ABC'[w]).join(' ') : ''); else setSim(false);
}`,
    sfx,
    pops: T.cold ? [] : [0, 1, 2].map((i) => T.popAt + 0.2 + i * 0.12),
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a jar of red and blue balls (Polya urn)
// A kid pictogram draws a ball from the jar, and it goes back with a twin of its colour; the jar fills from
// 2 to 100 balls. Each finished run is stamped as a red/blue share bar. The count 50 and the bar scale
// are never labelled with the answer; only "red balls in this jar" is shown.
function urn(P, T, r) {
  const TOTAL = P.total ?? 100,
    COLS = 10,
    SPN = 36,
    JX = 360,
    JB = 822;
  const slot = (k) => [JX + 18 + (k % COLS) * SPN, JB - 18 - Math.floor(k / COLS) * SPN];
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, reds: [] };
  let t = t0;
  while (true) {
    const col = [0, 1];
    for (let k = 2; k < TOTAL; k++) col.push(col[Math.floor(r() * k)]);
    const rc = [];
    let a = 0;
    for (let k = 0; k < TOTAL; k++) {
      a += col[k] === 0 ? 1 : 0;
      rc.push(a);
    }
    const dur = st.n === 0 ? 3.2 : 2.2;
    const end = t + dur;
    if (end + 0.5 > simEnd(T) + 0.2) break;
    st.n++;
    st.reds.push(a);
    runs.push({ t0: r3(t), dur, col, rc, k: st.n, reds: [...st.reds] });
    t = end + 0.7;
  }
  const sfx = [];
  for (const run of runs) {
    for (let i = 0; i < 14; i++) sfx.push([run.t0 + (run.dur * i) / 14, 900 + i * 40, 0.02, 40]);
    const e = run.t0 + run.dur;
    sfx.push([e, 1046.5, 0.07, 6], [e + 0.08, 1318.5, 0.05, 6]);
  }
  const balls = [...Array(TOTAL)].map((_, k) => `<circle class="ub" id="ub${k}" r="15" cx="${slot(k)[0]}" cy="${slot(k)[1]}"/>`).join('');
  const bars = [...Array(6)].map((_, i) => `<g id="bar${i}" opacity="0"><rect class="ured" id="br${i}" x="240" y="${885 + i * 24}" width="0" height="16" rx="4"/><rect class="ublue" id="bb${i}" x="240" y="${885 + i * 24}" width="0" height="16" rx="4"/></g>`).join('');
  const popAt = T.cold ? -1 : T.popAt;
  return {
    html: `<svg class="urn" viewBox="0 0 1080 1920" width="1080" height="1920"><g id="kid" transform="translate(190 720) scale(1.05)">${PERSON('', 'kidp')}</g>
<path class="jar" d="M ${JX - 10} 470 L ${JX - 10} ${JB + 10} L ${JX + 380} ${JB + 10} L ${JX + 380} 400"/>${balls}${bars}</svg>`,
    css: `.urn{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}
.jar{fill:none;stroke:#8a8a8a;stroke-width:6;stroke-linejoin:round}
.ub{fill:${RED}}.ub.b{fill:#4d8dff}
.ured{fill:${RED}}.ublue{fill:#4d8dff}`,
    js: `const RUNS=${JSON.stringify(runs)}, TOTAL=${TOTAL}, POP=${popAt.toFixed(3)};
const ubs=[...Array(TOTAL)].map((_,k)=>document.getElementById('ub'+k)), kid=document.getElementById('kid');
function scene(t){
  let run=RUNS[0]; for(const x of RUNS){ if(t>=x.t0) run=x; }
  const u=t-run.t0, fin=u>=run.dur, pop=POP<0?1:cl((t-POP-0.2)/0.4);
  const m = u<0 ? 2 : Math.min(TOTAL, 2+Math.floor((TOTAL-2)*u/run.dur));
  for(let k=0;k<TOTAL;k++){ const e=ubs[k]; const born = k<2 ? 0 : (k<m ? 1 : 0); e.style.opacity = (k<2||k<m ? 1 : 0)*(u<-0.0&&run!==RUNS[0]?0:1)*pop; e.setAttribute('class','ub'+(run.col[k]?' b':'')); }
  kid.style.opacity=pop;
  let c=0; for(let i=0;i<RUNS.length;i++){ const x=RUNS[i]; const dn=t>=x.t0+x.dur; const b=document.getElementById('bar'+i); if(!b) continue; const show=dn && t<RUNS[RUNS.length-1].t0+RUNS[RUNS.length-1].dur+9; b.setAttribute('opacity', show?1:0); const w=600*x.reds[x.reds.length-1]/100; document.getElementById('br'+i).setAttribute('width',w.toFixed(1)); const bb=document.getElementById('bb'+i); bb.setAttribute('x',(240+w).toFixed(1)); bb.setAttribute('width',(600-w).toFixed(1)); }
  const reds = run.rc[Math.max(0,m-1)];
  if(t>=run.t0-0.05) setSim(true, 'Red balls in the jar: <b class="bad">'+reds+'</b> of '+m, false, '', run.k>1||fin ? 'finished jars: '+run.reds.slice(0, fin?run.k:run.k-1).join(', ') : ''); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a mother of two, one boy born on a Tuesday
// Two pictogram children stay hidden behind "?". Families (two children, each a boy or girl born on a random
// weekday) flash past; a family with at least one Tuesday boy lands in the pile (lime block if both are boys,
// grey if not). The pile and the number of families checked are shown, never the share.
function family(P, T, r) {
  const t0 = simStart(P, T),
    STEP = 0.12,
    MAXH = 26;
  const fams = [];
  const st = { n: 0, k: 0, b: 0 };
  const hits = [];
  let t = t0;
  while (t + STEP < simEnd(T) && hits.length < MAXH) {
    const a = [r() < 0.5 ? 1 : 0, Math.floor(r() * 7)],
      c = [r() < 0.5 ? 1 : 0, Math.floor(r() * 7)];
    const hit = (a[0] && a[1] === 1) || (c[0] && c[1] === 1) ? 1 : 0;
    const both = a[0] && c[0] ? 1 : 0;
    st.n++;
    if (hit) {
      hits.push(fams.length);
      st.k++;
      st.b += both;
    }
    fams.push({ t: r3(t), a, c, hit, both });
    t += STEP;
  }
  const sfx = fams.filter((f) => f.hit).map((f, i) => [f.t, 760 + (i % 6) * 70, 0.04, 28]);
  const blocks = [...Array(MAXH)]
    .map((_, j) => `<rect class="fb" id="fb${j}" x="${150 + (j % 13) * 64}" y="${830 + Math.floor(j / 13) * 58}" width="50" height="50" rx="10" opacity="0"/>`)
    .join('');
  const tag = (x, id) =>
    `<rect class="ftag" id="ft${id}" x="${x}" y="665" width="330" height="130" rx="26"/><text class="ftxt" id="fx${id}" x="${x + 165}" y="747" text-anchor="middle">Boy Tue</text>`;
  return {
    html: `<svg class="fam" viewBox="0 0 1080 1920" width="1080" height="1920">
<g transform="translate(330 520) scale(1.1)">${PERSON()}</g><g transform="translate(750 520) scale(1.1)">${PERSON()}</g>
<text class="fq" x="330" y="410" text-anchor="middle">?</text><text class="fq" x="750" y="410" text-anchor="middle">?</text>
${tag(150, 0)}${tag(600, 1)}${blocks}</svg>`,
    css: `.fam{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}.fq{fill:#8a8a8a;font:700 64px sans-serif}
.ftag{fill:#161616;stroke:#444;stroke-width:5}.ftxt{font:700 54px sans-serif;fill:#f4f4f4}
.fb{fill:#6b6b6b}.fb.lime{fill:${LIME}}`,
    js: `const FAMS=${JSON.stringify(fams)}, HITS=${JSON.stringify(hits)}, DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const fts=[0,1].map(i=>document.getElementById('ft'+i)), fxs=[0,1].map(i=>document.getElementById('fx'+i));
const fbs=[...Array(${MAXH})].map((_,j)=>document.getElementById('fb'+j));
function scene(t){
  const i=Math.floor((t-FAMS[0].t)/${STEP}), idx=Math.max(0,Math.min(FAMS.length-1,i)), f=FAMS[idx], on=i>=0;
  [f.a,f.c].forEach((k,j)=>{ const tue=k[0]&&k[1]===1; fxs[j].textContent=(k[0]?'Boy ':'Girl ')+DAYS[k[1]]; fxs[j].style.fill=tue?'${LIME}':(k[0]?'#4d8dff':'#ff7ab8'); fts[j].style.stroke=tue?'${LIME}':'#444'; fts[j].style.opacity=on?1:0; fxs[j].style.opacity=on?1:0; });
  let k=0; HITS.forEach((h,j)=>{ const shown=i>=h; if(shown) k++; fbs[j].setAttribute('opacity',shown?1:0); fbs[j].setAttribute('class','fb'+(FAMS[h].both?' lime':'')); });
  if(on) setSim(true, 'Families with a Tuesday boy: <b class="bad">'+k+'</b>', false, '', 'families checked: '+Math.min(idx+1,FAMS.length)); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- strangers walking into a room (birthday match)
// People enter a room one at a time, each wearing a random birthday. The run stops at the first two who share
// a day (both turn red); the room empties and a new one starts. Only the room sizes so far are listed.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const dayLabel = (d) => {
  let m = 0;
  while (d >= MDAYS[m]) d -= MDAYS[m++];
  return MONTHS[m] + ' ' + (d + 1);
};
function birthday(P, T, r) {
  const MAXN = 48,
    COLS = 8,
    CW = 120,
    L = 60,
    TOP = 450,
    RH = 108;
  const pos = (i) => [L + CW / 2 + (i % COLS) * CW, TOP + Math.floor(i / COLS) * RH];
  const t0 = simStart(P, T);
  const runs = [];
  const st = { n: 0, lens: [] };
  let t = t0;
  while (true) {
    let days, first, last;
    do {
      days = [];
      const seen = new Map();
      first = -1;
      for (let i = 0; i < MAXN && first < 0; i++) {
        const d = Math.floor(r() * 365);
        days.push(d);
        if (seen.has(d)) {
          first = seen.get(d);
          last = i;
        } else seen.set(d, i);
      }
    } while (first < 0);
    const step = runs.length === 0 ? 0.2 : 0.14,
      len = last + 1,
      dur = len * step + 1.1;
    if (t + dur > simEnd(T) + 0.2) break;
    st.n++;
    st.lens.push(len);
    runs.push({ t0: r3(t), step, len, dur: r3(dur), first, last, days: days.map(dayLabel), k: st.n, lens: [...st.lens] });
    t += dur + 0.2;
  }
  const sfx = [];
  for (const run of runs) {
    for (let i = 0; i < run.len; i++) sfx.push([run.t0 + i * run.step, 620 + (i % 8) * 25, 0.018, 40]);
    const e = run.t0 + run.len * run.step;
    sfx.push([e, 1046.5, 0.07, 6], [e + 0.08, 1318.5, 0.05, 6]);
  }
  const ppl = [...Array(MAXN)]
    .map((_, i) => {
      const [x, y] = pos(i);
      return `<g transform="translate(${x} ${y}) scale(0.6)">${PERSON("", "bp" + i)}</g><text class="btx" id="bt${i}" x="${x}" y="${y + 56}" text-anchor="middle"></text>`;
    })
    .join('');
  return {
    html: `<svg class="bday" viewBox="0 0 1080 1920" width="1080" height="1920">${ppl}</svg>`,
    css: `.bday{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}.person.hot{fill:${RED}}
.btx{font:600 22px sans-serif;fill:#bdbdbd}.btx.hot{fill:${RED};font-weight:800}`,
    js: `const RUNS=${JSON.stringify(runs)}, MAXN=${MAXN};
const bps=[...Array(MAXN)].map((_,i)=>document.getElementById('bp'+i)), bts=[...Array(MAXN)].map((_,i)=>document.getElementById('bt'+i));
function scene(t){
  let run=RUNS[0]; for(const x of RUNS){ if(t>=x.t0) run=x; }
  const u=t-run.t0, shown=u<0?0:Math.min(run.len,Math.floor(u/run.step)+1), fin=u>=(run.len-1)*run.step+0.25;
  for(let i=0;i<MAXN;i++){ const on=i<shown; const e=bps[i], tx=bts[i];
    const pop=on?back((u-i*run.step)/0.2):0; e.style.opacity=on?1:0; e.style.transform='scale('+(0.6+0.4*Math.min(1,pop))+')';
    const hot=fin&&(i===run.first||i===run.last); e.setAttribute('class','person'+(hot?' hot':'')); tx.textContent=on?run.days[i]:''; tx.setAttribute('class','btx'+(hot?' hot':'')); }
  const prior=run.lens.slice(0,fin?run.k:run.k-1);
  if(u>=-0.05) setSim(true, fin?'First match at person <b class="hit">'+run.len+'</b>':'People in the room: <b class="bad">'+shown+'</b>', fin, '', prior.length?'earlier rooms: '+prior.join(', '):''); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- revolver: spin it, or pull again
// Two cylinders side by side with the same two neighbouring bullets. The first pull was an empty click.
// Left: spin, then pull. Right: turn one notch, then pull. Each finished run adds a dot (lime lived, red not).
function revolver(P, T, r) {
  const t0 = simStart(P, T),
    DUR = 3.3;
  const runs = [];
  const st = { k: 0, dl: 0, dr: 0 };
  let t = t0;
  while (t + DUR < simEnd(T) + 0.3 && runs.length < 9) {
    const b = 1 + Math.floor(r() * 4),
      s = Math.floor(r() * 6);
    const dieL = s === b || s === (b + 1) % 6 ? 1 : 0,
      dieR = b === 1 ? 1 : 0;
    st.k++;
    st.dl += dieL;
    st.dr += dieR;
    runs.push({ t0: r3(t), b, s, dieL, dieR, k: st.k });
    t += DUR;
  }
  const sfx = [];
  for (const run of runs) {
    sfx.push([run.t0 + 0.1, 900, 0.05, 30]);
    for (let i = 0; i < 9; i++) sfx.push([run.t0 + 0.6 + i * 0.1, 500 + i * 15, 0.02, 40]);
    sfx.push([run.t0 + 1.9, run.dieL ? 140 : 880, run.dieL ? 0.1 : 0.05, run.dieL ? 6 : 30]);
    sfx.push([run.t0 + 2.0, run.dieR ? 140 : 880, run.dieR ? 0.1 : 0.05, run.dieR ? 6 : 30]);
  }
  const cyl = (cx, id) => {
    const holes = [...Array(6)]
      .map((_, i) => {
        const a = (i * Math.PI) / 3;
        return `<circle class="rh" id="rh${id}${i}" cx="${(Math.sin(a) * 100).toFixed(1)}" cy="${(-Math.cos(a) * 100).toFixed(1)}" r="38"/>`;
      })
      .join('');
    return `<g transform="translate(${cx} 640)"><circle r="160" class="rc"/><g id="rg${id}">${holes}</g><polygon class="rm" points="-18,-186 18,-186 0,-160"/></g>
<g transform="translate(${cx} 880) scale(0.5)">${PERSON('', 'rp' + id)}</g><text class="rl" x="${cx}" y="470" text-anchor="middle">${id ? 'PULL AGAIN' : 'SPIN FIRST'}</text><text class="rt" id="rt${id}" x="${cx}" y="660" text-anchor="middle"></text>`;
  };
  return {
    html: `<svg class="rev" viewBox="0 0 1080 1920" width="1080" height="1920">${cyl(270, 0)}${cyl(810, 1)}<g id="rdots"></g></svg>`,
    css: `.rev{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}.person.hot{fill:${RED}}.person.ok{fill:${LIME}}
.rc{fill:#161616;stroke:#777;stroke-width:8}.rh{fill:#050505;stroke:#bdbdbd;stroke-width:5}.rh.bul{fill:${RED}}
.rm{fill:${LIME}}.rl{fill:#f4f4f4;font:800 44px sans-serif}.rt{font:900 64px sans-serif;stroke:#000;stroke-width:8px;paint-order:stroke}.rt.bad{fill:${RED}}.rt.good{fill:${LIME}}`,
    js: `const RVR=${JSON.stringify(runs)}, RVD=${DUR};
const rvg=[0,1].map(i=>document.getElementById('rg'+i)), rvt=[0,1].map(i=>document.getElementById('rt'+i)), rvp=[0,1].map(i=>document.getElementById('rp'+i));
const rvh=[0,1].map(i=>[...Array(6)].map((_,j)=>document.getElementById('rh'+i+j))), rvdots=document.getElementById('rdots');
const rvease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
function scene(t){
  let run=RVR[0]; for(const x of RVR){ if(t>=x.t0) run=x; }
  const u=t-run.t0, fin=u>=1.9, fin2=u>=2.0;
  const ang=[ -(720+60*run.s)*rvease((u-0.6)/1.1), -60*rvease((u-0.6)/0.4) ];
  const die=[run.dieL,run.dieR];
  [0,1].forEach(i=>{ rvg[i].setAttribute('transform','rotate('+ang[i]+')');
    for(let j=0;j<6;j++) rvh[i][j].setAttribute('class','rh'+((j===run.b||j===(run.b+1)%6)?' bul':''));
    const show=i?fin2:fin; rvt[i].textContent=show?(die[i]?'BANG':'click'):(u<0.5?'click':''); rvt[i].setAttribute('class','rt '+(show?(die[i]?'bad':'good'):'good'));
    rvp[i].setAttribute('class','person'+(show?(die[i]?' hot':' ok'):'')); });
  let d='';
  [0,1].forEach(i=>{ const n=run.k-1+(fin2?1:0); for(let q=0;q<n;q++){ const x=(i?810:270)+(q-4)*38, dd=RVR[q]['die'+(i?'R':'L')]; d+='<circle cx="'+x+'" cy="948" r="12" fill="'+(dd?'${RED}':'${LIME}')+'"/>'; } });
  rvdots.innerHTML=d;
  if(u>=-0.05) setSim(true,'Round <b class="bad">'+run.k+'</b>',false,'',''); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

// ---------------------------------------------------------------- a hundred doors (Monty Hall)
// A hundred doors in a grid. The player picks one (lime ring); the host opens ninety-eight empty doors; the car
// is revealed. Each run shows which of the last two doors held it; no tally is kept.
function doors(P, T, r) {
  const t0 = simStart(P, T),
    N = 100,
    COLS = 20;
  const runs = [];
  const st = { k: 0 };
  let t = t0,
    dur = 3.6;
  while (t + dur < simEnd(T) + 0.3 && runs.length < 6) {
    const c = Math.floor(r() * N),
      p = Math.floor(r() * N);
    let q = c;
    if (p === c) do q = Math.floor(r() * N); while (q === p);
    const order = [...Array(N).keys()].filter((i) => i !== p && i !== q);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    st.k++;
    runs.push({ t0: r3(t), c, p, q, order, win: q === c ? 1 : 0, k: st.k });
    t += dur;
    dur = 3.1;
  }
  const sfx = [];
  for (const run of runs) {
    sfx.push([run.t0 + 0.1, 700, 0.05, 20]);
    for (let i = 0; i < 12; i++) sfx.push([run.t0 + 0.6 + i * 0.1, 400 + i * 20, 0.015, 40]);
    sfx.push([run.t0 + 2.4, 1046.5, 0.07, 6], [run.t0 + 2.5, 1318.5, 0.05, 6]);
  }
  const ds = [...Array(N)]
    .map((_, i) => `<rect class="dr" id="dr${i}" x="${44 + (i % COLS) * 50}" y="${500 + Math.floor(i / COLS) * 82}" width="40" height="64" rx="6"/>`)
    .join('');
  return {
    html: `<svg class="drs" viewBox="0 0 1080 1920" width="1080" height="1920">${ds}<g transform="translate(540 960) scale(0.45)">${PERSON('', 'dp')}</g></svg>`,
    css: `.drs{position:absolute;left:0;top:0;overflow:visible}
.person{fill:#f4f4f4}.dr{fill:#7a5a2c;stroke:#2a1d0c;stroke-width:3}.dr.open{fill:#1a1a1a;stroke:#2a2a2a}
.dr.pick{stroke:${LIME};stroke-width:7;fill:#9b7a40}.dr.other{stroke:#f4f4f4;stroke-width:7;fill:#9b7a40}.dr.car{fill:${LIME};stroke:${LIME}}`,
    js: `const RUNS=${JSON.stringify(runs)}, N=${N};
const drs=[...Array(N)].map((_,i)=>document.getElementById('dr'+i));
function scene(t){
  let run=RUNS[0]; for(const x of RUNS){ if(t>=x.t0) run=x; }
  const u=t-run.t0, opened=Math.max(0,Math.min(98,Math.floor((u-0.6)/0.0116))), rev=u>=2.4;
  const op=new Set(run.order.slice(0,opened));
  for(let i=0;i<N;i++){ let c='dr';
    if(op.has(i)) c+=' open'; else if(u>=0.3&&i===run.p) c+=' pick'; else if(opened>=98&&i===run.q) c+=' other';
    if(rev&&i===run.c) c+=' car'; drs[i].setAttribute('class',c); }
  if(u>=-0.05) setSim(true, rev?(run.win?'Switching wins the car':'Staying wins the car'):'Doors opened: <b class="bad">'+opened+'</b>', rev&&run.win, '', ''); else setSim(false);
}`,
    sfx,
    pops: [],
    ticks: [],
    ok: P.seedOk(st),
    state: st,
  };
}

export const SCENES = { dice, ants, stick, coins, plane, queue, pond, boxes, race, ladder, duel, urn, family, birthday, revolver, doors };
export { esc };
