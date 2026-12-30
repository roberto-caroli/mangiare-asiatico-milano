'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => v ? v.toFixed(1).replace('.', ',') : 'n/d';
const maps = p => 'https://maps.google.com/maps?cid=' + encodeURIComponent(p.cid);
const RAGGIO = 1000; // metri in linea d'aria
let posti = [], attrazioni = [], consigliati = [], elenco = [];

/* ---------- calcoli ---------- */
function distanza(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
// Voto corretto per il numero di recensioni, meno 0,1 per ogni fascia di prezzo.
const punti = p => p.recensioni
  ? (p.voto * p.recensioni + 4.4 * 50) / (p.recensioni + 50) - 0.1 * ((p.fascia || 2) - 1) : 0;

function prepara(d) {
  ({ posti, attrazioni, consigliati } = d);
  posti.forEach(p => { p.punti = punti(p); p.vicino = false; });
  attrazioni.forEach(a => {
    a.vicini = posti.map(p => ({ p, m: distanza(a, p) })).filter(x => x.m <= RAGGIO)
      .sort((x, y) => y.p.punti - x.p.punti);
    a.vicini.forEach(x => { x.p.vicino = true; x.m = Math.round(x.m); });
  });
  $('date').textContent = d.aggiornato;
}

const GRUPPI = { fino16: 'Aperti fino alle 16 e oltre', pranzo: 'Aperti a pranzo, chiudono prima delle 16', ignoto: 'Orario da verificare' };
const gruppo = (p, giorno) => p.apertura === 'weekend' ? (giorno === 'f' ? 'pranzo' : 'fino16') : p.apertura;

function filtra() {
  const g = $('day').value, t = $('tip').value;
  const r = attrazioni[$('att').value].vicini.filter(({ p }) =>
    (!t || p.tipo === t) && !(g === 's' && p.sabato === false) && !(g === 'd' && p.domenica === false) &&
    (!$('four').checked || gruppo(p, g) === 'fino16'));
  r.sort({
    c: (x, y) => y.p.punti - x.p.punti,
    v: (x, y) => (y.p.voto || 0) - (x.p.voto || 0) || y.p.recensioni - x.p.recensioni,
    p: (x, y) => (x.p.fascia || 9) - (y.p.fascia || 9) || y.p.punti - x.p.punti,
    m: (x, y) => x.m - y.m
  }[$('ord').value]);
  return Object.keys(GRUPPI).flatMap(k => r.filter(x => gruppo(x.p, g) === k).map(x => ({ ...x, k })));
}

/* ---------- mappa (SVG, funziona offline) ---------- */
function mappa() {
  const s = $('map'), w = s.clientWidth, h = s.clientHeight;
  if (!w || !attrazioni.length) return;
  const a = attrazioni[$('att').value], cx = w / 2, cy = h / 2, k = Math.min(w, h) / 2 / 1100;
  const X = q => cx + (q.lon - a.lon) * 111320 * Math.cos(a.lat * Math.PI / 180) * k;
  const Y = q => cy - (q.lat - a.lat) * 111195 * k;
  const pin = elenco.map(x => ({ x: X(x.p), y: Y(x.p) })), D = 28;
  for (let n = 0; n < 80; n++) for (let i = 0; i < pin.length; i++) for (let j = 0; j < i; j++) {
    const p = pin[i], q = pin[j], dx = (p.x - q.x) || .1, dy = p.y - q.y, l = Math.hypot(dx, dy);
    if (l < D) { const e = (D - l) / 2 / l; p.x += dx * e; p.y += dy * e; q.x -= dx * e; q.y -= dy * e; }
  }
  const occupati = [[cx - 14, cy - 14, cx + 14, cy + 14], ...pin.map(p => [p.x - 15, p.y - 15, p.x + 15, p.y + 15]),
    [cx - 20, cy - 1000 * k, cx + 20, cy - 1000 * k + 24],
    ...attrazioni.map(b => [X(b) - 5, Y(b) - 5, X(b) + 5, Y(b) + 5])];
  let o = `<circle cx="${cx}" cy="${cy}" r="${1000 * k}" fill="var(--bg)" stroke="var(--redt)" stroke-width="2" stroke-dasharray="6 5"/>
    <text x="${cx}" y="${cy - 1000 * k + 18}" text-anchor="middle" font-size="13" fill="var(--mute)">1 km</text>`;
  attrazioni.forEach(b => {
    if (b === a) return;
    const x = X(b), y = Y(b);
    if (x < 5 || x > w - 5 || y < 5 || y > h - 5) return;
    o += `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="var(--mute)"/>`;
    const c = [x + 8, y - 9, x + 10 + b.nome.length * 7.2, y + 9];
    if (c[2] < w && !occupati.some(z => c[0] < z[2] && c[2] > z[0] && c[1] < z[3] && c[3] > z[1])) {
      occupati.push(c);
      o += `<text x="${x + 8}" y="${y + 4}" font-size="13" fill="var(--mute)">${esc(b.nome)}</text>`;
    }
  });
  o += `<rect x="${cx - 9}" y="${cy - 9}" width="18" height="18" transform="rotate(45 ${cx} ${cy})" fill="var(--sun)" stroke="#241212" stroke-width="2"/>`;
  pin.forEach((p, i) => o += `<a href="#vicino" data-i="${i}" aria-label="${i + 1}, ${esc(elenco[i].p.nome)}">
    <circle cx="${p.x}" cy="${p.y}" r="20" fill="transparent"/><circle cx="${p.x}" cy="${p.y}" r="13" fill="var(--red)" stroke="var(--bg)" stroke-width="1.5"/>
    <text x="${p.x}" y="${p.y + 4.5}" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">${i + 1}</text></a>`);
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = o;
}

/* ---------- viste ---------- */
const voto = p => `<div class="v">${num(p.voto)}<small>${p.recensioni ? p.recensioni.toLocaleString('it') + ' rec.' : 'senza voto'}</small></div>`;
const link = p => `<a class="maps" href="${maps(p)}" target="_blank" rel="noopener" aria-label="Apri ${esc(p.nome)} in Google Maps">Apri in Google Maps</a>`;
const prezzo = p => p.prezzo === 'non indicato' ? 'prezzo non indicato' : p.prezzo;
const orario = p => esc(p.orario) + (p.chiusura ? '. Chiuso ' + esc(p.chiusura) : '');

function vicino() {
  const a = attrazioni[$('att').value];
  elenco = filtra();
  $('ttl').textContent = a.nome;
  $('cnt').textContent = elenco.length ? `${elenco.length} ${elenco.length === 1 ? 'posto' : 'posti'} entro 1 km` : '';
  $('show').innerHTML = a.mostre ? '<b>In mostra:</b> ' + esc(a.mostre) : '';
  let k = '', h = '';
  elenco.forEach(({ p, m, k: g }, i) => {
    if (g !== k) h += `<h3>${GRUPPI[k = g]}</h3>`;
    h += `<article class="p" id="p${i}"><span class="num">${i + 1}</span><div><h4>${esc(p.nome)}</h4>
      <p class="m">${esc(p.tipo)} · ${esc(prezzo(p))} · ${m} m</p><p>${esc(p.forte)}</p>
      <p><b>Orario:</b> ${orario(p)}</p><p><b>Asporto:</b> ${esc(p.asporto.toLowerCase())}</p><p><b>Weekend:</b> ${esc(p.weekend)}</p>
      ${p.festivi ? `<p><b>Feste:</b> ${esc(p.festivi)}</p>` : ''}${link(p)}</div>${voto(p)}</article>`;
  });
  $('list').innerHTML = h || `<p>${a.vicini.length ? 'Nessun posto con questi filtri.' : 'Nessun posto della lista entro 1 km.'}</p>`;
  mappa();
  salva();
}

function migliore(a, tipi) {
  const x = a.vicini.find(x => tipi.includes(x.p.apertura) && x.p.recensioni);
  if (!x) return 'nessuno';
  const pr = x.p.prezzo === 'non indicato' ? 'prezzo n/d' : x.p.prezzo.replace(' un matcha latte', '');
  return `${esc(x.p.nome)}, ${num(x.p.voto)} (${esc(pr)}, ${x.m}\u00a0m)${x.p.apertura === 'weekend' ? ' nel weekend' : ''}`;
}

function fisse() {
  const gruppi = [...new Set(attrazioni.map(a => a.gruppo))];
  $('att').innerHTML = gruppi.map(g => `<optgroup label="${esc(g)}">` + attrazioni.map((a, i) =>
    a.gruppo === g ? `<option value="${i}">${esc(a.nome)} (${a.vicini.length})</option>` : '').join('') + '</optgroup>').join('');
  $('tip').innerHTML = '<option value="">Tutte</option>' + [...new Set(posti.map(p => p.tipo))].sort().map(t => `<option>${esc(t)}</option>`).join('');
  $('picks').innerHTML = consigliati.map(c => {
    const p = posti.find(p => p.nome === c.nome);
    return p ? `<article class="row"><div><h3>${esc(p.nome)}</h3><p><b>${esc(p.prezzo)}</b></p><p>${esc(p.forte)}.</p><p>${esc(c.perche)}</p>${link(p)}</div>${voto(p)}</article>` : '';
  }).join('');
  $('tab').innerHTML = attrazioni.map((a, i) => `<button class="row" data-i="${i}"><span><b class="t">${esc(a.nome)}</b>
    <span><b>Fino alle 16:</b> ${migliore(a, ['fino16', 'weekend'])}</span><span><b>Solo pranzo:</b> ${migliore(a, ['pranzo'])}</span></span>
    <span class="n">${a.vicini.length}<small>${a.vicini.length === 1 ? 'posto' : 'posti'}</small></span></button>`).join('');
  $('far').innerHTML = posti.filter(p => !p.vicino).sort((x, y) => y.punti - x.punti).map(p => `<article class="row"><div><h3>${esc(p.nome)}</h3>
    <p class="m">${esc(p.tipo)} · ${esc(prezzo(p))}</p><p>${esc(p.forte)}</p><p><b>Orario:</b> ${orario(p)}</p>${link(p)}</div>${voto(p)}</article>`).join('');
}

const VISTE = ['vicino', 'consigli', 'attrazioni', 'altro'];
function naviga() {
  const v = VISTE.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'vicino';
  VISTE.forEach(n => { $('v-' + n).hidden = n !== v; });
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  if (v === 'vicino') mappa();
}

/* ---------- ultima scelta ricordata sul telefono ---------- */
function salva() {
  try { localStorage.setItem('scelte', JSON.stringify({ att: attrazioni[$('att').value].nome, tip: $('tip').value, day: $('day').value, ord: $('ord').value, four: $('four').checked })); } catch { }
}
function riprendi() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('scelte')) || {}; } catch { }
  const i = attrazioni.findIndex(a => a.nome === (s.att || 'Cimitero Monumentale'));
  $('att').value = Math.max(i, 0);
  ['tip', 'day', 'ord'].forEach(k => { if ([...$(k).options].some(o => o.value === s[k])) $(k).value = s[k]; });
  $('four').checked = !!s.four;
}

/* ---------- avvio ---------- */
async function avvia() {
  try {
    const r = await fetch('data.json');
    if (!r.ok) throw new Error(r.status);
    prepara(await r.json());
  } catch (e) {
    $('list').innerHTML = '<p>Non riesco a caricare i dati. Controlla la connessione e riapri l\'app.</p>';
    return;
  }
  fisse(); riprendi(); vicino(); naviga();
  ['att', 'tip', 'day', 'ord', 'four'].forEach(k => { $(k).onchange = vicino; });
  $('tab').onclick = e => {
    const b = e.target.closest('button');
    if (b) { $('att').value = b.dataset.i; vicino(); location.hash = 'vicino'; }
  };
  $('map').onclick = e => {
    const l = e.target.closest('a');
    if (!l) return;
    e.preventDefault();
    const c = $('p' + l.dataset.i);
    document.querySelectorAll('.hit').forEach(x => x.classList.remove('hit'));
    c.classList.add('hit');
    c.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  new ResizeObserver(mappa).observe($('map'));
}
addEventListener('hashchange', naviga);
const rete = () => { $('offline').hidden = navigator.onLine; };
addEventListener('online', rete); addEventListener('offline', rete); rete();

/* ---------- installazione ---------- */
const installata = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!installata && ios) {
  $('how').textContent = 'In Safari tocca Condividi, poi "Aggiungi alla schermata Home". Lascia attivo "Apri come app web" se compare. Poi apri l\'app dall\'icona una volta con la connessione attiva.';
  $('install').hidden = false;
}
let invito;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); invito = e;
  $('how').textContent = 'Aggiungila alla schermata Home: si apre a tutto schermo e funziona anche senza connessione.';
  $('install').hidden = $('add').hidden = false;
});
$('add').onclick = async () => { if (!invito) return; invito.prompt(); await invito.userChoice; invito = null; $('install').hidden = true; };
addEventListener('appinstalled', () => { $('install').hidden = true; });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.ready.then(() => { $('ready').textContent = 'Copia offline pronta: puoi usare l\'app senza connessione.'; });
}
avvia();
