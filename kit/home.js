// CCN Casual Games · the home page · © Computational Classnotes · CC BY-NC-SA 4.0
import { getPlayer, register, recoveryCode, restoreFromCode } from './player.js';
import { footer, cloudStatus, installButton, offlineReady } from './ui.js';
const $ = (id) => document.getElementById(id);

function showPlayer() {
  const p = getPlayer();
  $('player-state').textContent = p.id ? `Registered as ${p.nickname} (code ${p.id.slice(-6)}).` : 'Not registered yet: free play needs nothing; rounds need a nickname.';
  $('nick').value = p.nickname || '';
  $('adult').checked = !!p.adult;
  $('code').textContent = recoveryCode(p.key);
}
$('register').addEventListener('click', async () => {
  const out = $('register-result');
  if (!$('adult').checked) { out.className = 'small refused'; out.textContent = 'Rounds are for players of 18 and over.'; return; }
  out.className = 'small muted'; out.textContent = 'Registering…';
  const r = await register($('nick').value.trim(), true);
  out.className = r.ok ? 'small confirmed' : 'small refused';
  out.textContent = r.ok ? 'Registered.' : (r.unreachable ? 'The CCN Cloud cannot be reached just now; please try again later.' : r.error);
  showPlayer();
});
$('restore-go').addEventListener('click', () => {
  const p = restoreFromCode($('restore').value);
  $('register-result').className = p ? 'small confirmed' : 'small refused';
  $('register-result').textContent = p ? 'Player brought to this device. Register again with your nickname to finish.' : 'That is not a recovery code.';
  showPlayer();
});
installButton($('install'));
footer();
offlineReady('./');
showPlayer();
cloudStatus($('cloud'));
