// Ayrıntılı düzenleme formları (alt sayfa içinde açılır).
// Hızlı giriş çoğu durumda yeterlidir; bu formlar düzenleme ve ayrıntı içindir.
import { h, sayfaAc, sayfaKapat, bildir, onayIste, yerlestir } from './dom.js';
import {
  durum, ekle, guncelle, sil, bul, dersBulVeyaOlustur, projeBulVeyaOlustur, fotoKaydet, fotoGetir, fotoSil, geriAl,
} from '../veri.js';
import { KATEGORILER, GOREV_KATEGORILERI, ETKINLIK_KATEGORILERI, PROGRAM_TURLERI, katRenk } from '../sabitler.js';
import { GUN_KISA, isoGun, dakika, tarihMetni } from '../tarih.js';
import { yeniPlanCakismalari, riskliGorevGunUyarilari, cakisiyorMu, suankiDers } from '../analiz.js';
import { gorevLinki, etkinlikLinki, programLinki } from '../takvimLink.js';
import { dosyayiSikistir, yaziyaCevir } from '../foto.js';
import { yaziRengi } from './bilesenler.js';

// ---------- Ortak parçalar ----------
function alan(etiket, girdi) {
  return h('label', { class: 'alan' }, h('span', {}, etiket), girdi);
}

function katSecici(liste, secili, degisti) {
  const kap = h('div', { class: 'secenekler' });
  const ciz = () => {
    yerlestir(kap, ...liste.map((k) => {
      const s = k === secili;
      const renk = katRenk(k);
      return h('button', {
        type: 'button', class: 'secenek' + (s ? ' secili' : ''),
        style: s ? { background: renk, color: yaziRengi(renk), borderColor: renk } : { borderLeft: `5px solid ${renk}` },
        onclick: () => { secili = k; ciz(); degisti(k); },
      }, `${KATEGORILER[k].simge} ${KATEGORILER[k].ad}`);
    }));
  };
  ciz();
  return kap;
}

function listeGirdisi(id, secenekler, deger, yerTutucu) {
  const dl = h('datalist', { id }, secenekler.map((s) => h('option', { value: s })));
  const inp = h('input', { type: 'text', list: id, value: deger || '', placeholder: yerTutucu });
  return { inp, dl };
}

function dugmeler(...d) { return h('div', { class: 'dugme-satiri', style: { marginTop: '8px' } }, ...d); }

// Kayıt sonrası "Geri al" eylemli bildirim
export function kayitBildirimi(mesaj, ekEylemler = []) {
  bildir(mesaj, { eylemler: [...ekEylemler, { ad: 'Geri al', f: () => { if (geriAl()) bildir('Geri alındı'); } }], sure: 5000 });
}

// ---------- Fotoğraf alanı ----------
// fotolar: düzenlenebilir id dizisi; metneEkle: yazı tanıma sonucunu ekler
export function fotoAlani(fotolar, { metneEkle } = {}) {
  const kap = h('div', { class: 'alan' });
  const resimler = h('div', { class: 'kucuk-resimler' });
  const durumYazi = h('div', { class: 'ocr-durum' });
  const kameraG = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'gizli' });
  const galeriG = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'gizli' });

  async function dosyalariEkle(dosyalar) {
    for (const f of dosyalar) {
      try {
        durumYazi.textContent = 'Fotoğraf sıkıştırılıyor…';
        const veri = await dosyayiSikistir(f);
        const id = await fotoKaydet(veri);
        fotolar.push(id);
      } catch (e) { bildir('Fotoğraf eklenemedi: ' + e.message, { uyari: true }); }
    }
    durumYazi.textContent = '';
    ciz();
  }
  kameraG.addEventListener('change', () => { dosyalariEkle([...kameraG.files]); kameraG.value = ''; });
  galeriG.addEventListener('change', () => { dosyalariEkle([...galeriG.files]); galeriG.value = ''; });

  function ciz() {
    yerlestir(resimler, ...fotolar.map((id) => {
      const img = h('img', { alt: 'Fotoğraf', onclick: () => buyukGoster(img.src) });
      fotoGetir(id).then((v) => { if (v) img.src = v; });
      return h('div', { class: 'foto-onizleme' }, img,
        h('button', {
          type: 'button', class: 'sil', 'aria-label': 'Fotoğrafı sil',
          onclick: () => { if (!onayIste('Fotoğraf silinsin mi?')) return; fotolar.splice(fotolar.indexOf(id), 1); fotoSil(id); ciz(); },
        }, '✕'),
        metneEkle ? h('button', {
          type: 'button', class: 'ocr',
          onclick: async () => {
            try {
              const veri = await fotoGetir(id);
              const yazi = await yaziyaCevir(veri, (m) => { durumYazi.textContent = m; });
              durumYazi.textContent = yazi ? 'Yazı nota eklendi (el yazısında hata olabilir).' : 'Fotoğrafta yazı bulunamadı.';
              if (yazi) metneEkle(yazi);
            } catch (e) { durumYazi.textContent = e.message; }
          },
        }, '🔤 Yazıya çevir') : null);
    }));
  }
  ciz();
  kap.append(h('span', {}, 'Fotoğraflar'), resimler, durumYazi,
    h('div', { class: 'dugme-satiri' },
      h('button', { type: 'button', class: 'dugme', onclick: () => kameraG.click() }, '📷 Çek'),
      h('button', { type: 'button', class: 'dugme', onclick: () => galeriG.click() }, '🖼️ Galeriden')),
    kameraG, galeriG);
  return kap;
}

export function buyukGoster(src) {
  const el = h('div', { class: 'buyuk-resim', onclick: () => el.remove() }, h('img', { src, alt: 'Fotoğraf' }));
  document.body.append(el);
}

// ---------- Görev formu ----------
export function gorevFormu(g = null, on = {}) {
  const v = { baslik: '', kategori: 'odev', teslim: '', saat: '', ilerleme: 0, toplamBirim: '', birim: '', aciklama: '', fotoIdler: [], ...(g || on) };
  v.fotoIdler = [...(v.fotoIdler || [])];
  let kategori = v.kategori || 'odev';
  const baslik = h('input', { type: 'text', value: v.baslik, placeholder: 'Ör. Diferansiyel ödevi', autofocus: !g });
  const teslim = h('input', { type: 'date', value: v.teslim || '' });
  const saat = h('input', { type: 'time', value: v.saat || '' });
  const ilerlemeDeger = h('b', {}, `%${v.ilerleme || 0}`);
  const ilerleme = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(v.ilerleme || 0), oninput: () => { ilerlemeDeger.textContent = `%${ilerleme.value}`; } });
  const toplam = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: v.toplamBirim || '', placeholder: 'Ör. 10' });
  const birim = h('input', { type: 'text', value: v.birim || '', placeholder: 'sayfa, soru…' });
  const ders = listeGirdisi('dl-ders', durum.dersler.map((d) => d.ad), (bul('dersler', v.dersId) || {}).ad, 'Ders (isteğe bağlı)');
  const proje = listeGirdisi('dl-proje', durum.projeler.map((p) => p.ad), (bul('projeler', v.projeId) || {}).ad, 'Proje (isteğe bağlı)');
  const aciklama = h('textarea', { placeholder: 'Ayrıntı (isteğe bağlı)', style: { minHeight: '70px' } }, v.aciklama || '');

  function kaydet() {
    const deg = {
      baslik: baslik.value.trim() || 'Görev', kategori, teslim: teslim.value || null, saat: saat.value || null,
      ilerleme: Number(ilerleme.value), toplamBirim: Number(toplam.value) || null, birim: birim.value.trim() || null,
      dersId: (dersBulVeyaOlustur(ders.inp.value) || {}).id || null,
      projeId: (projeBulVeyaOlustur(proje.inp.value, ['dersProjesi', 'topluluk', 'kisiselProje'].includes(kategori) ? kategori : 'kisiselProje') || {}).id || null,
      aciklama: aciklama.value.trim(), fotoIdler: v.fotoIdler,
    };
    if (deg.toplamBirim) deg.yapilanBirim = Math.round((deg.ilerleme / 100) * deg.toplamBirim);
    deg.tamamlandi = deg.ilerleme >= 100 ? true : (g ? (g.tamamlandi && deg.ilerleme >= 100) : false);
    if (deg.tamamlandi && !(g && g.tamamlanma)) deg.tamamlanma = new Date().toISOString();
    const k = g ? guncelle('gorevler', g.id, deg) : ekle('gorevler', deg);
    sayfaKapat();
    kayitBildirimi(g ? 'Görev güncellendi' : `✓ Görev eklendi: ${k.baslik}`, k.teslim ? [{ ad: '📅 Takvime', href: gorevLinki(k) }] : []);
  }

  sayfaAc(h('form', { onsubmit: (e) => { e.preventDefault(); kaydet(); } },
    h('h3', {}, g ? 'Görevi düzenle' : 'Yeni görev'),
    alan('Başlık', baslik),
    h('div', { class: 'alan' }, h('span', {}, 'Kategori'), katSecici(GOREV_KATEGORILERI, kategori, (k) => { kategori = k; })),
    h('div', { class: 'yan-yana' }, alan('Teslim tarihi', teslim), alan('Saat', saat)),
    h('label', { class: 'alan' }, h('span', {}, 'İlerleme ', ilerlemeDeger), ilerleme),
    h('div', { class: 'yan-yana' }, alan('Toplam iş miktarı', toplam), alan('Birim', birim)),
    h('div', { class: 'yan-yana' }, alan('Ders', ders.inp), alan('Proje', proje.inp)), ders.dl, proje.dl,
    alan('Açıklama', aciklama),
    fotoAlani(v.fotoIdler),
    dugmeler(
      h('button', { type: 'submit', class: 'dugme ana' }, 'Kaydet'),
      g && g.teslim ? h('a', { class: 'dugme', href: gorevLinki(g), target: '_blank', rel: 'noopener' }, "📅 Google Takvim'e ekle") : null,
      g ? h('button', { type: 'button', class: 'dugme tehlike', onclick: () => { if (onayIste('Görev silinsin mi?')) { sil('gorevler', g.id); sayfaKapat(); kayitBildirimi('Görev silindi'); } } }, 'Sil') : null,
    )));
}

// ---------- Plan (etkinlik) formu ----------
export function planUyarilari(plan) {
  const bugun = isoGun(new Date());
  const m = [];
  for (const c of yeniPlanCakismalari(plan, durum)) m.push(`⚠ Çakışma: ${c.baslangic}${c.bitis ? '–' + c.bitis : ''} ${c.baslik}`);
  if (plan.tarih) for (const r of riskliGorevGunUyarilari(plan.tarih, durum, bugun)) m.push(`⚠ ${r.mesaj}`);
  return m;
}

export function etkinlikFormu(e = null, on = {}) {
  const v = { baslik: '', kategori: 'sosyal', tarih: isoGun(new Date()), baslangic: '', bitis: '', aciklama: '', ...(e || on) };
  let kategori = v.kategori || 'sosyal';
  const baslik = h('input', { type: 'text', value: v.baslik, placeholder: 'Ör. Arkadaşlarla dışarı', autofocus: !e });
  const tarih = h('input', { type: 'date', value: v.tarih || '' });
  const bas = h('input', { type: 'time', value: v.baslangic || '' });
  const bit = h('input', { type: 'time', value: v.bitis || '' });
  const ders = listeGirdisi('dl-ders2', durum.dersler.map((d) => d.ad), (bul('dersler', v.dersId) || {}).ad, 'Ders (isteğe bağlı)');
  const aciklama = h('textarea', { placeholder: 'Ayrıntı (isteğe bağlı)', style: { minHeight: '60px' } }, v.aciklama || '');
  const uyariKutusu = h('div');
  const kontrol = () => {
    const m = planUyarilari({ id: e && e.id, tarih: tarih.value, baslangic: bas.value || null, bitis: bit.value || null });
    yerlestir(uyariKutusu, ...m.map((x) => h('div', { class: 'uyari-satiri' }, x)));
  };
  for (const x of [tarih, bas, bit]) x.addEventListener('change', kontrol);
  kontrol();

  function kaydet() {
    const deg = {
      baslik: baslik.value.trim() || 'Plan', kategori, tarih: tarih.value || isoGun(new Date()),
      baslangic: bas.value || null, bitis: bit.value || null, aciklama: aciklama.value.trim(),
      dersId: (dersBulVeyaOlustur(ders.inp.value) || {}).id || null,
    };
    if (deg.baslangic && deg.bitis && dakika(deg.bitis) <= dakika(deg.baslangic)) deg.bitis = null;
    const uyarilar = planUyarilari({ ...deg, id: e && e.id });
    const k = e ? guncelle('etkinlikler', e.id, deg) : ekle('etkinlikler', deg);
    sayfaKapat();
    kayitBildirimi(e ? 'Plan güncellendi' : `✓ Plan eklendi: ${k.baslik}`, [{ ad: '📅 Takvime', href: etkinlikLinki(k) }]);
    if (uyarilar.length) bildir(uyarilar.join('\n'), { uyari: true, sure: 8000 });
  }

  sayfaAc(h('form', { onsubmit: (ev) => { ev.preventDefault(); kaydet(); } },
    h('h3', {}, e ? 'Planı düzenle' : 'Yeni plan'),
    alan('Başlık', baslik),
    h('div', { class: 'alan' }, h('span', {}, 'Kategori'), katSecici(ETKINLIK_KATEGORILERI, kategori, (k) => { kategori = k; })),
    alan('Tarih', tarih),
    h('div', { class: 'yan-yana' }, alan('Başlangıç', bas), alan('Bitiş', bit)),
    uyariKutusu,
    alan('Ders', ders.inp), ders.dl,
    alan('Açıklama', aciklama),
    dugmeler(
      h('button', { type: 'submit', class: 'dugme ana' }, 'Kaydet'),
      e ? h('a', { class: 'dugme', href: etkinlikLinki(e), target: '_blank', rel: 'noopener' }, "📅 Google Takvim'e ekle") : null,
      e ? h('button', { type: 'button', class: 'dugme tehlike', onclick: () => { if (onayIste('Plan silinsin mi?')) { sil('etkinlikler', e.id); sayfaKapat(); kayitBildirimi('Plan silindi'); } } }, 'Sil') : null,
    )));
}

// ---------- Not formu ----------
export function notFormu(n = null, on = {}) {
  const v = { metin: '', gun: isoGun(new Date()), dersId: null, projeId: null, gorevId: null, fotoIdler: [], ...(n || on) };
  v.fotoIdler = [...(v.fotoIdler || [])];
  // Yeni notta o saatteki ders önerilir
  const oneri = !n && !v.dersId ? suankiDers(durum, new Date()) : null;
  if (oneri) v.dersId = oneri.id;
  const metin = h('textarea', { placeholder: 'Notunu yaz…', autofocus: !n }, v.metin);
  const ders = h('select', {}, h('option', { value: '' }, '— Ders yok —'), durum.dersler.map((d) => h('option', { value: d.id, selected: d.id === v.dersId }, d.ad)));
  const proje = h('select', {}, h('option', { value: '' }, '— Proje yok —'), durum.projeler.map((p) => h('option', { value: p.id, selected: p.id === v.projeId }, p.ad)));
  const gorev = h('select', {}, h('option', { value: '' }, '— Görev yok —'),
    durum.gorevler.filter((g) => !g.tamamlandi || g.id === v.gorevId).map((g) => h('option', { value: g.id, selected: g.id === v.gorevId }, g.baslik)));
  const gun = h('input', { type: 'date', value: v.gun });

  function kaydet() {
    const deg = { metin: metin.value.trim(), dersId: ders.value || null, projeId: proje.value || null, gorevId: gorev.value || null, gun: gun.value || isoGun(new Date()), fotoIdler: v.fotoIdler };
    if (!deg.metin && !deg.fotoIdler.length) { bildir('Not boş.'); return; }
    if (n) guncelle('notlar', n.id, deg); else ekle('notlar', deg);
    // Göreve bağlanan fotoğraflar görevde de görünsün
    if (deg.gorevId && deg.fotoIdler.length) {
      const g = bul('gorevler', deg.gorevId);
      const yeni = [...new Set([...(g.fotoIdler || []), ...deg.fotoIdler])];
      guncelle('gorevler', g.id, { fotoIdler: yeni }, { gecmis: false });
    }
    sayfaKapat();
    kayitBildirimi(n ? 'Not güncellendi' : '✓ Not kaydedildi');
  }

  sayfaAc(h('form', { onsubmit: (e) => { e.preventDefault(); kaydet(); } },
    h('h3', {}, n ? 'Notu düzenle' : 'Yeni not'),
    oneri ? h('div', { class: 'uyari-satiri', style: { color: 'var(--yazi-2)' } }, `🎓 Şu an ${oneri.ad} dersindesin; not bu derse bağlandı (değiştirebilirsin).`) : null,
    h('label', { class: 'alan' }, h('span', {}, 'Not'), metin),
    fotoAlani(v.fotoIdler, { metneEkle: (y) => { metin.value = (metin.value ? metin.value + '\n\n' : '') + y; } }),
    h('div', { class: 'yan-yana' }, alan('Ders', ders), alan('Gün', gun)),
    h('div', { class: 'yan-yana' }, alan('Proje', proje), alan('Görev', gorev)),
    dugmeler(
      h('button', { type: 'submit', class: 'dugme ana' }, 'Kaydet'),
      n ? h('button', { type: 'button', class: 'dugme tehlike', onclick: () => { if (onayIste('Not silinsin mi?')) { sil('notlar', n.id); sayfaKapat(); kayitBildirimi('Not silindi'); } } }, 'Sil') : null,
    )));
}

// ---------- Program formu ----------
export function programFormu(p = null, on = {}) {
  const v = { tur: 'ders', baslik: '', gunler: [], baslangic: '09:00', bitis: '10:00', yer: '', ...(p || on) };
  let tur = v.tur;
  const gunler = new Set(v.gunler || []);
  const baslik = h('input', { type: 'text', value: v.baslik, placeholder: 'Ör. Statik', autofocus: !p });
  const bas = h('input', { type: 'time', value: v.baslangic || '' });
  const bit = h('input', { type: 'time', value: v.bitis || '' });
  const yer = h('input', { type: 'text', value: v.yer || '', placeholder: 'Derslik, salon… (isteğe bağlı)' });
  const uyariKutusu = h('div');
  const gunKutusu = h('div', { class: 'gun-secici' });
  const ciz = () => {
    yerlestir(gunKutusu, ...GUN_KISA.map((g, i) => h('button', {
      type: 'button', class: gunler.has(i) ? 'secili' : '',
      onclick: () => { if (gunler.has(i)) gunler.delete(i); else gunler.add(i); ciz(); kontrol(); },
    }, g)));
  };
  const kontrol = () => {
    const yeni = { baslangic: bas.value, bitis: bit.value };
    const m = [];
    for (const x of durum.programlar) {
      if (p && x.id === p.id) continue;
      const ortak = (x.gunler || []).filter((g) => gunler.has(g));
      if (ortak.length && cakisiyorMu(x, yeni)) m.push(`⚠ ${ortak.map((g) => GUN_KISA[g]).join(', ')}: ${x.baslik} (${x.baslangic}–${x.bitis}) ile çakışıyor`);
    }
    yerlestir(uyariKutusu, ...m.map((x) => h('div', { class: 'uyari-satiri' }, x)));
  };
  bas.addEventListener('change', kontrol); bit.addEventListener('change', kontrol);
  ciz(); kontrol();

  function kaydet() {
    if (!gunler.size) { bildir('En az bir gün seç.'); return; }
    if (!bas.value) { bildir('Başlangıç saatini gir.'); return; }
    const deg = { tur, baslik: baslik.value.trim() || KATEGORILER[tur].ad, gunler: [...gunler].sort(), baslangic: bas.value, bitis: bit.value || null, yer: yer.value.trim() };
    if (deg.bitis && dakika(deg.bitis) <= dakika(deg.baslangic)) deg.bitis = null;
    if (tur === 'ders') deg.dersId = dersBulVeyaOlustur(deg.baslik).id;
    if (p) guncelle('programlar', p.id, deg); else ekle('programlar', deg);
    sayfaKapat();
    kayitBildirimi(p ? 'Program güncellendi' : `✓ Programa eklendi: ${deg.baslik}`);
  }

  sayfaAc(h('form', { onsubmit: (e) => { e.preventDefault(); kaydet(); } },
    h('h3', {}, p ? 'Programı düzenle' : 'Haftalık programa ekle'),
    h('div', { class: 'alan' }, h('span', {}, 'Tür'), katSecici(PROGRAM_TURLERI, tur, (k) => { tur = k; })),
    alan('Ad', baslik),
    h('div', { class: 'alan' }, h('span', {}, 'Günler (her hafta tekrar eder)'), gunKutusu),
    h('div', { class: 'yan-yana' }, alan('Başlangıç', bas), alan('Bitiş', bit)),
    uyariKutusu,
    alan('Yer', yer),
    dugmeler(
      h('button', { type: 'submit', class: 'dugme ana' }, 'Kaydet'),
      p ? h('a', { class: 'dugme', href: programLinki(p), target: '_blank', rel: 'noopener' }, "📅 Google Takvim'e ekle") : null,
      p ? h('button', { type: 'button', class: 'dugme tehlike', onclick: () => { if (onayIste('Program silinsin mi?')) { sil('programlar', p.id); sayfaKapat(); kayitBildirimi('Program silindi'); } } }, 'Sil') : null,
    )));
}

export { tarihMetni };
