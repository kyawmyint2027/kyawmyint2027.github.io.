/* Cartoon maker: turns a request into a short story spec and draws it, frame by frame, on a canvas.
   Toon.write(text) -> spec without any AI; Toon.check(spec) -> a safe spec from outside; Toon.draw(g,W,H,spec,t) */
(() => {
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const rnd = n => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };

/* ---- the cast: c fur, b belly, d line, ear shape ---- */
const KIND = {
  rabbit: { c: '#f7f1ea', b: '#ffffff', d: '#7a5a50', ear: 'long', in: '#ffb3bd', my: 'ယုန်လေး', ko: '토끼', en: 'Rabbit', re: /ယုန်|rabbit|bunny|토끼/i },
  bear: { c: '#b9793f', b: '#efcf9f', d: '#5a3218', ear: 'round', in: '#efcf9f', my: 'ဝက်ဝံလေး', ko: '곰', en: 'Bear', re: /ဝက်ဝံ|\bbear|곰/i },
  cat: { c: '#f6a94a', b: '#fff0d8', d: '#7d431a', ear: 'tri', in: '#ffd0b8', my: 'ကြောင်လေး', ko: '고양이', en: 'Cat', re: /ကြောင်(?!း)|\bcat|kitten|고양이/i },
  dog: { c: '#d9b48a', b: '#fff6e8', d: '#6b4526', ear: 'flop', in: '#9a6a3f', my: 'ခွေးလေး', ko: '강아지', en: 'Puppy', re: /ခွေး|\bdog|puppy|강아지|개가/i },
  elephant: { c: '#9fb6cf', b: '#c9d8e8', d: '#4a5f78', ear: 'big', in: '#f3b9c4', my: 'ဆင်လေး', ko: '코끼리', en: 'Elephant', re: /ဆင်(?!း)|elephant|코끼리/i },
  lion: { c: '#f7c257', b: '#fff0c9', d: '#7a4a12', ear: 'mane', in: '#c9762a', my: 'ခြင်္သေ့လေး', ko: '사자', en: 'Lion', re: /ခြင်္သေ့|\blion|사자/i },
  monkey: { c: '#9a6237', b: '#f3cfa2', d: '#4b2a13', ear: 'side', in: '#f3cfa2', my: 'မျောက်လေး', ko: '원숭이', en: 'Monkey', re: /မျောက်|monkey|원숭이/i },
  chick: { c: '#ffdc4a', b: '#fff2a8', d: '#a06a10', ear: 'tuft', in: '#ff9d2e', my: 'ကြက်ကလေး', ko: '병아리', en: 'Chick', re: /ကြက်|chick|병아리|닭/i },
  turtle: { c: '#8ccf6a', b: '#dff3b8', d: '#32632c', ear: 'shell', in: '#c98b4a', my: 'လိပ်ကလေး', ko: '거북이', en: 'Turtle', re: /လိပ်(?!ပြာ)|turtle|tortoise|거북/i },
  fox: { c: '#f2803a', b: '#fff3e6', d: '#7a3210', ear: 'tri', in: '#5a2a18', my: 'မြေခွေးလေး', ko: '여우', en: 'Fox', re: /မြေခွေး|\bfox|여우/i },
  pig: { c: '#ffb9c4', b: '#ffd9df', d: '#a04d62', ear: 'fold', in: '#ff93a6', my: 'ဝက်ကလေး', ko: '돼지', en: 'Pig', re: /ဝက်(?!ဝံ)|\bpig|돼지/i },
  mouse: { c: '#c3bccb', b: '#f1ecf4', d: '#594f66', ear: 'dish', in: '#ffb9c9', my: 'ကြွက်ကလေး', ko: '생쥐', en: 'Mouse', re: /ကြွက်|\bmouse|\bmice|생쥐|쥐가/i }
};
const PLACE = {
  forest: { my: 'တောအုပ်', ko: '숲속', en: 'forest', re: /တော(?!င်)|သစ်ပင်|forest|wood|숲/i, sky: ['#7fd3f2', '#dff6e6'], far: '#8fd0a0', mid: '#5fb56c', ground: ['#8bd05c', '#5fae45'] },
  village: { my: 'ရွာလေး', ko: '마을', en: 'village', re: /ရွာ|village|farm|လယ်|마을|농장/i, sky: ['#8ed6f8', '#fff1d6'], far: '#b9dc94', mid: '#8cc56b', ground: ['#a9d86b', '#7dba4d'] },
  sea: { my: 'ပင်လယ်ကမ်းစပ်', ko: '바닷가', en: 'seaside', re: /ပင်လယ်|ကမ်း|ရေ(?!း)|sea|beach|ocean|바다|해변/i, sky: ['#5cc5f5', '#d8f5ff'], far: '#2f9fd6', mid: '#45b9e6', ground: ['#ffe5a3', '#f3cb78'] },
  snow: { my: 'နှင်းတော', ko: '눈밭', en: 'snowy hill', re: /နှင်း|ဆောင်း|snow|winter|눈밭|눈이|겨울/i, sky: ['#a9cdf0', '#eef6ff'], far: '#cfe2f5', mid: '#b3d0ea', ground: ['#ffffff', '#dbe9f7'] },
  space: { my: 'အာကာသ', ko: '우주', en: 'stars', re: /အာကာသ|လကမ္ဘာ|ကြယ်|space|moon|planet|우주|달나라/i, sky: ['#1b1650', '#5a3a9a'], far: '#7a5cc0', mid: '#9c7ad8', ground: ['#d9cdf5', '#ab98da'] },
  school: { my: 'ကျောင်း', ko: '학교', en: 'school', re: /ကျောင်း|school|학교|유치원/i, sky: ['#93dbf7', '#fff6df'], far: '#ffd9a0', mid: '#f7b56a', ground: ['#a5d873', '#79b850'] }
};
const PROP = ['none', 'apple', 'ball', 'flower', 'star', 'gift', 'cake', 'brush', 'umbrella', 'flag', 'heart', 'book'], ACT = ['stand', 'walk', 'run', 'jump', 'wave', 'dance', 'sleep', 'cry'], MOOD = ['happy', 'sad', 'surprised', 'angry', 'sleepy'];

/* ---- drawing ---- */
let g;
const ell = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); };
const fs = (f, s) => { g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.stroke(); } };
function tri(a, b, c, q) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.quadraticCurveTo(...q, ...a); }

function creature(kind, x, y, S, o) {
  /* x,y: feet. S: height. o: act, mood, flip, talk, t, prop */
  const K = KIND[kind], t = o.t, act = o.act, sleepy = act === 'sleep' || o.mood === 'sleepy', go = act === 'walk' || act === 'run', f = act === 'run' ? 15 : 9;
  let dy = 0, tilt = 0, sq = 1;
  if (act === 'jump') { const k = Math.abs(Math.sin(t * 4.2)); dy = -k * S * .28; sq = 1 + (k < .15 ? -.08 : .04); }
  else if (act === 'dance') { tilt = Math.sin(t * 6) * .12; dy = -Math.abs(Math.sin(t * 6)) * S * .06; }
  else if (go) { dy = -Math.abs(Math.sin(t * f)) * S * .04; tilt = Math.sin(t * f) * .03 + (act === 'run' ? .08 : 0); }
  else sq = 1 + Math.sin(t * 2.4) * .012;
  if (act === 'cry') tilt = Math.sin(t * 9) * .02;
  g.save(); g.translate(x, y);
  ell(0, 0, S * .27 * (1 + dy / S), S * .045); fs('rgba(30,25,60,.18)');
  g.translate(0, dy); g.scale(o.flip ? -1 : 1, 1); g.rotate(tilt); g.scale(1 / sq, sq);
  g.lineWidth = S * .013; g.lineJoin = g.lineCap = 'round';
  const L = K.d, sw = Math.sin(t * f), limb = (px, py, a, b, r, c) => { g.save(); g.translate(px, py); g.rotate(r); ell(0, b * .8, a, b); fs(c || K.c, L); g.restore(); };
  /* tail and back pieces */
  if (kind === 'fox' || kind === 'cat') { g.save(); g.translate(-S * .15, -S * .18); g.rotate(-.5 + Math.sin(t * 3) * .15); tri([0, 0], [-S * .3, S * .06], [-S * .3, -S * .24], [-S * .1, -S * .1]); fs(K.c, L); g.restore(); }
  else if (kind === 'lion' || kind === 'monkey' || kind === 'mouse' || kind === 'elephant') { g.beginPath(); g.moveTo(-S * .13, -S * .15); g.bezierCurveTo(-S * .32, -S * .08, -S * .3, -S * .3 + Math.sin(t * 3) * S * .03, -S * .38, -S * .28); g.lineWidth = S * .032; g.strokeStyle = L; g.stroke(); g.lineWidth = S * .013; }
  else if (kind === 'rabbit' || kind === 'bear' || kind === 'dog') { ell(-S * .17, -S * .15, S * .055, S * .055); fs(K.c, L); }
  if (K.ear === 'shell') { ell(-S * .05, -S * .25, S * .25, S * .23); fs(K.in, L); g.strokeStyle = '#8a5a28'; for (const q of [-.12, .02]) { ell(S * q - S * .05, -S * .27, S * .06, S * .07); g.stroke(); } }
  /* legs, body, arms */
  limb(-S * .085, -S * .1, S * .06, S * .06, go ? sw * .6 : 0); limb(S * .085, -S * .1, S * .06, S * .06, go ? -sw * .6 : 0);
  ell(0, -S * .24, S * .17, S * .18); fs(K.c, L); ell(S * .01, -S * .22, S * .11, S * .125); fs(K.b);
  let la = .55, ra = -.55;
  if (go) { la = .4 + sw * .7; ra = -.4 + sw * .7; } if (act === 'wave') ra = -2.5 + Math.sin(t * 9) * .35; if (act === 'dance' || act === 'jump') { la = 2.2 + Math.sin(t * 6) * .4; ra = -2.2 + Math.sin(t * 6) * .4; } if (act === 'cry') { la = 2.6; ra = -2.6; }
  const hold = o.prop && o.prop !== 'none'; if (hold) ra = -1.25 + Math.sin(t * 2) * .05;
  if (kind === 'chick') { la *= .8; ra *= .8; }
  limb(-S * .14, -S * .33, S * .045, S * .085, la); if (!hold) limb(S * .14, -S * .33, S * .045, S * .085, ra);
  /* head */
  g.save(); g.translate(0, -S * .6); g.rotate(sleepy ? .12 + Math.sin(t * 1.5) * .03 : Math.sin(t * 1.9) * .03 + (o.talk ? Math.sin(t * 7) * .025 : 0));
  const H = S * .25, wig = Math.sin(t * 3.3) * .06, both = fn => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fn(s); g.restore(); } };
  if (K.ear === 'mane') { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; ell(Math.cos(a) * H * 1.06, Math.sin(a) * H * .98, H * .33, H * .33); fs(K.in, L); } }
  both(s => {
    if (K.ear === 'long') { g.translate(H * .42, -H * .75); g.rotate(.12 + wig * s + (o.mood === 'sad' ? .8 : 0)); ell(0, -H * .62, H * .22, H * .74); fs(K.c, L); ell(0, -H * .58, H * .11, H * .55); fs(K.in); }
    else if (K.ear === 'round' || K.ear === 'mane') { ell(H * .7, -H * .74, H * .32, H * .32); fs(K.c, L); ell(H * .7, -H * .72, H * .18, H * .18); fs(K.ear === 'mane' ? '#ffd9a0' : K.in); }
    else if (K.ear === 'dish') { ell(H * .82, -H * .72, H * .52, H * .52); fs(K.c, L); ell(H * .82, -H * .7, H * .35, H * .35); fs(K.in); }
    else if (K.ear === 'side') { ell(H * 1.02, -H * .05, H * .3, H * .32); fs(K.c, L); ell(H * 1.04, -H * .04, H * .17, H * .2); fs(K.in); }
    else if (K.ear === 'tri') { g.beginPath(); g.moveTo(H * .22, -H * .82); g.quadraticCurveTo(H * .6, -H * 1.62, H * .82, -H * 1.5); g.quadraticCurveTo(H * 1.08, -H * 1, H * .93, -H * .38); g.closePath(); fs(K.c, L); g.beginPath(); g.moveTo(H * .45, -H * .85); g.lineTo(H * .77, -H * 1.28); g.lineTo(H * .85, -H * .65); g.closePath(); fs(K.in); }
    else if (K.ear === 'flop') { g.translate(H * .82, -H * .62); g.rotate(-.35 + wig * s); ell(0, H * .42, H * .26, H * .58); fs(K.in, L); }
    else if (K.ear === 'big') { g.translate(H * .85, -H * .1); g.rotate(wig * 1.5 * s); ell(H * .42, 0, H * .62, H * .78); fs(K.c, L); ell(H * .44, H * .04, H * .42, H * .56); fs(K.in); }
    else if (K.ear === 'fold') { g.beginPath(); g.moveTo(H * .3, -H * .85); g.quadraticCurveTo(H * .95, -H * 1.5, H * .98, -H * .72); g.quadraticCurveTo(H * .7, -H * .55, H * .3, -H * .85); fs(K.in, L); }
  });
  if (K.ear === 'tuft') for (const q of [-.25, 0, .25]) { ell(H * q, -H * 1.02, H * .08, H * .22, q); fs(K.c, L); }
  ell(0, 0, H * 1.04, H * .96); fs(K.c, L);
  if (kind === 'monkey') { ell(-H * .33, -H * .12, H * .45, H * .48); fs(K.b); ell(H * .33, -H * .12, H * .45, H * .48); fs(K.b); ell(0, H * .38, H * .66, H * .44); fs(K.b); }
  else if (kind === 'fox' || kind === 'cat' || kind === 'dog') { ell(-H * .4, H * .42, H * .44, H * .36); fs(K.b); ell(H * .4, H * .42, H * .44, H * .36); fs(K.b); }
  else if (kind !== 'chick' && kind !== 'elephant' && kind !== 'turtle' && kind !== 'pig') { ell(0, H * .4, H * .46, H * .33); fs(K.b); }
  if (kind === 'dog') { ell(H * .42, -H * .16, H * .34, H * .36, .3); fs('#b07c48'); }
  /* eyes */
  const shut = sleepy || act === 'cry' || (t * .9 + x * .001) % 3.4 < .13, big = o.mood === 'surprised' ? 1.28 : 1;
  both(s => {
    const ex = H * .4, ey = -H * .08;
    if (shut) { g.beginPath(); g.arc(ex, ey, H * .14, act === 'cry' ? Math.PI * 1.1 : .15, act === 'cry' ? Math.PI * 1.9 : Math.PI - .15); g.lineWidth = H * .07; g.strokeStyle = L; g.stroke(); g.lineWidth = S * .013; }
    else { ell(ex, ey, H * .155 * big, H * .2 * big); fs('#2b1d2e'); ell(ex + H * .05 * s, ey - H * .08 * big, H * .065 * big, H * .075 * big); fs('#fff'); ell(ex - H * .05 * s, ey + H * .09, H * .03, H * .03); fs('#fff'); }
    if (o.mood === 'angry' || o.mood === 'sad' || o.mood === 'surprised') { const k = o.mood === 'angry' ? .14 : o.mood === 'sad' ? -.12 : 0, up = o.mood === 'surprised' ? .14 : 0; g.beginPath(); g.moveTo(ex - H * .17, ey - H * (.28 + up - k)); g.lineTo(ex + H * .17, ey - H * (.28 + up + k)); g.lineWidth = H * .07; g.strokeStyle = L; g.stroke(); g.lineWidth = S * .013; }
    ell(H * .68, H * .24, H * .17, H * .11); fs('rgba(255,110,120,.38)');
    if (act === 'cry') { const k = (t * 1.3 + (s > 0 ? .5 : 0)) % 1; ell(ex + H * .08, ey + H * (.2 + k * .9), H * .07, H * .1); fs(`rgba(80,170,255,${1 - k})`); }
  });
  /* nose and mouth */
  const open = o.talk ? Math.max(0, Math.sin(t * 15) * .6 + Math.sin(t * 23) * .4) : 0, my = H * .44;
  if (kind === 'elephant') { g.beginPath(); g.moveTo(0, H * .12); g.bezierCurveTo(H * .05, H * .7, H * .1, H * .95, H * .42 + Math.sin(t * 2.5) * H * .1, H * .86); g.lineWidth = H * .34; g.strokeStyle = L; g.stroke(); g.lineWidth = H * .28; g.strokeStyle = K.c; g.stroke(); g.lineWidth = S * .013; ell(-H * .3, H * .5, H * .12, H * (.04 + open * .12)); fs('#8a2b3a'); }
  else if (kind === 'chick') { g.beginPath(); g.moveTo(-H * .2, H * .14); g.quadraticCurveTo(0, H * (.02), H * .2, H * .14); g.quadraticCurveTo(0, H * .32, -H * .2, H * .14); fs(K.in, L); if (open > .1) { g.beginPath(); g.moveTo(-H * .15, H * .24); g.quadraticCurveTo(0, H * (.34 + open * .25), H * .15, H * .24); g.closePath(); fs('#d9662a', L); } }
  else {
    if (kind === 'pig') { ell(0, H * .2, H * .26, H * .19); fs(K.in, L); ell(-H * .09, H * .2, H * .04, H * .07); fs(L); ell(H * .09, H * .2, H * .04, H * .07); fs(L); }
    else if (kind !== 'turtle') { ell(0, H * .17, H * .11, H * .08); fs(kind === 'rabbit' || kind === 'mouse' ? '#ff8b9c' : '#3a2430'); }
    if (open > .12 || o.mood === 'surprised') { ell(0, my + H * .1, H * (.15 + open * .06), H * (.08 + (o.mood === 'surprised' && !o.talk ? .1 : open * .2))); fs('#8a2b3a', L); ell(0, my + H * (.15 + open * .1), H * .09, H * .05); fs('#ff8f9c'); }
    else { g.beginPath(); const s = o.mood === 'sad' || act === 'cry' || o.mood === 'angry'; if (s) g.arc(0, my + H * .2, H * .15, Math.PI * 1.2, Math.PI * 1.8); else { g.arc(-H * .11, my - H * .04, H * .12, .1, Math.PI - .4); g.moveTo(H * .01, my + H * .02); g.arc(H * .11, my - H * .04, H * .12, Math.PI - .4 + .3, .1, true); } g.lineWidth = H * .055; g.strokeStyle = L; g.stroke(); g.lineWidth = S * .013; }
  }
  if (sleepy) { g.fillStyle = '#fff'; g.strokeStyle = '#5a6aa0'; for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; g.globalAlpha = 1 - k; g.font = `800 ${H * (.35 + k * .4)}px Figtree,sans-serif`; g.strokeText('z', H * (.9 + k), -H * (.6 + k * 1.3)); g.fillText('z', H * (.9 + k), -H * (.6 + k * 1.3)); } g.globalAlpha = 1; }
  g.restore();
  if (hold) { g.save(); g.translate(S * .27, -S * .36 + Math.sin(t * 2) * S * .008); prop(o.prop, S * .11, t); g.restore(); limb(S * .14, -S * .33, S * .045, S * .085, ra); }
  g.restore();
}
function prop(p, r, t) {
  g.lineWidth = r * .12; g.lineJoin = 'round'; const D = '#4a2a3a';
  if (p === 'apple') { ell(0, 0, r, r * .95); fs('#f0473e', D); ell(-r * .35, -r * .35, r * .2, r * .28, .5); fs('#ffffff99'); g.beginPath(); g.moveTo(0, -r * .8); g.lineTo(r * .1, -r * 1.35); g.strokeStyle = D; g.stroke(); ell(r * .45, -r * 1.15, r * .35, r * .17, -.4); fs('#6cc24a', D); }
  else if (p === 'ball') { g.rotate(t * 2); ell(0, 0, r, r); fs('#4d9bff', D); g.beginPath(); g.arc(0, 0, r, -.5, .5); g.arc(0, 0, r, Math.PI - .5, Math.PI + .5); g.closePath(); fs('#ffd23f', D); }
  else if (p === 'flower') { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * 2); g.strokeStyle = '#4c9a3c'; g.lineWidth = r * .2; g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .42, r * .42); fs('#ff86b5'); } ell(0, 0, r * .4, r * .4); fs('#ffd23f'); }
  else if (p === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .55 : r * 1.2; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); fs('#ffd23f', D); }
  else if (p === 'gift') { g.beginPath(); g.rect(-r, -r * .8, r * 2, r * 1.7); fs('#ff5f7e', D); g.fillStyle = '#ffe07a'; g.fillRect(-r * .2, -r * .8, r * .4, r * 1.7); g.fillRect(-r, -r * .2, r * 2, r * .36); ell(-r * .4, -r * 1.05, r * .4, r * .25, .4); fs('#ffe07a', D); ell(r * .4, -r * 1.05, r * .4, r * .25, -.4); fs('#ffe07a', D); }
  else if (p === 'cake') { g.beginPath(); g.rect(-r * 1.2, -r * .2, r * 2.4, r * 1.1); fs('#ffd9a8', D); g.beginPath(); g.moveTo(-r * 1.2, -r * .2); g.lineTo(-r * 1.2, r * .2); for (let i = 0; i < 4; i++) g.quadraticCurveTo(-r * (.9 - i * .6), r * .55, -r * (.6 - i * .6), r * .2); g.lineTo(r * 1.2, -r * .2); g.closePath(); fs('#ff9ec0', D); g.beginPath(); g.moveTo(0, -r * .2); g.lineTo(0, -r); g.strokeStyle = '#4d9bff'; g.lineWidth = r * .2; g.stroke(); ell(0, -r * 1.25, r * .14, r * (.24 + Math.sin(t * 12) * .04)); fs('#ffb52e'); }
  else if (p === 'brush') { g.rotate(-.5); g.beginPath(); g.rect(-r * .17, -r * .4, r * .34, r * 2.2); fs('#41b6e6', D); g.beginPath(); g.rect(-r * .17, -r * 1.2, r * .75, r * .8); fs('#fff', D); }
  else if (p === 'umbrella') { g.beginPath(); g.moveTo(0, -r * 2.6); g.lineTo(0, r * .6); g.strokeStyle = D; g.stroke(); g.beginPath(); g.arc(0, -r * 2.4, r * 2.6, Math.PI, 0); g.quadraticCurveTo(r * 1.7, -r * 3, r * .85, -r * 2.4); g.quadraticCurveTo(0, -r * 3, -r * .85, -r * 2.4); g.quadraticCurveTo(-r * 1.7, -r * 3, -r * 2.6, -r * 2.4); fs('#ff6b5c', D); }
  else if (p === 'flag') { g.beginPath(); g.moveTo(0, r); g.lineTo(0, -r * 2); g.strokeStyle = D; g.lineWidth = r * .18; g.stroke(); g.beginPath(); g.moveTo(0, -r * 2); g.quadraticCurveTo(r, -r * (2.2 + Math.sin(t * 6) * .2), r * 1.9, -r * 1.7); g.lineTo(r * 1.9, -r * .7); g.quadraticCurveTo(r, -r * (1.1 + Math.sin(t * 6) * .2), 0, -r * .8); g.closePath(); g.lineWidth = r * .12; fs('#ff5f7e', D); }
  else if (p === 'heart') { const k = r * (1 + Math.sin(t * 6) * .08); g.beginPath(); g.moveTo(0, k); g.bezierCurveTo(-k * 1.8, -k * .1, -k * .9, -k * 1.4, 0, -k * .4); g.bezierCurveTo(k * .9, -k * 1.4, k * 1.8, -k * .1, 0, k); fs('#ff4d6d', D); }
  else if (p === 'book') { g.beginPath(); g.moveTo(0, -r * .5); g.lineTo(-r * 1.3, -r * .8); g.lineTo(-r * 1.3, r * .5); g.lineTo(0, r * .8); g.lineTo(r * 1.3, r * .5); g.lineTo(r * 1.3, -r * .8); g.closePath(); fs('#fff8e8', D); g.beginPath(); g.moveTo(0, -r * .5); g.lineTo(0, r * .8); g.strokeStyle = D; g.stroke(); }
}
function cloud(x, y, r, a) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); for (const [p, q, k] of [[0, 0, 1], [-1, .25, .7], [1, .22, .75], [.45, -.35, .75], [-.45, -.25, .65]]) { g.moveTo(x + p * r + k * r, y + q * r); g.arc(x + p * r, y + q * r, k * r, 0, TAU); } g.fill(); }
function tree(x, y, h, c, t, pine) {
  g.fillStyle = '#8a5a35'; g.beginPath(); g.moveTo(x - h * .05, y); g.lineTo(x - h * .035, y - h * .5); g.lineTo(x + h * .035, y - h * .5); g.lineTo(x + h * .05, y); g.fill(); const s = Math.sin(t * .9 + x) * h * .012;
  if (pine) { for (let i = 0; i < 3; i++) { const w = h * (.27 - i * .06), yy = y - h * (.22 + i * .24); g.beginPath(); g.moveTo(x - w, yy); g.quadraticCurveTo(x, yy + h * .05, x + w, yy); g.lineTo(x + s * (i + 1), yy - h * .36); g.closePath(); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(x - w * .5, yy - h * .17); g.lineTo(x + w * .5, yy - h * .17); g.lineTo(x + s * (i + 1), yy - h * .36); g.closePath(); g.fillStyle = 'rgba(255,255,255,.75)'; if (pine === 2) g.fill(); } }
  else { for (const [p, q, r] of [[-.16, -.55, .19], [.16, -.55, .19], [0, -.75, .23], [0, -.55, .2]]) { ell(x + p * h + s, y + q * h, r * h, r * h); fs(c); } ell(x - .07 * h + s, y - .82 * h, .08 * h, .06 * h); fs('rgba(255,255,255,.22)'); }
}
function hill(W, H, base, amp, seed, off, c) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, base - amp * (.5 + .5 * Math.sin((x + off) / W * 5 + seed) * Math.cos((x + off) / W * 2.3 + seed * 2))); g.lineTo(W, H); g.fillStyle = c; g.fill(); }
function house(x, y, s, wall, roof) { g.lineWidth = s * .03; g.strokeStyle = '#6b4a3a'; g.beginPath(); g.rect(x - s * .5, y - s * .6, s, s * .6); fs(wall, '#6b4a3a'); g.beginPath(); g.moveTo(x - s * .65, y - s * .58); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * .65, y - s * .58); g.closePath(); fs(roof, '#6b4a3a'); g.beginPath(); g.rect(x - s * .12, y - s * .34, s * .24, s * .34); fs('#a0673f', '#6b4a3a'); for (const q of [-.33, .33]) { g.beginPath(); g.rect(x + s * (q - .09), y - s * .42, s * .18, s * .18); fs('#fff2b0', '#6b4a3a'); } }

function stage(W, H, sc, t) {
  const P = PLACE[sc.place], m = Math.min(W, H), gy = H * .7, night = sc.time === 'night' || sc.place === 'space', dusk = sc.time === 'sunset', pan = t * m * .012;
  let q = g.createLinearGradient(0, 0, 0, gy); q.addColorStop(0, night && sc.place !== 'space' ? '#1d2b64' : dusk ? '#ff8f6b' : P.sky[0]); q.addColorStop(1, night && sc.place !== 'space' ? '#6f7fc4' : dusk ? '#ffe0a3' : P.sky[1]); g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (night) { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,235,${.4 + .5 * Math.abs(Math.sin(t * 1.5 + i))})`; ell(rnd(i) * W, rnd(i + 70) * gy * .85, m * .003 * (1 + rnd(i + 9)), m * .003 * (1 + rnd(i + 9))); g.fill(); } }
  const sx = W * .82, sy = H * .16, R = m * .085;
  if (sc.place === 'space') { ell(W * .2, H * .2, m * .11, m * .11); fs('#ff9d6b'); ell(W * .2, H * .2, m * .19, m * .035, -.3); g.lineWidth = m * .012; g.strokeStyle = '#ffd9a0'; g.stroke(); ell(sx, sy + R, R * .7, R * .7); fs('#63c7e8'); }
  else if (night) { ell(sx, sy, R, R); fs('#fff6cf'); ell(sx - R * .3, sy - R * .2, R * .16, R * .16); fs('#e8dcae'); ell(sx + R * .3, sy + R * .3, R * .22, R * .22); fs('#e8dcae'); }
  else { q = g.createRadialGradient(sx, sy, R * .5, sx, sy, R * 3); q.addColorStop(0, 'rgba(255,240,160,.8)'); q.addColorStop(1, 'rgba(255,240,160,0)'); g.fillStyle = q; g.fillRect(sx - R * 3, sy - R * 3, R * 6, R * 6); ell(sx, sy, R, R); fs('#ffe26a'); }
  if (sc.place !== 'space') for (let i = 0; i < 4; i++) cloud(((rnd(i + 3) * 1.3 * W + t * m * (.012 + .008 * i)) % (W * 1.3)) - W * .15, H * (.1 + .09 * i), m * (.045 + .015 * rnd(i)), night ? .25 : .9);
  if (sc.place === 'sea') { g.fillStyle = P.far; g.fillRect(0, gy - H * .16, W, H * .2); for (let j = 0; j < 5; j++) { g.beginPath(); for (let x = -40; x < W + 40; x += 40) { const y = gy - H * (.13 - j * .035) + Math.sin(t * 1.5 + x / 60 + j) * m * .005; g.moveTo(x + (j % 2) * 20 + Math.sin(t + j) * 10, y); g.quadraticCurveTo(x + 10 + (j % 2) * 20, y - m * .012, x + 24 + (j % 2) * 20, y); } g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = m * .005; g.stroke(); } const bx = (W * .2 + t * m * .03) % (W * 1.2), by = gy - H * .12 + Math.sin(t * 1.7) * m * .008; g.beginPath(); g.moveTo(bx - m * .07, by); g.lineTo(bx + m * .07, by); g.lineTo(bx + m * .045, by + m * .035); g.lineTo(bx - m * .045, by + m * .035); g.closePath(); fs('#c9573c'); g.beginPath(); g.moveTo(bx, by - m * .005); g.lineTo(bx, by - m * .13); g.lineTo(bx + m * .06, by - m * .02); g.closePath(); fs('#fff'); }
  else { hill(W, H, gy - H * .06, H * .16, 1.3, pan * .3, night && sc.place !== 'space' ? '#3f5a8c' : P.far); hill(W, H, gy - H * .01, H * .1, 3.1, pan * .7, night && sc.place !== 'space' ? '#34507a' : P.mid); }
  if (sc.place === 'forest') for (let i = 0; i < 7; i++) tree(W * (i / 6) + m * (rnd(i + 5) - .5) * .1, gy + H * .015, m * (.34 + rnd(i + 20) * .16), night ? '#2f6a55' : ['#4fae57', '#6cc063', '#3f9c5a'][i % 3], t);
  if (sc.place === 'snow') for (let i = 0; i < 6; i++) tree(W * (i / 5) + m * (rnd(i + 5) - .5) * .1, gy + H * .02, m * (.32 + rnd(i + 20) * .16), '#4f9a80', t, 2);
  if (sc.place === 'village') { house(W * .16, gy + H * .01, m * .25, '#fff0d2', '#e8694a'); house(W * .52, gy - H * .01, m * .19, '#dff0ff', '#5a8fd6'); house(W * .88, gy + H * .01, m * .23, '#ffe0e6', '#8a6fd0'); }
  if (sc.place === 'school') { const s = m * .36, x = W * .5, y = gy; g.lineWidth = m * .006; g.beginPath(); g.rect(x - s, y - s * .75, s * 2, s * .75); fs('#ffe7b8', '#8a5a3a'); g.beginPath(); g.rect(x - s * .3, y - s * 1.05, s * .6, s * 1.05); fs('#ffd28a', '#8a5a3a'); g.beginPath(); g.moveTo(x - s * .4, y - s * 1.04); g.lineTo(x, y - s * 1.4); g.lineTo(x + s * .4, y - s * 1.04); g.closePath(); fs('#e8694a', '#8a5a3a'); ell(x, y - s * .82, s * .12, s * .12); fs('#fff', '#8a5a3a'); for (const k of [-.8, -.5, .5, .8]) { g.beginPath(); g.rect(x + s * k - s * .09, y - s * .55, s * .18, s * .25); fs('#9fdcf5', '#8a5a3a'); } tree(W * .06, gy + H * .02, m * .38, '#5fb85c', t); tree(W * .95, gy + H * .02, m * .42, '#4fae57', t); }
  q = g.createLinearGradient(0, gy, 0, H); q.addColorStop(0, night && sc.place !== 'space' ? '#4a7a6a' : P.ground[0]); q.addColorStop(1, night && sc.place !== 'space' ? '#2f5a52' : P.ground[1]); g.fillStyle = q; g.beginPath(); g.moveTo(0, gy + H * .01); g.quadraticCurveTo(W * .5, gy - H * .02, W, gy + H * .01); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  if (sc.place === 'space') for (let i = 0; i < 7; i++) { ell(rnd(i + 31) * W, gy + H * (.05 + rnd(i + 41) * .22), m * .05 * (1 + rnd(i)), m * .015 * (1 + rnd(i))); fs('rgba(90,70,150,.28)'); }
  else if (sc.place === 'sea') for (let i = 0; i < 9; i++) { ell(rnd(i + 31) * W, gy + H * (.06 + rnd(i + 41) * .2), m * .012, m * .008); fs(['#ff9d8a', '#fff', '#e8a860'][i % 3]); }
  else if (sc.place !== 'snow') for (let i = 0; i < 26; i++) { const x = rnd(i + 31) * W, y = gy + H * (.03 + rnd(i + 41) * .26), s = m * .018, w = Math.sin(t * 2 + i) * s * .3; if (i % 3) { g.beginPath(); g.moveTo(x - s * .4, y); g.quadraticCurveTo(x - s * .4 + w, y - s, x - s * .7 + w, y - s * 1.3); g.moveTo(x, y); g.quadraticCurveTo(x + w, y - s * 1.1, x + w, y - s * 1.7); g.moveTo(x + s * .4, y); g.quadraticCurveTo(x + s * .4 + w, y - s, x + s * .8 + w, y - s * 1.2); g.strokeStyle = 'rgba(40,110,50,.5)'; g.lineWidth = m * .004; g.stroke(); } else { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ell(x + w + Math.cos(a) * s * .4, y - s + Math.sin(a) * s * .4, s * .3, s * .3); fs(['#ff8fb8', '#fff', '#ffd84a', '#b48cff'][i % 4]); } ell(x + w, y - s, s * .22, s * .22); fs('#ffb52e'); } }
  if (sc.rain) { g.strokeStyle = 'rgba(210,235,255,.75)'; g.lineWidth = m * .004; g.beginPath(); for (let i = 0; i < 90; i++) { const x = rnd(i) * W, y = ((rnd(i + 99) + t * 1.6) % 1) * H; g.moveTo(x, y); g.lineTo(x - m * .01, y + m * .035); } g.stroke(); g.fillStyle = 'rgba(60,80,120,.18)'; g.fillRect(0, 0, W, H); }
  if (sc.place === 'snow') { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { ell((rnd(i) * W + Math.sin(t + i) * m * .02), ((rnd(i + 99) + t * .09) % 1) * H, m * .005 * (1 + rnd(i)), m * .005 * (1 + rnd(i))); g.fill(); } }
}

function draw(G, W, H, spec, T) {
  g = G; g.save(); let k = 0, t = T; while (k < spec.scenes.length - 1 && t >= spec.scenes[k].sec) { t -= spec.scenes[k].sec; k++; }
  const sc = spec.scenes[k], tall = H > W, n = sc.actors.length, S = Math.min(H * (tall ? .3 : .5), W * (n > 2 ? .3 : n > 1 ? (tall ? .5 : .42) : (tall ? .72 : .5))), z = 1.02 + .05 * clamp(t / sc.sec, 0, 1);
  g.translate(W / 2, H * .6); g.scale(z, z); g.translate(-W / 2, -H * .6); stage(W, H, sc, t);
  const slot = n === 1 ? [.5] : n === 2 ? [.29, .71] : [.2, .5, .8];
  const order = sc.actors.map((a, i) => i).sort((a, b) => (a === sc.say) - (b === sc.say));
  for (const i of order) { const a = sc.actors[i], go = a.act === 'walk' || a.act === 'run'; let x = slot[i] * W; if (go) x += W * (a.act === 'run' ? .2 : .1) * (t / sc.sec - .5) * (n === 1 ? 2 : 1); const inn = clamp(t / .5, 0, 1), flip = go ? false : x > W * .52;
    creature(a.kind, x, H * (tall ? .8 : .88) + (i % 2 ? S * .02 : 0), S * (a.small ? .72 : 1) * (.9 + .1 * (1 - (1 - inn) ** 3)), { act: a.act, mood: a.mood, prop: a.prop, flip, talk: sc.say === i && t > .3 && t < sc.sec - .5, t: t + i * .7 }); }
  if (sc.hearts) for (let i = 0; i < 10; i++) { const q = (t * .35 + rnd(i)) % 1; g.save(); g.globalAlpha = 1 - q; g.translate(W * (.2 + .6 * rnd(i + 7)), H * (.75 - q * .6)); prop('heart', Math.min(W, H) * .02 * (1 + rnd(i)), t); g.restore(); }
  g.restore(); const F = .3, a = Math.max(k ? 1 - t / F : 1 - T / .5, 1 - (sc.sec - t) / F); if (a > 0) { g.globalAlpha = clamp(a, 0, 1); g.fillStyle = '#fff6df'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

/* ---- stories written here, for when no AI is at hand ---- */
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 > 0; };
const fill = (s, l, N) => s.replace(/\{([ABP])(?::([^}]+))?\}/g, (_, k, j) => { const w = N[k][l]; if (!j) return w; const [x, y] = j.split('/'); return w + (jong(w) ? x : y); });
const A = (act, mood = 'happy', prop = 'none') => ({ act, mood, prop });
/* each row: actor A, actor B (or 0), who speaks, extras, Burmese, Korean, English */
const TALE = {
  share: { re: /မျှဝေ|ဝေမျှ|share|sharing|나누|나눠/i, t: ['မျှဝေခြင်းရဲ့ ပျော်ရွှင်မှု', '나누면 더 행복해', 'The joy of sharing'], s: [
    [A('walk'), 0, -1, {}, 'တစ်ခါက {P}မှာ {A} နေထိုင်ပါတယ်။', '옛날 {P}에 {A:이/가} 살았어요.', 'Once upon a time, {A} lived in the {P}.'],
    [A('jump', 'happy', 'apple'), 0, 0, {}, '“ဝါး၊ ပန်းသီးအကြီးကြီး တွေ့ပြီ” လို့ {A}က ပြောပါတယ်။', '"와, 커다란 사과다!" {A:이/가} 말했어요.', '"Wow, a big apple!" said {A}.'],
    [A('stand', 'happy', 'apple'), A('stand', 'sad'), 1, {}, '{B}က “ငါ ဗိုက်ဆာလိုက်တာ” လို့ တိုးတိုးလေး ပြောပါတယ်။', '{B:이/가} "배가 고파요." 하고 말했어요.', '{B} whispered, "I am so hungry."'],
    [A('stand', 'surprised', 'apple'), A('stand', 'sad'), -1, {}, '{A}က ခဏ စဉ်းစားလိုက်ပါတယ်။', '{A:은/는} 잠시 생각했어요.', '{A} stopped to think.'],
    [A('stand', 'happy', 'apple'), A('jump', 'happy', 'apple'), 0, {}, '“လာ၊ အတူတူ တစ်ဝက်စီ စားကြမယ်” လို့ {A}က ပြောပါတယ်။', '"우리 반씩 나눠 먹자!" {A:이/가} 말했어요.', '"Come, let us have half each!" said {A}.'],
    [A('dance'), A('dance'), -1, { hearts: true }, 'နှစ်ယောက်လုံး အရမ်း ပျော်သွားကြပါတယ်။', '둘은 정말 행복했어요.', 'They were both so happy.'],
    [A('wave'), A('wave'), -1, { time: 'sunset' }, 'မျှဝေရင် ပျော်ရွှင်မှုက နှစ်ဆ ဖြစ်လာတယ်နော်။', '나누면 기쁨이 두 배가 된답니다.', 'When we share, joy grows twice as big.']] },
  brave: { re: /ရဲရင့်|သတ္တိ|ကြောက်|brave|courage|afraid|용기|용감|무서/i, t: ['ရဲရင့်တဲ့ နှလုံးသား', '용감한 마음', 'A brave little heart'], s: [
    [A('sleep', 'sleepy'), 0, -1, { time: 'night' }, 'ညတစ်ညမှာ {P}က {A} အိပ်မပျော်ပါဘူး။', '어느 밤, {P}의 {A:은/는} 잠이 오지 않았어요.', 'One night in the {P}, {A} could not sleep.'],
    [A('stand', 'surprised'), 0, 0, { time: 'night' }, '“အဲဒါ ဘာသံလဲ” လို့ {A}က ကြောက်ကြောက်နဲ့ မေးပါတယ်။', '"저게 무슨 소리지?" {A:이/가} 깜짝 놀랐어요.', '"What was that sound?" asked {A}.'],
    [A('stand', 'surprised'), A('cry', 'sad'), 1, { time: 'night' }, '{B}က လမ်းပျောက်ပြီး ငိုနေတာပါ။', '{B:이/가} 길을 잃고 울고 있었어요.', '{B} was lost and crying.'],
    [A('wave', 'happy'), A('stand', 'sad'), 0, { time: 'night' }, '“မကြောက်နဲ့၊ ငါ လိုက်ပို့ပေးမယ်” လို့ {A}က ပြောပါတယ်။', '"걱정 마, 내가 데려다줄게!" {A:이/가} 말했어요.', '"Do not worry, I will take you home," said {A}.'],
    [A('walk', 'happy', 'star'), A('walk'), -1, { time: 'night' }, 'ကြယ်လေးတွေက လမ်းပြပေးကြပါတယ်။', '별들이 길을 밝혀 주었어요.', 'The stars lit up the way.'],
    [A('jump'), A('jump'), 1, { time: 'sunset' }, '“ကျေးဇူးတင်ပါတယ်၊ နင် တကယ် သတ္တိရှိတာပဲ”', '"고마워! 너는 정말 용감해!"', '"Thank you! You are so brave!"'],
    [A('dance'), A('wave'), -1, { hearts: true }, 'ကြောက်နေပေမယ့် ကူညီတာက တကယ့် သတ္တိပါ။', '무서워도 돕는 것이 진짜 용기예요.', 'Helping even when we are scared is real courage.']] },
  clean: { re: /သွားတိုက်|သန့်ရှင်း|လက်ဆေး|သွား.*တိုက်|brush|teeth|clean|wash|양치|이를? 닦|손 ?씻/i, t: ['သွားတိုက်ကြစို့', '이를 닦아요', 'Let us brush our teeth'], s: [
    [A('wave', 'happy', 'cake'), 0, -1, {}, '{A}က ကိတ်မုန့်ကို အရမ်း ကြိုက်ပါတယ်။', '{A:은/는} 케이크를 아주 좋아해요.', '{A} loves cake very much.'],
    [A('sleep', 'sleepy'), 0, 0, { time: 'night' }, '“သွားမတိုက်တော့ဘူး၊ အိပ်ချင်ပြီ” လို့ {A}က ပြောပါတယ်။', '"이는 안 닦을래. 졸려." {A:이/가} 말했어요.', '"No brushing tonight. I am sleepy," said {A}.'],
    [A('cry', 'sad'), 0, 0, {}, 'မနက်ရောက်တော့ “အား၊ သွားနာတယ်” လို့ ငိုပါတယ်။', '아침이 되자 "아야, 이가 아파!" 하고 울었어요.', 'In the morning, "Ouch, my tooth hurts!"'],
    [A('stand', 'sad'), A('wave', 'happy', 'brush'), 1, {}, '{B}က “နေ့တိုင်း သွားတိုက်ရင် မနာတော့ဘူး” လို့ ပြောပါတယ်။', '{B:이/가} "매일 닦으면 안 아파." 하고 말했어요.', '{B} said, "Brush every day and it will not hurt."'],
    [A('dance', 'happy', 'brush'), A('dance', 'happy', 'brush'), -1, {}, 'အပေါ်၊ အောက်၊ ရှေ့၊ နောက် အတူတူ တိုက်ကြပါတယ်။', '위로 아래로, 함께 치카치카!', 'Up and down, they brushed together.'],
    [A('jump', 'happy', 'star'), A('jump'), 0, {}, '“ကြည့်ပါ၊ ငါ့သွားတွေ လင်းလက်နေပြီ”', '"봐! 내 이가 반짝반짝해!"', '"Look, my teeth are shining!"'],
    [A('wave'), A('wave'), -1, { time: 'sunset' }, 'မနက်ရော ညရော သွားတိုက်ကြမယ်နော်။', '아침저녁으로 꼭 이를 닦아요.', 'Brush every morning and every night.']] },
  race: { re: /ပြိုင်|အပြေး|race|경주|달리기/i, t: ['အပြေးပြိုင်ပွဲ', '달리기 시합', 'The big race'], s: [
    [A('dance'), A('stand'), 0, {}, '“ငါက အမြန်ဆုံးပဲ” လို့ {A}က ကြွားပါတယ်။', '"내가 제일 빨라!" {A:이/가} 자랑했어요.', '"I am the fastest!" said {A}.'],
    [A('stand', 'surprised'), A('wave', 'happy', 'flag'), 1, {}, '{B}က “ဒါဆို ပြိုင်ကြည့်ရအောင်” လို့ ပြောပါတယ်။', '{B:이/가} "그럼 시합하자!" 하고 말했어요.', '{B} said, "Then let us race."'],
    [A('run'), 0, -1, {}, '{A}က လေလို ပြေးသွားပါတယ်။', '{A:은/는} 바람처럼 달렸어요.', '{A} ran like the wind.'],
    [A('sleep', 'sleepy'), 0, 0, {}, '“ခဏလေး အိပ်လိုက်ဦးမယ်” ဆိုပြီး အိပ်ပျော်သွားပါတယ်။', '"조금만 자야지." 하고 잠이 들었어요.', '"Just a little nap," and {A} fell asleep.'],
    [0, A('walk'), -1, {}, '{B}ကတော့ မရပ်မနား ဖြည်းဖြည်း လျှောက်ပါတယ်။', '{B:은/는} 쉬지 않고 천천히 걸었어요.', '{B} kept walking, slow and steady.'],
    [A('stand', 'surprised'), A('jump', 'happy', 'flag'), -1, { hearts: true }, 'နောက်ဆုံးမှာ {B}က အနိုင်ရသွားပါတယ်။', '마침내 {B:이/가} 이겼어요!', 'In the end, {B} won the race!'],
    [A('wave'), A('wave'), -1, { time: 'sunset' }, 'ဇွဲရှိရင် ဘယ်သူမဆို အောင်မြင်နိုင်ပါတယ်။', '포기하지 않으면 누구나 해낼 수 있어요.', 'Never give up, and you can do it too.']] },
  friend: { re: /မိတ်ဆွေ|သူငယ်ချင်း|friend|친구|우정|ကူညီ|help|도와/i, t: ['သူငယ်ချင်းကောင်း', '좋은 친구', 'A good friend'], s: [
    [A('stand', 'sad'), 0, -1, {}, '{P}မှာ {A} တစ်ယောက်တည်း ရှိနေပါတယ်။', '{P}에 {A:이/가} 혼자 있었어요.', '{A} was all alone in the {P}.'],
    [A('stand', 'surprised'), A('wave', 'happy', 'ball'), 1, {}, '“မင်္ဂလာပါ၊ အတူကစားမလား” လို့ {B}က မေးပါတယ်။', '"안녕! 같이 놀래?" {B:이/가} 물었어요.', '"Hello! Shall we play?" asked {B}.'],
    [A('jump', 'happy', 'ball'), A('jump'), -1, {}, 'သူတို့ ဘောလုံး ကစားကြပါတယ်။', '둘은 신나게 공놀이를 했어요.', 'They played ball together.'],
    [A('stand', 'surprised'), A('cry', 'sad'), -1, { rain: true }, 'ရုတ်တရက် မိုးရွာပြီး {B} ငိုပါတယ်။', '갑자기 비가 와서 {B:이/가} 울었어요.', 'Suddenly it rained, and {B} cried.'],
    [A('stand', 'happy', 'umbrella'), A('stand'), 0, { rain: true }, '“ငါ့ထီးအောက်ကို လာပါ” လို့ {A}က ပြောပါတယ်။', '"내 우산 속으로 들어와!" {A:이/가} 말했어요.', '"Come under my umbrella," said {A}.'],
    [A('dance'), A('dance'), -1, { hearts: true }, 'မိုးတိတ်သွားတော့ အတူ ကခုန်ကြပါတယ်။', '비가 그치자 함께 춤을 췄어요.', 'When the rain stopped, they danced.'],
    [A('wave'), A('wave'), -1, { time: 'sunset' }, 'သူငယ်ချင်းကောင်းဆိုတာ ခက်ခဲချိန်မှာ ဘေးမှာ ရှိတဲ့သူပါ။', '좋은 친구는 힘들 때 곁에 있어 줘요.', 'A good friend stays by your side.']] }
};
const secs = l => clamp(Math.max([...(l.my || '')].length * .085, [...(l.ko || '')].length * .16, [...(l.en || '')].length * .065) + 1.4, 3, 9);
function write(q, o = {}) {
  q = q || ''; const found = Object.keys(KIND).map(k => [k, q.search(KIND[k].re)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const theme = o.theme || Object.keys(TALE).find(k => TALE[k].re.test(q)) || ['friend', 'share', 'brave'][q.length % 3], T = TALE[theme];
  const a = o.a || found[0] || (theme === 'race' ? 'rabbit' : 'cat'), b = o.b || found.find(k => k !== a) || (theme === 'race' && a !== 'turtle' ? 'turtle' : a === 'bear' ? 'rabbit' : 'bear');
  const place = o.place || Object.keys(PLACE).find(k => PLACE[k].re.test(q)) || 'forest', nm = k => ({ my: KIND[k].my, ko: KIND[k].ko, en: KIND[k].en });
  const N = { A: nm(a), B: nm(b), P: PLACE[place] };
  return { title: { my: T.t[0], ko: T.t[1], en: T.t[2] }, scenes: T.s.map(([p, r, say, x, my, ko, en]) => { const act = [p && { kind: a, ...p }, r && { kind: b, ...r }].filter(Boolean), line = { my: fill(my, 'my', N), ko: fill(ko, 'ko', N), en: fill(en, 'en', N) }; return { place, time: 'day', ...x, actors: act, say: act.length === 1 && say > 0 ? 0 : say, line, sec: secs(line) }; }) };
}
function check(s) {
  const pick = (v, l, d) => l.includes(v) ? v : d, txt = x => { const o = {}; for (const l of ['my', 'ko', 'en']) if (x && typeof x[l] === 'string' && x[l].trim()) o[l] = x[l].trim().slice(0, 200); return o; };
  if (!s || !Array.isArray(s.scenes)) return null;
  const scenes = s.scenes.slice(0, 40).map(c => { if (!c || typeof c !== 'object') return null; const line = txt(c.line), actors = (Array.isArray(c.actors) ? c.actors : []).slice(0, 3).filter(a => a && KIND[a.kind]).map(a => ({ kind: a.kind, act: pick(a.act, ACT, 'stand'), mood: pick(a.mood, MOOD, 'happy'), prop: pick(a.prop, PROP, 'none'), small: a.small === true })); if (!actors.length || !Object.keys(line).length) return null; return { place: pick(c.place, Object.keys(PLACE), 'forest'), time: pick(c.time, ['day', 'night', 'sunset'], 'day'), rain: c.rain === true, hearts: c.hearts === true, actors, say: Number.isInteger(c.say) && c.say >= 0 && c.say < actors.length ? c.say : -1, line, sec: secs(line) }; }).filter(Boolean);
  return scenes.length ? { title: txt(s.title), scenes } : null;
}
window.Toon = { KIND, PLACE, TALE, PROP, ACT, MOOD, draw, write, check, length: s => s.scenes.reduce((a, c) => a + c.sec, 0) };
})();
