// Accès au compte. La base ne laisse voir que les données du pseudo auquel ce compte Firebase est rattaché :
// sessions/{compte} = { k: pseudo, id: docId(pseudo) }, créé seulement avec la preuve du mot de passe ou le compte Google relié.
//   pseudos/{id} = { name, s: sel, google: compte Google relié }   lisible par tous les comptes
//   secrets/{id} = { pin: haché de la preuve }                     illisible, seules les règles s'en servent
// Avant la mise en place des nouvelles règles Firestore (strict = false), le haché est encore dans pseudos/.
const STRICT_K = 'barbotine.strict';
let strict = store.get(STRICT_K) === '1';
const denied = e => !!e && e.code === 'permission-denied';
const sessionPath = () => 'sessions/' + db.uid();

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), utf = s => new TextEncoder().encode(s);
const sha = async s => hex(await crypto.subtle.digest('SHA-256', utf(s)));
// Preuve tirée du mot de passe. Calcul volontairement lent (600 000 tours) pour décourager les essais en masse.
async function pwProof(k, pw, s){
  if (!s) return 'barbotine|' + k + '|' + pw; // ancien code à 4 chiffres
  const m = await crypto.subtle.importKey('raw', utf(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf('barbotine|' + k + '|' + s), iterations: 600000 }, m, 256));
}
async function newSecret(k, pw){ const s = hex(crypto.getRandomValues(new Uint8Array(16))), proof = await pwProof(k, pw, s); return { s, proof, pin: await sha(proof) } }

// Quelles règles sont en place, et ce compte a-t-il une session ? Renvoie la session, null s'il n'y en a pas, undefined si on ne sait pas.
async function readSession(){
  try {
    const s = await db.doc(sessionPath()).get();
    strict = true; store.set(STRICT_K, '1'); return s.exists ? s.data() : null;
  } catch (e) { if (denied(e)) { strict = false; store.set(STRICT_K, '0') } return undefined }
}
// Écrit la session (et ce qui va avec : nouveau secret, compte Google) en une fois, puis efface la preuve devenue inutile.
async function openSession(k, proof, more = {}){
  const s = { k, id: docId(k), t: Date.now() };
  await db.batch({ ...more, [sessionPath()]: proof ? { ...s, proof } : s });
  if (proof) db.doc(sessionPath()).set(s).catch(() => {});
}
// Retrouve le pseudo relié au compte Google connecté, et ouvre sa session. Renvoie le nom, ou '' si aucun pseudo n'est relié.
async function googleSession(){
  const s = await db.collection('pseudos').where('google', '==', db.uid()).get();
  if (!s.docs.length) return '';
  const d = s.docs[0].data(), id = s.docs[0].id;
  if (strict) {
    // Un haché encore public est mis à l'abri dans secrets/ ; un ancien code à 4 chiffres (sans sel) est abandonné, Google suffit.
    const { pin, old, ...pub } = d;
    await openSession(key(d.name), null, pin ? { ['pseudos/' + id]: pub, ...(d.s ? { ['secrets/' + id]: { pin } } : {}) } : {});
  }
  return d.name;
}
// À l'ouverture de l'appli : vrai si le pseudo gardé sur l'appareil peut continuer sans mot de passe.
async function resume(){
  const s = await readSession();
  if (!strict || s === undefined || (s && s.k === meK)) return true;
  try { return db.isGoogle() && key(await googleSession()) === meK } catch (e) { return false }
}
// Session absente (nouvelles règles) : écran de connexion avec le pseudo déjà rempli.
function askPassword(){
  const name = me; leave(); $('pseudo').value = name; loginMode(false);
  $('loginNote').textContent = L('Barbotine protège mieux ton compte : retape ton mot de passe une fois sur cet appareil. Tes parties et tes statistiques sont bien là.', 'Barbotine now protects your account better: type your password once on this device. Your games and stats are safe.');
  $('loginNote').hidden = false;
}
function stopListening(){ for (const u of [unsub, unsubH, unsubM, unsubD]) if (u) u(); unsub = unsubH = unsubM = unsubD = null }
// Oublie le pseudo sur cet appareil. Le thème et les réglages restent.
function leave(){
  stopListening(); me = ''; meK = ''; store.set('barbotine.pseudo', '');
  games = new Map(); hist = new Map(); msgs = []; myBadges = null; defiRows = []; defiPrev = []; loaded = histLoaded = cleaned = false;
  location.hash = ''; render();
}
// La base refuse les lectures : les règles ont changé, ou la session a été fermée.
async function accessLost(){ if (me && !(await resume())) askPassword(); else netNote(L('Connexion aux parties perdue. Recharge la page.', 'Lost connection to games. Reload the page.')) }
