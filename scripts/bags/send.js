/** Opened as index.html?set=airport&shoot=day,plane&samples=96 the pictures go back to the server that asked */
export function sendShots(shoot) {
  const q = new URLSearchParams(location.search);
  if (!q.has('shoot')) return;
  document.fonts.load('800 40px Archivo').finally(async () => {
    for (const n of q.get('shoot').split(',')) await fetch(`/save/${n}`, { method: 'POST', body: await shoot(n, Number(q.get('samples') || 96)).catch((e) => String(e.stack)) });
    await fetch('/save/done', { method: 'POST', body: '' });
  });
}
