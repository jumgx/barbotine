// Écran de connexion : pseudo + mot de passe, ou compte Google relié à un pseudo.
let loginNew = true, gOk = false, gUid = '', pwChg = false, pwForce = false;
const PW_MIN = 6;
// Lettres (accents français et latins compris), chiffres, espaces et . _ - ' : les règles Firestore ne savent vérifier que ceux-là.
const NAME_OK = /^[a-z0-9 ._'àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿœß-]+$/;
function loginUI(){
  const link = !!gUid, askPw = !(link && loginNew);
  $('modeNew').classList.toggle('on', loginNew); $('modeBack').classList.toggle('on', !loginNew);
  $('gBox').hidden = !gOk || link; $('gNote').hidden = $('gCancel').hidden = !link; $('loginIntro').hidden = link;
  $('gNote').textContent = loginNew ? L('Compte Google reconnu. Choisis ton pseudo : la prochaine fois, Google suffira.', "Google account recognised. Choose your username: next time, Google is all you need.") : L('Compte Google reconnu. Entre ton pseudo et ton mot de passe une dernière fois pour les relier : tu gardes tes parties et tes statistiques.', "Google account recognised. Enter your username and password one last time to link them: you keep your games and stats.");
  $('pinBox').hidden = !askPw; $('pin').required = askPw; $('pin').autocomplete = loginNew ? 'new-password' : 'current-password';
  if ((loginNew || link) && !pwForce) pwChg = false;
  $('pin2').hidden = !pwChg; $('pin2').required = pwChg;
  $('pinChg').hidden = loginNew || link; $('pinChg').textContent = pwChg ? L('Garder mon mot de passe', "Keep my password") : L('Changer mon mot de passe', "Change my password");
  $('pin').placeholder = pwChg ? L('Mot de passe actuel', "Current password") : L('Mot de passe', "Password");
  $('pinHint').hidden = !askPw;
  $('pinHint').textContent = loginNew ? L('6 caractères minimum, chiffres et lettres autorisés. Il te sera demandé sur un nouvel appareil.', "At least 6 characters, digits and letters allowed. You'll need it on a new device.")
    : pwChg ? L('Nouveau mot de passe : 6 caractères minimum, chiffres et lettres autorisés.', "New password: at least 6 characters, digits and letters allowed.")
    : L("Si tu as encore un code à 4 chiffres, tape-le ici. Si tu n'as jamais choisi de mot de passe, celui que tu tapes devient le tien.", "If you still have a 4-digit code, type it here. If you never chose a password, the one you type becomes yours.");
  $('loginGo').textContent = loginNew ? L('Créer mon pseudo', "Create my username") : link ? L('Relier mon pseudo', "Link my username") : pwChg ? L('Changer et me connecter', "Change and sign in") : L('Me reconnecter', "Sign back in");
}
function loginMode(n){ loginNew = n; pwForce = false; $('loginErr').hidden = true; loginUI() }
const loginFail = t => { $('loginErr').textContent = t; $('loginErr').hidden = false };
$('modeNew').addEventListener('click', () => loginMode(true));
$('modeBack').addEventListener('click', () => loginMode(false));
$('pinChg').addEventListener('click', () => { pwChg = !pwChg; $('pin2').value = ''; loginMode(false) });
$('pinEye').addEventListener('click', () => { const show = $('pin').type === 'password'; $('pin').type = $('pin2').type = show ? 'text' : 'password'; $('pinEye').textContent = show ? L('Cacher', "Hide") : L('Voir', "Show"); $('pinEye').setAttribute('aria-pressed', show) });
function enter(name){
  me = name; meK = key(name); store.set('barbotine.pseudo', me); $('pin').value = $('pin2').value = ''; gUid = ''; pwChg = pwForce = false; $('loginNote').hidden = true;
  games = new Map(); loaded = histLoaded = cleaned = false; listen(); pushSubscribe(); render();
}
const loginErrTxt = err => denied(err) ? L('La base de données refuse la connexion. Recharge la page et réessaie.', "The database refuses the sign-in. Reload the page and try again.") : L('La connexion a échoué. Vérifie ta connexion internet et réessaie.', "Sign-in failed. Check your internet connection and try again.");

$('gBtn').addEventListener('click', async () => {
  $('loginErr').hidden = true; $('gBtn').disabled = true;
  try {
    const uid = await db.google(); await readSession();
    const name = await googleSession();
    if (name) return enter(name);
    gUid = uid; loginMode(loginNew);
  } catch (err) {
    const c = err && err.code || '';
    if (c === 'auth/popup-blocked') loginFail(L('Ton navigateur a bloqué la fenêtre Google. Autorise les fenêtres pop-up, puis réessaie.', "Your browser blocked the Google window. Allow pop-ups, then try again."));
    else if (!/popup-closed|cancelled-popup|user-cancelled/.test(c)) loginFail(loginErrTxt(err));
  } finally { $('gBtn').disabled = false }
});
$('gCancel').addEventListener('click', () => { gUid = ''; loginMode(loginNew); db.leaveGoogle().catch(() => {}) });

const shortPw = () => loginFail(L('Le mot de passe doit contenir au moins 6 caractères.', "The password must have at least 6 characters."));
const wrongPw = () => loginFail(L('Mot de passe incorrect.', "Wrong password."));

async function signUp(name, pw, uid){
  const k = key(name), id = docId(k);
  if (!/[\p{L}\p{N}]/u.test(name)) return loginFail(L('Ton pseudo doit contenir au moins une lettre ou un chiffre.', "Your username needs at least one letter or digit."));
  if (!NAME_OK.test(k)) return loginFail(L("Ton pseudo peut contenir des lettres, des chiffres, des espaces et les signes . _ - '", "Your username can have letters, digits, spaces and the signs . _ - '"));
  if (!uid && pw.length < PW_MIN) return shortPw();
  if ((await db.doc('pseudos/' + id).get()).exists) return loginFail(L('Ce pseudo existe déjà, choisis un autre pseudo.', "This username already exists, choose another one."));
  const n = uid ? null : await newSecret(k, pw);
  if (!strict) await db.doc('pseudos/' + id).set({ name, ...(uid ? { google: uid } : { pin: n.pin, s: n.s }) });
  else await openSession(k, n && n.proof, { ['pseudos/' + id]: { name, ...(uid ? { google: uid } : { s: n.s }) }, ...(n ? { ['secrets/' + id]: { pin: n.pin } } : {}) });
  enter(name);
}
async function signIn(name, pw, pw2, uid){
  const k = key(name), id = docId(k), path = 'pseudos/' + id, snap = await db.doc(path).get();
  if (!snap.exists) return loginFail(L('Ce pseudo n\'existe pas. Vérifie l\'orthographe ou crée ton pseudo.', "This username doesn't exist. Check the spelling or create your username."));
  const d = snap.data(), chg = pwChg, more = uid ? { google: uid } : {};
  const secured = !d.pin && !!d.s, fresh = !d.pin && !d.s; // secured : haché déjà à l'abri ; fresh : vieux pseudo sans mot de passe
  if (uid && d.google) return loginFail(L('Ce pseudo est déjà relié à un autre compte Google.', "This username is already linked to another Google account."));
  if (fresh && d.google) return loginFail(L('Ce pseudo se connecte avec Google : utilise le bouton « Continuer avec Google ».', "This username signs in with Google: use the “Continue with Google” button."));
  if ((chg || fresh) && (chg ? pw2 : pw).length < PW_MIN) return shortPw();
  const proof = fresh ? null : await pwProof(k, pw, d.s);
  if (d.pin && await sha(proof) !== d.pin) return wrongPw();
  if (!strict) return signInOld(path, d, k, chg ? pw2 : pw, proof, chg || fresh || uid, more);
  if (!NAME_OK.test(k)) return loginFail(L('Ce pseudo contient un signe que le jeu ne sait plus vérifier. Crée un nouveau pseudo, sans emoji.', "This username has a character the game can no longer check. Create a new username, without emoji."));
  // Un ancien code à 4 chiffres se devine vite : on demande un vrai mot de passe avant d'aller plus loin.
  if (!fresh && !chg && pw.length < PW_MIN && !secured) {
    pwChg = pwForce = true; loginUI(); $('pin2').focus();
    return loginFail(L('Ton code est bon. Il est trop court pour bien te protéger : choisis maintenant un mot de passe de 6 caractères ou plus.', "Your code is right, but too short to protect you: now choose a password of 6 characters or more."));
  }
  // Nouveau secret si on change de mot de passe, si le pseudo n'en avait pas, ou si l'ancien haché était encore public.
  const n = secured && !chg ? null : await newSecret(k, chg ? pw2 : pw);
  const writes = {};
  if (n || uid) { const { pin, old, ...pub } = d; writes[path] = { ...pub, ...more, ...(n ? { s: n.s } : {}) } }
  if (n) writes['secrets/' + id] = { pin: n.pin };
  try { await openSession(k, fresh ? n.proof : proof, writes) } catch (e) { if (denied(e)) return wrongPw(); throw e }
  enter(d.name);
}
// Anciennes règles Firestore : à supprimer une fois les nouvelles en place partout.
async function signInOld(path, d, k, pw, proof, change, more){
  if (change) {
    const { old, ...keep } = d, n = await newSecret(k, pw), doc = { ...keep, pin: n.pin, s: n.s, ...more }, ref = db.doc(path);
    await ref.set(proof ? { ...doc, old: proof } : doc);
    if (proof) try { await ref.set(doc) } catch (e) {}
  }
  enter(d.name);
}
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('pseudo').value.trim().replace(/\s+/g, ' '), pw = $('pin').value.trim(), pw2 = $('pin2').value.trim(), go = $('loginGo');
  $('loginErr').hidden = true;
  if (!name) return;
  go.disabled = true;
  await dbReady;
  if (!db) { go.disabled = false; return loginFail(dbErr) }
  try {
    await db.ensure(); await readSession();
    if (loginNew) await signUp(name, pw, gUid); else await signIn(name, pw, pw2, gUid);
  } catch (err) { loginFail(loginErrTxt(err)) }
  finally { go.disabled = false }
});
$('who').addEventListener('click', async () => {
  $('pseudo').value = me; loginMode(false); leave();
  if (!db) return;
  try { if (strict) await db.doc(sessionPath()).delete() } catch (e) {}
  db.leaveGoogle().catch(() => {});
});
