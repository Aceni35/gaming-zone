// Sound + desktop notifications for new visitor messages.
// Browsers only allow sound after a click, so the employee turns this on once per visit.
let audio = null;

export function alertsEnabled() {
  const notif = !('Notification' in window) || Notification.permission !== 'default';
  return Boolean(audio && audio.state === 'running') && notif;
}

export async function enableAlerts() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') await audio.resume();
  } catch { /* no audio available */ }
  if ('Notification' in window && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch { /* ignored */ }
  }
}

export function beep() {
  if (!audio || audio.state !== 'running') return;
  const t = audio.currentTime;
  [0, 0.16].forEach((offset, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = i ? 1175 : 880;
    gain.gain.setValueAtTime(0.0001, t + offset);
    gain.gain.exponentialRampToValueAtTime(0.25, t + offset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.14);
    osc.connect(gain).connect(audio.destination);
    osc.start(t + offset);
    osc.stop(t + offset + 0.15);
  });
}

export function notify(title, body, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag, icon: '/uploads/molo.jpg' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* some mobile browsers only allow notifications from a service worker */ }
}
