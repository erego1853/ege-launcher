const hour = new Date().getHours();
let seed = 'ege';
document.querySelector(`[name=time][value=${hour < 6 || hour > 19 ? 'night' : hour > 16 ? 'dusk' : 'day'}]`).checked = true;

function draw() {
  const pick = (name) => document.querySelector(`[name=${name}]:checked`).value;
  document.body.dataset.time = pick('time');
  // Eski manzaranın hareketi, tuvali sayfadan çıkınca durur.
  const old = document.querySelector('.scene canvas');
  const canvas = old.cloneNode();
  old.replaceWith(canvas);
  drawIsland(canvas, seed, { time: pick('time'), weather: pick('weather'), motion: true });
}
document.querySelectorAll('fieldset').forEach((set) => set.addEventListener('change', draw));
document.querySelector('#another').addEventListener('click', () => { seed = String(Math.random()); draw(); });
draw();
