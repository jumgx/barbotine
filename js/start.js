// Démarrage : affichage immédiat, puis connexion à la base.
useLang(LANG);
loginUI();
route();
const dbReady = (async () => {
  try { if (window.BARBOTINE_FIREBASE && window.makeDb) db = await makeDb(window.BARBOTINE_FIREBASE) }
  catch (e) { dbErr = L('La base de données ne répond pas (', "The database isn't responding (") + (e && e.code || 'erreur') + L('). Recharge la page.', "). Reload the page.") }
})();
dbReady.then(async () => {
  if (db) db.googleReady().then(ok => { gOk = ok; loginUI() });
  if (db && me) { if (await resume()) { listen(); pushSubscribe() } else askPassword() }
  render();
});
setInterval(() => { if (!curId && me) renderHome() }, 60000);
