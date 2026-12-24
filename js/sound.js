// Sons fabriqués à la volée (aucun fichier audio) et vibrations.
let actx = null; // créé au premier toucher : les navigateurs interdisent le son avant
document.addEventListener('pointerdown', () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume() } catch (e) {} }, { capture: true });
const canPlay = () => !!actx && actx.state === 'running';
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p) } catch (e) {} };
// Une note : fréquence, départ (s), durée (s), volume, forme d'onde.
function note(freq, at, len, vol, type = 'sine'){
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
  o.type = type; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.start(t); o.stop(t + len + .05);
}
// « C'est ton tour ».
function chime(){ if (canPlay()) { note(659.25, 0, .55, .22); note(987.77, .13, .55, .22) } }
function fanfare(level){ if (canPlay()) [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, 2 + level).forEach((f, k) => note(f, k * .09, .7, .16, 'triangle')) }

// Sons d'atelier (coupés par défaut) : « toc » de céramique en posant une tuile, souffle du four en validant.
let sndOn = store.get('barbotine.snd') === '1';
function toc(){
  if (!sndOn || !canPlay()) return;
  const t = actx.currentTime;
  [[2100, .07, .16], [3300, .045, .08], [760, .1, .13]].forEach(([f, d, v]) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .9, t + d);
    o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.start(t); o.stop(t + d + .02);
  });
}
function kilnSnd(){
  if (!sndOn || !canPlay()) return;
  const t = actx.currentTime, len = 1.1, buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1400, t + .7);
  src.connect(f); f.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .35); g.gain.exponentialRampToValueAtTime(.001, t + len);
  src.start(t); src.stop(t + len);
  note(523.25, .55, .7, .12); note(783.99, .68, .7, .12);
}
const SNDN = TX('snd', L("Sons d'atelier", 'Studio sounds'));
function sndUI(){ const b = $('sndBtn'); if (!b) return; b.classList.toggle('on', sndOn); b.setAttribute('aria-pressed', sndOn); b.title = sndOn ? SNDN + L(' : activés', ': on') : SNDN + L(' : coupés', ': off'); b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' + (sndOn ? '<path d="M16 9c1.3 1.6 1.3 4.4 0 6M18.5 6.5c2.7 3 2.7 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') + '</svg>' }
sndUI();
$('sndBtn').addEventListener('click', () => { sndOn = !sndOn; store.set('barbotine.snd', sndOn ? '1' : '0'); sndUI(); if (sndOn) setTimeout(toc, 30); banner(sndOn ? SNDN + L(' activés.', ' on.') : SNDN + L(' coupés.', ' off.')) });
