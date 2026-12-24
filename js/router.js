// Adresse (#p-… une partie, #i-… une invitation, #new) et choix de l'écran à afficher.
function route(){
  let h = location.hash.slice(1);
  if (/^i-[a-z0-9]+$/.test(h)) { byInvite = true; store.set(INV_K, h.slice(2)); history.replaceState(null, '', location.pathname); h = ''; if (me) openInvite() }
  curId = h.startsWith('p-') ? h.slice(2) : null;
  placed = []; sel = null; xmode = false; xsel.clear(); rk = []; say(''); plLoadedFor = null;
  render();
  if (h === 'new' && me) { history.replaceState(null, '', location.pathname); setTimeout(() => { $('newCard').scrollIntoView({ block: 'center' }); ($('known').querySelector('button') || $('invNew')).focus() }, 100) }
}
window.addEventListener('hashchange', route);

// ---------- render ----------
function render(){
  const login = !me;
  $('vLogin').hidden = !login; $('who').hidden = login;
  $('who').textContent = me ? me + L(' · changer', " · change") : '';
  let g = curId && games.get(curId);
  if (g && state(g) === 'open') g = null; // personne n'a encore rejoint : rien à jouer
  $('vHome').hidden = login || !!g;
  $('vGame').hidden = login || !g;
  if (login) { inviteNote(); return }
  if (!db) { $('netnote').hidden = false; $('netnote').textContent = dbErr || (window.BARBOTINE_FIREBASE ? L('Connexion à la base de données…', "Connecting to the database…") : L("Le jeu n'est pas encore relié à sa base de données.", "The game isn't connected to its database yet.")) }
  document.body.classList.toggle('ing', !!g);
  document.body.classList.toggle('solo', !!g && !!botLv(g.pk[1]));
  if (g) renderGame(g); else renderHome();
  botTurns();
}
// N'écrit dans la page que si le contenu a changé (évite de reconstruire 225 cases à chaque mise à jour).
function setHTML(el, html){ if (el.__h !== html) { el.innerHTML = html; el.__h = html } }
$('back').addEventListener('click', () => { location.hash = '' });
$('flag').textContent = LANG === 'en' ? '🇬🇧' : '🇫🇷';
$('flag').title = LANG === 'en' ? 'English · passer en français' : 'Français · switch to English';
$('flag').setAttribute('aria-label', $('flag').title);
$('flag').addEventListener('click', () => { store.set('barbotine.lang', LANG === 'en' ? 'fr' : 'en'); location.reload() });
$('logo').addEventListener('click', () => { if (location.hash) location.hash = ''; else window.scrollTo({ top: 0, behavior: 'smooth' }) });
$('logo').addEventListener('keydown', e => { if (e.key === 'Enter') $('logo').click() });
