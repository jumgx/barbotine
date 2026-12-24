// Discussion, réactions, bouton « Revoir » et badges de l'étagère.
const REACTS = TH ? TH.reacts : ['👏', '😮', '😂', '❤️'];
async function sendReact(em){
  const g = games.get(curId); if (!g || !db) return;
  const lg0 = (g.log || [])[(g.log || []).length - 1]; if (!lg0) return;
  const id = newId(), m = { g: curId, pk: g.pk, by: meK, n: me, t: Date.now(), txt: em, react: lg0.t };
  try { await db.doc('msgs/' + id).set(m); notifyPlayer(g, curId, me + L(' a réagi ', " reacted ") + em + L(' à ton coup', " to your move"), true) } catch (e) {}
}
// ---------- chat / revoir ----------
let chatVisible = false;
if ('IntersectionObserver' in window) new IntersectionObserver(es => { chatVisible = es[0].isIntersecting; if (chatVisible && curId) markRead(curId) }, { threshold: .3 }).observe($('chatCard'));
$('vHome').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; const x = BADGES.find(y => y.id === b.dataset.b), got = myBadges && myBadges.got && myBadges.got[x.id]; $('bdgInfo').textContent = x.n + ' : ' + x.d + (got ? L(' Obtenu le ', " Earned on ") + new Date(got).toLocaleDateString(LOC) + '.' + (TH && TH.quips && TH.quips[x.id] ? ' ' + TH.quips[x.id] : '') : '') });
$('cele').addEventListener('click', () => $('cele').hidden = true);
$('chatBtn').addEventListener('click', () => { $('chatCard').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => $('chatIn').focus({ preventScroll: true }), 350) });
$('chatForm').addEventListener('submit', async e => {
  e.preventDefault(); const txt = $('chatIn').value.trim(), g = games.get(curId);
  if (!txt || !g || !db) return;
  const id = newId(), m = { g: curId, pk: g.pk, by: meK, n: me, t: Date.now(), txt: txt.slice(0, 500) };
  $('chatIn').value = ''; $('chatErr').textContent = '';
  try { await db.doc('msgs/' + id).set(m); notifyPlayer(g, m.g, m.txt, true) }
  catch (err) { $('chatIn').value = txt; $('chatErr').textContent = denied(err) ? L("Message refusé par la base : recharge la page.", "Message refused by the database: reload the page.") : L("Message non envoyé. Vérifie ta connexion.", "Message not sent. Check your connection.") }
});
$('lastMv').addEventListener('click', e => { if (e.target.closest('#replay')) { flashUntil = Date.now() + 2300; render() } const rc = e.target.closest('[data-em]'); if (rc) { rc.classList.add('on'); sendReact(rc.dataset.em) } });
