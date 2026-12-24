// Installation sur le téléphone et mises à jour (service worker).
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if ('serviceWorker' in navigator) {
  const hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => { setInterval(() => reg.update().catch(() => {}), 30 * 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) }) }).catch(() => {});
  // Une nouvelle version a pris la main : proposer de recharger (sans interrompre un coup en cours).
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) $('updBar').hidden = false });
}
$('updGo').addEventListener('click', () => location.reload());
let installEv = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('installBtn').hidden = false });
window.addEventListener('appinstalled', () => { installEv = null; $('installBtn').hidden = true });
$('installBtn').addEventListener('click', async () => { if (!installEv) return; installEv.prompt(); try { await installEv.userChoice } catch (e) {} installEv = null; $('installBtn').hidden = true });
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);
if (!standalone && isIOS && !/CriOS|FxiOS/.test(navigator.userAgent)) $('iosHint').hidden = false;
// Popin d'incitation à l'installation, à l'ouverture (téléphones seulement, pas plus d'une fois tous les 3 jours).
const SHARE = '<svg width="16" height="18" viewBox="0 0 16 20" style="vertical-align:-3px" aria-hidden="true"><path d="M8 1v11M4 5l4-4 4 4M3 9H1v10h14V9h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function showInstall(){
  if (standalone || !(isIOS || isAndroid)) return;
  if (byInvite || store.get(INV_K)) return; // rejoindre la partie d'abord ; la fenêtre reviendra à la prochaine visite
  if (Date.now() - +(store.get('barbotine.instLater') || 0) < 3 * DAY) return;
  const st = $('instSteps');
  if (isIOS && /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)) st.innerHTML = L('<li>Ouvre cette page dans <b>Safari</b> (l\'installation ne marche que depuis Safari sur iPhone).</li><li>Touche ', "<li>Open this page in <b>Safari</b> (installing only works from Safari on iPhone).</li><li>Tap ") + SHARE + L(' <b>Partager</b>, puis <b>Sur l\'écran d\'accueil</b>.</li>', " <b>Share</b>, then <b>Add to Home Screen</b>.</li>");
  else if (isIOS) st.innerHTML = L('<li>Touche ', "<li>Tap ") + SHARE + L(' <b>Partager</b> en bas de Safari.</li><li>Choisis <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.</li><li>Ouvre Barbotine depuis la nouvelle icône.</li>', " <b>Share</b> at the bottom of Safari.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Barbotine from the new icon.</li>");
  else st.innerHTML = installEv ? '' : L('<li>Touche le menu <b>⋮</b> de Chrome en haut à droite.</li><li>Choisis <b>Installer l\'application</b> (ou <b>Ajouter à l\'écran d\'accueil</b>).</li>', "<li>Tap Chrome's <b>⋮</b> menu at the top right.</li><li>Choose <b>Install app</b> (or <b>Add to Home screen</b>).</li>");
  st.hidden = !st.innerHTML;
  $('instGo').hidden = !(isAndroid && installEv); $('instLater').textContent = $('instGo').hidden ? L('Compris', 'Got it') : L('Plus tard', "Later");
  $('inst').hidden = false;
}
$('instLater').addEventListener('click', () => { store.set('barbotine.instLater', String(Date.now())); $('inst').hidden = true });
$('instGo').addEventListener('click', async () => { $('inst').hidden = true; if (!installEv) return; installEv.prompt(); try { await installEv.userChoice } catch (e) {} installEv = null; $('installBtn').hidden = true });
setTimeout(showInstall, isAndroid ? 2500 : 1200);
window.addEventListener('beforeinstallprompt', () => { if (!$('inst').hidden) showInstall() });
$('badgeOn').addEventListener('click', async () => { try { await Notification.requestPermission() } catch (e) {} badge(); pushSubscribe() });
document.addEventListener('visibilitychange', () => { if (!document.hidden) badge() });
