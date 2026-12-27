/* AI voices made on this device. Burmese: Meta MMS (one speaker, 38 MB, CC BY-NC 4.0). Korean and English: Supertonic 2 (ten speakers, 262 MB, OpenRAIL),
   or the small MMS models on phones. Other characters are the same speakers with pitch and pace changed.
   AIVoice.say(lang, voice, text, {light, on(progress 0..1)}) -> {pcm, sr}; AIVoice.fit({pcm,sr}, faster); AIVoice.stop() */
window.AIVoice = (function () {
  const HF = 'https://huggingface.co/', ST = 'onnx-community/Supertonic-TTS-2-ONNX', MMS = { my: ['bernettorlando/mms-tts-mya-ONNX-q8', 180], ko: ['Xenova/mms-tts-kor', 151], en: ['Xenova/mms-tts-eng', 84] };
  /* key: Burmese name, Supertonic speaker, its pitch change, pace, target pitch (Hz) for MMS, group */
  const G = ['ကလေးအသံ', 'လူငယ်အသံ', 'လူကြီးအသံ', 'အဘိုးအဘွားအသံ', 'ကာတွန်းအသံ'];
  const V = { kid: ['ကောင်မလေး', 'F2', 1.2, 1.02, 252, 0], boy: ['ကောင်လေး', 'F1', 1.17, 1.04, 230, 0], baby: ['ကလေးပေါက်စ', 'F5', 1.48, .95, 298, 0],
    teenw: ['မိန်းကလေး', 'F4', 1.07, 1.03, 214, 1], teenm: ['ယောက်ျားလေး', 'M3', 1.1, 1.03, 160, 1],
    w1: ['အမျိုးသမီး ၁', 'F1', 1, 1, 180, 2], w2: ['အမျိုးသမီး ၂', 'F2', 1, 1, 196, 2], w3: ['အမျိုးသမီး ၃', 'F3', 1, 1, 0, 2], w4: ['အမျိုးသမီး ၄', 'F4', 1, 1, 0, 2], w5: ['အမျိုးသမီး ၅', 'F5', 1, 1, 0, 2],
    m1: ['အမျိုးသား ၁', 'M1', 1, 1, 142, 2], m2: ['အမျိုးသား ၂', 'M2', 1, .97, 126, 2], m3: ['အမျိုးသား ၃', 'M3', 1, 1, 0, 2], m4: ['အမျိုးသား ၄', 'M4', 1, 1, 0, 2], m5: ['အမျိုးသား ၅', 'M5', 1, 1, 0, 2],
    granny: ['အဘွား', 'F3', .92, .87, 166, 3], grandpa: ['အဘိုး', 'M4', .9, .85, 116, 3],
    toon: ['ကာတွန်းကောင်လေး', 'F5', 1.36, 1.08, 278, 4], mouse: ['ကြွက်ကလေး', 'F2', 1.65, 1.15, 330, 4], giant: ['ဘီလူးကြီး', 'M5', .78, .92, 104, 4] };
  const UA = navigator.userAgent || '', phone = /Android|iPhone|iPad|iPod|Mobile/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), /* a computer with a touch screen is not a phone */
    cores = navigator.hardwareConcurrency || 4;
  const list = (lang, light) => Object.keys(V).filter(k => lang !== 'my' && !light || V[k][4]).map(k => [k, V[k][0], G[V[k][5]]]);

  /* ---------- text the models can read ---------- */
  const MD = ['သုည', 'တစ်', 'နှစ်', 'သုံး', 'လေး', 'ငါး', 'ခြောက်', 'ခုနစ်', 'ရှစ်', 'ကိုး'], ML = { A: 'အေ', B: 'ဘီ', C: 'စီ', D: 'ဒီ', E: 'အီး', F: 'အက်ဖ်', G: 'ဂျီ', H: 'အိတ်ချ်', I: 'အိုင်', J: 'ဂျေ', K: 'ကေ', L: 'အယ်လ်', M: 'အမ်', N: 'အန်', O: 'အို', P: 'ပီ', Q: 'ကျူ', R: 'အာ', S: 'အက်စ်', T: 'တီ', U: 'ယူ', V: 'ဗွီ', W: 'ဒဗလျူ', X: 'အိတ်စ်', Y: 'ဝိုင်', Z: 'ဇက်' };
  function myNum(s) { let [a, b] = s.replace(/,/g, '').split('.'); a = a.replace(/^0+(?=\d)/, ''); let o = '';
    if (a.length > 8) o = [...a].map(d => MD[d]).join(''); else { const n = +a; if (!n) o = MD[0]; let r = n; for (const [v, w, j] of [[1e6, 'သန်း', ''], [1e5, 'သိန်း', ''], [1e4, 'သောင်း', ''], [1e3, 'ထောင်', '့'], [100, 'ရာ', '့'], [10, 'ဆယ်', '့']]) { const k = Math.floor(r / v); if (!k) continue; r %= v; o += (v === 10 && n < 20 && r ? '' : k > 9 ? myNum(String(k)) : MD[k]) + (j && r ? w.replace('်', '') + (w === 'ရာ' ? '့' : '့်') : w); } if (r) o += MD[r]; }
    return b ? o + 'ဒသမ' + [...b].map(d => MD[d]).join('') : o; }
  const KD = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  function koNum(s) { let n = parseInt(s.replace(/,/g, ''), 10); if (!n) return KD[0]; if (n >= 1e12) return [...String(n)].map(d => KD[d]).join(''); const g = []; while (n) { g.push(n % 1e4); n = Math.floor(n / 1e4); } return g.map((q, i) => { if (!q) return ''; let o = ''; [[1000, '천'], [100, '백'], [10, '십'], [1, '']].forEach(([v, w]) => { const k = Math.floor(q / v) % 10; if (k) o += (k === 1 && w ? '' : KD[k]) + w; }); if (i === 1 && o === '일') o = ''; return o + ['', '만', '억'][i]; }).reverse().join(''); }
  const E1 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), E2 = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  function enNum(n) { n = +n; if (n < 20) return E1[n]; if (n < 100) return E2[n / 10 | 0] + (n % 10 ? ' ' + E1[n % 10] : ''); for (const [v, w] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']]) if (n >= v) return enNum(Math.floor(n / v)) + ' ' + w + (n % v ? ' ' + enNum(n % v) : ''); return ''; }
  /* Hangul to the plain Latin spelling the small Korean model was trained on */
  const KI = 'g kk n d tt r m b pp s ss _ j jj c k t p h'.split(' ').map(x => x === '_' ? '' : x === 'c' ? 'ch' : x), KV = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' '), KF = '_ g kk gs n nj nh d l lg lm lb ls lt lp lh m b bs s ss ng j ch k t p h'.split(' ').map(x => x === '_' ? '' : x);
  const roman = s => s.replace(/[가-힣]/g, c => { const n = c.charCodeAt(0) - 0xac00; return KI[n / 588 | 0] + KV[(n % 588) / 28 | 0] + KF[n % 28]; });
  function pieces(lang, text, big) { /* -> [[text, pause after it], ...] */
    let s = text.normalize('NFC').replace(/\p{Extended_Pictographic}|\ufe0f|\u200d|\u200b/gu, ' ');
    if (lang === 'my') { s = s.replace(/[၀-၉]/g, c => c.charCodeAt(0) - 0x1040).replace(/\$\s?([\d.,]*\d)/g, '$1 ဒေါ်လာ').replace(/%/g, ' ရာခိုင်နှုန်း ').replace(/\d[\d,]*(\.\d+)?/g, myNum).replace(/\b[A-Z]{1,5}\b/g, w => [...w].map(c => ML[c]).join('')).replace(/၏/g, 'အိ').replace(/၍/g, 'ရွေ့').replace(/၌/g, 'နိုက်').replace(/[A-Za-z]+/g, ' '); }
    else if (big) s = s.replace(/(\d),(?=\d)/g, '$1');
    else s = lang === 'ko' ? roman(s.replace(/\d[\d,]*/g, koNum)).toLowerCase() : s.replace(/(\d),(?=\d)/g, '$1').replace(/\d{1,12}/g, n => ' ' + enNum(n) + ' ').toLowerCase();
    const o = []; for (const m of s.matchAll(/((?:[^။၊.!?…,;:\n]|(?<=\d)[.,:](?=\d))+)([။၊.!?…,;:\n]*)/g)) { let t = m[1].replace(/\s+/g, ' ').trim(); if (!/[\p{L}\p{N}]/u.test(t)) continue; const end = /[။.!?…\n]/.test(m[2]); if (big) t += /\?/.test(m[2]) ? '?' : /!/.test(m[2]) ? '!' : end ? '.' : m[2] ? ',' : ''; const l = o[o.length - 1]; if (l && ([...l[0]].length < 9 || big && !l[2] && l[0].length + t.length < 180)) { l[0] += ' ' + t; l[1] = end ? .32 : .14; l[2] = end; } else o.push([t, end ? .32 : .14, end]); }
    return o; }
  const dropped = t => (t.replace(/\b[A-Z]{1,5}\b/g, '').match(/[A-Za-z]{2,}/g) || []).length;

  /* ---------- workers ---------- */
  const SRC = `import{pipeline,env}from'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';env.allowLocalModels=false;let P=null;
function trim(x,sr){const n=Math.round(sr*.01);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));const th=pk*.025;let a=0,b=x.length;while(a<b&&Math.abs(x[a])<th)a++;while(b>a&&Math.abs(x[b-1])<th)b--;return x.slice(Math.max(0,a-n*3),Math.min(x.length,b+n*6))}
function resample(x,p){const n=Math.floor((x.length-2)/p),o=new Float32Array(Math.max(1,n));for(let i=0;i<n;i++){const q=i*p,k=q|0,f=q-k;o[i]=x[k]*(1-f)+x[k+1]*f}return o}
/* change length and keep the pitch: overlapping windows, each moved to where it lines up best */
function stretch(x,sr,r){if(Math.abs(r-1)<.01)return x;const W=Math.round(sr*.032)&~1,H=W>>1,S=Math.round(sr*.009),n=Math.max(1,Math.floor(x.length/r/H)),o=new Float32Array(n*H+W),win=new Float32Array(W);for(let i=0;i<W;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/W);let prev=0;for(let k=0;k<n;k++){const want=Math.round(k*H*r);let at=want;if(k){const ref=prev+H;let best=-1e9;for(let d=-S;d<=S;d+=2){const p=want+d;if(p<0||p+H>=x.length||ref+H>=x.length)continue;let c=0,e=1e-9;for(let i=0;i<H;i+=4){c+=x[ref+i]*x[p+i];e+=x[p+i]*x[p+i]}c/=Math.sqrt(e);if(c>best){best=c;at=p}}}for(let i=0;i<W&&at+i<x.length;i++)if(at+i>=0)o[k*H+i]+=x[at+i]*(k?win[i]:i<H?1:win[i]);prev=at}return o}
function level(x){let e=0,n=0,pk=0;for(const v of x){pk=Math.max(pk,Math.abs(v));if(Math.abs(v)>.004){e+=v*v;n++}}if(!n)return x;const g=Math.min(.95/pk,.13/Math.sqrt(e/n));return x.map(v=>v*g)}
onmessage=async e=>{const{id,op,model,dtype,parts,opt,pcm,sr,pitch,pace}=e.data;try{
if(op==='load'){const F={};P=await pipeline('text-to-speech',model,{dtype,device:'wasm',progress_callback:x=>{if(x.status==='progress'&&x.total){F[x.file]=x.loaded;postMessage({prog:Object.values(F).reduce((a,b)=>a+b,0)})}}});postMessage({id})}
else if(op==='say'){const o=[];let sr=16000,n=0;for(const[t,gap]of parts){const r=await P(t,opt||{});sr=r.sampling_rate;const x=trim(r.audio,sr);o.push([x,n]);n+=x.length+Math.round(gap*sr)}const all=new Float32Array(n);for(const[x,at]of o)all.set(x,at);const v=level(trim(all,sr));postMessage({id,r:{pcm:v,sr}},[v.buffer])}
else{let x=pcm;if(pitch!==1)x=resample(x,pitch);x=stretch(x,sr,pace/pitch);x=level(x);postMessage({id,r:{pcm:x,sr}},[x.buffer])}}catch(q){postMessage({id,err:String(q&&q.message||q)})}}`;
  const pools = {}; let url = null, fx = null, gen = 0;
  function worker(onp) { url = url || URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); const w = new Worker(url, { type: 'module' }), wait = new Map(); let n = 0; const die = m => { wait.forEach(q => q[1](Error(m))); wait.clear(); };
    w.onmessage = e => { const d = e.data; if (d.prog != null) return onp && onp(d.prog); const q = wait.get(d.id); wait.delete(d.id); if (q) d.err ? q[1](Error(d.err)) : q[0](d.r); }; w.onerror = e => die(e.message || 'worker');
    return { call: (m, t) => new Promise((y, f) => { wait.set(++n, [y, f]); w.postMessage({ ...m, id: n }, t || []); }), kill() { w.terminate(); die('stopped'); } }; }
  function pool(lang, light) { const big = lang !== 'my' && !light, k = big ? 'st' : lang; if (pools[k]) return pools[k];
    const size = big ? 262e6 : 38.5e6, max = big ? 1 : phone ? (cores >= 8 ? 2 : 1) : Math.max(1, Math.min(4, cores >> 1)), p = pools[k] = { big, on: null, ws: [], q: [], max };
    const cfg = big ? { model: ST, dtype: 'fp32' } : { model: MMS[lang][0], dtype: 'q8' };
    const add = first => { const w = worker(first ? n => p.on && p.on(Math.min(1, n / size)) : null); p.ws.push(w); return w.call({ op: 'load', ...cfg }).then(() => run(w)); };
    async function run(w) { p.up = true; for (;;) { const j = p.q.shift(); if (!j) { await new Promise(r => (w.wake = r)); continue; } try { j.y(await w.call(j.m)); } catch (e) { j.f(e); } } }
    p.ask = m => new Promise((y, f) => { p.q.push({ m, y, f }); const idle = p.ws.find(w => w.wake); if (idle) { const g = idle.wake; idle.wake = null; g(); } else if (p.up && p.ws.length < p.max) add().catch(() => {}); });
    p.ready = add(true); p.ready.catch(() => {}); /* run() never ends, so readiness is told apart from it */
    p.loaded = new Promise((y, f) => { const t = setInterval(() => { if (p.up) { clearInterval(t); y(); } }, 60); p.ready.catch(e => { clearInterval(t); p.ws.forEach(w => w.kill()); delete pools[k]; f(e); }); p.halt = () => { clearInterval(t); f(Error('stopped')); }; }); p.loaded.catch(() => {});
    return p; }
  const raw = new Map(), made = new Map();
  async function say(lang, voice, text, o = {}) {
    const light = !!o.light, big = lang !== 'my' && !light, v = V[voice] && (big || V[voice][4]) ? V[voice] : V[/^m\d/.test(voice) ? 'm1' : 'w1'], parts = pieces(lang, text, big); if (!parts.length) return null;
    const rk = [lang, big ? v[1] : 'mms', text].join('|'), mk = rk + '|' + v[0]; if (made.has(mk)) return made.get(mk);
    if (!raw.has(rk)) { const p = pool(lang, light); if (o.on) p.on = o.on; await p.loaded; const m = { op: 'say', parts: parts.map(([t, g]) => [big ? `<${lang}>${t}</${lang}>` : t, g]) }; if (big) m.opt = { speaker_embeddings: HF + ST + '/resolve/main/voices/' + v[1] + '.bin', num_inference_steps: 6, speed: 1.03 }; raw.set(rk, await p.ask(m)); }
    const r = raw.get(rk), pitch = big ? v[2] : Math.min(1.9, v[4] / MMS[lang][1]); let out = r;
    if (Math.abs(pitch - 1) > .01 || Math.abs(v[3] - 1) > .01) { fx = fx || worker(); out = await fx.call({ op: 'fx', pcm: r.pcm, sr: r.sr, pitch, pace: v[3] }); }
    made.set(mk, out); return out; }
  async function fit(a, faster) { fx = fx || worker(); return faster > 1.02 ? fx.call({ op: 'fx', pcm: a.pcm, sr: a.sr, pitch: 1, pace: faster }) : a; }
  function stop() { for (const k in pools) { pools[k].halt && pools[k].halt(); pools[k].ws.forEach(w => w.kill()); pools[k].q.forEach(j => j.f(Error('stopped'))); delete pools[k]; } if (fx) { fx.kill(); fx = null; } }
  return { V, list, say, fit, stop, dropped, phone, pieces, myNum, koNum, enNum, roman, loaded: (lang, light) => { const p = pools[lang !== 'my' && !light ? 'st' : lang]; return !!(p && p.up); } };
})();
