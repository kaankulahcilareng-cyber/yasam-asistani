// Küçük DOM yardımcıları: öğe oluşturma, alt sayfa (form penceresi), bildirim.

// h('div', { class: 'x', onclick: f }, 'metin', çocukÖğe, [dizi])
export function h(etiket, ozellikler, ...cocuklar) {
  const el = document.createElement(etiket);
  if (ozellikler) {
    for (const [k, v] of Object.entries(ozellikler)) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v)) {
          if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv;
        }
      }
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  ekle(el, cocuklar);
  return el;
}

// replaceChildren'ın null/false değerleri "null" yazısına çevirmemesi için
export function yerlestir(el, ...cocuklar) {
  el.replaceChildren();
  ekle(el, cocuklar);
  return el;
}

function ekle(el, cocuklar) {
  for (const c of cocuklar) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) ekle(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

// ---------- Alt sayfa ----------
let acikSayfa = null;
export function sayfaAc(icerik, { kapaninca } = {}) {
  sayfaKapat();
  const sayfa = h('div', { class: 'alt-sayfa', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'tutamak' }), icerik);
  const perde = h('div', { class: 'perde' }, sayfa);
  perde.addEventListener('click', (e) => { if (e.target === perde) sayfaKapat(); });
  document.body.append(perde);
  acikSayfa = { perde, kapaninca };
  // Geri tuşu alt sayfayı kapatsın
  history.pushState({ altSayfa: true }, '');
  const ilk = sayfa.querySelector('[autofocus]');
  if (ilk) setTimeout(() => ilk.focus(), 50);
  return sayfa;
}

export function sayfaKapat({ gecmisten = false } = {}) {
  if (!acikSayfa) return;
  const { perde, kapaninca } = acikSayfa;
  acikSayfa = null;
  perde.remove();
  if (kapaninca) kapaninca();
  if (!gecmisten && history.state && history.state.altSayfa) history.back();
}

export function sayfaAcikMi() { return !!acikSayfa; }

window.addEventListener('popstate', () => { if (acikSayfa) sayfaKapat({ gecmisten: true }); });

// ---------- Bildirim (toast) ----------
// eylemler: [{ ad, f }] ya da [{ ad, href }]
export function bildir(mesaj, { eylemler = [], sure = 4000, uyari = false } = {}) {
  const kap = document.getElementById('bildirimler');
  const el = h('div', { class: 'bildirim' + (uyari ? ' uyari' : ''), role: 'status' }, h('div', { class: 'mesaj' }, mesaj));
  for (const e of eylemler) {
    if (e.href) el.append(h('a', { href: e.href, target: '_blank', rel: 'noopener', onclick: () => kaldir() }, e.ad));
    else el.append(h('button', { type: 'button', onclick: () => { kaldir(); e.f(); } }, e.ad));
  }
  kap.append(el);
  while (kap.children.length > 3) kap.firstChild.remove();
  let zaman = setTimeout(kaldir, sure);
  el.addEventListener('pointerdown', () => { clearTimeout(zaman); zaman = setTimeout(kaldir, sure); });
  function kaldir() { clearTimeout(zaman); el.remove(); }
  return kaldir;
}

export function onayIste(mesaj) {
  return window.confirm(mesaj);
}
