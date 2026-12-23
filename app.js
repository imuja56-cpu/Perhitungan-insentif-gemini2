const STORAGE_KEY = 'kalkulator_insentif_store_v3';
const RIWAYAT_KEY = 'kalkulator_insentif_riwayat_v3';
let posisi = [];
let riwayat = [];
let hasilTerakhir = null;
let deferredPrompt = null;

function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}
function rupiah(n) {
  return 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
}
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._t);
  window._t = setTimeout(() => { el.style.display = 'none'; }, 2600);
}
function jumlahHariBulan(ym) {
  if (!ym || !ym.includes('-')) return 30;
  const parts = ym.split('-').map(Number);
  if (parts.length !== 2 || !parts[0] || !parts[1]) return 30;
  return new Date(parts[0], parts[1], 0).getDate();
}
function formatPeriodeIndo(ym) {
  if (!ym || !ym.includes('-')) return '-';
  const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const parts = ym.split('-').map(Number);
  return (bulan[(parts[1] || 1) - 1] || '') + ' ' + (parts[0] || '');
}

// PWA Install Prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById('btnInstallHeader');
  const banner = document.getElementById('installBanner');
  if (btn) btn.style.display = 'inline-flex';
  if (banner) banner.style.display = 'flex';
});

async function pasangAplikasi() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (outcome === 'accepted') {
      toast('Aplikasi sedang dipasang di HP Anda');
      const banner = document.getElementById('installBanner');
      if (banner) banner.style.display = 'none';
    }
  } else {
    bukaTab('panduan', document.querySelectorAll('nav.bottom-nav button')[4]);
    toast('Lihat panduan pemasangan di layar utama HP');
  }
}

function init() {
  const now = new Date();
  const ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const periodeEl = document.getElementById('periode');
  const hariEl = document.getElementById('hariPeriode');
  if (periodeEl) periodeEl.value = ym;
  if (hariEl) hariEl.value = jumlahHariBulan(ym);

  const saved = safeGet(STORAGE_KEY, null);
  riwayat = safeGet(RIWAYAT_KEY, []);
  if (saved && Array.isArray(saved) && saved.length) {
    posisi = saved;
  } else {
    muatContoh(true);
  }
  renderRiwayat();
  hitungSemua();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
function muatContoh(silent) {
  const hari = Number(document.getElementById('hariPeriode').value) || 30;
  posisi = [
    { id: 1, jabatan: 'Supervisor 1st Man', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 2, jabatan: 'Supervisor 2nd Man', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 3, jabatan: 'Supervisor 3rd Man', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 4, jabatan: 'Senior Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 5, jabatan: 'Senior Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 6, jabatan: 'Junior Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 7, jabatan: 'Junior Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 8, jabatan: 'Trainee Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari },
    { id: 9, jabatan: 'Trainee Crew', statusRotasi: 'Normal', masaKerja: 'lebih', hariKerja: hari }
  ];
  safeSet(STORAGE_KEY, posisi);
  hitungSemua();
  if (!silent) toast('Data contoh berhasil dimuat');
}
function onPeriodeChange() {
  const ym = document.getElementById('periode').value;
  const d = jumlahHariBulan(ym);
  document.getElementById('hariPeriode').value = d;
  document.getElementById('hariKerjaInput').max = d;
  hitungSemua();
}
function onKategoriChange() {
  const kat = document.getElementById('kategori').value;
  document.getElementById('opsiKategoriB').style.display = (kat === 'B') ? 'block' : 'none';
  hitungSemua();
}
function tambahPosisi() {
  const hariPeriode = Math.max(1, Number(document.getElementById('hariPeriode').value) || 30);
  const jabatan = document.getElementById('jabatanInput').value;
  const hariKerja = Number(document.getElementById('hariKerjaInput').value);
  const statusRotasi = document.getElementById('statusRotasiInput').value;
  const masaKerja = document.getElementById('masaKerjaInput').value;
  if (isNaN(hariKerja) || hariKerja < 0 || hariKerja > hariPeriode) {
    toast('Jumlah hari kerja harus antara 0 sampai ' + hariPeriode);
    return;
  }
  posisi.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    jabatan, statusRotasi, masaKerja, hariKerja
  });
  safeSet(STORAGE_KEY, posisi);
  hitungSemua();
  toast('Posisi ' + jabatan + ' ditambahkan');
}
function hapusPosisi(id) {
  posisi = posisi.filter(p => p.id !== id);
  safeSet(STORAGE_KEY, posisi);
  hitungSemua();
  toast('Posisi dihapus');
}
function poinJabatan(jabatan, kategori, masaKerja) {
  if (jabatan.startsWith('Supervisor')) return 0;
  if (masaKerja === 'kurang') return 0;
  if (jabatan === 'Trainee Crew') return 2;
  if (jabatan === 'Junior Crew') return 3;
  if (jabatan === 'Senior Crew') return 4;
  if (jabatan === 'Crew Incharge') return kategori === 'C' ? 5 : 4;
  return 0;
}
function hitungSemua() {
  const ym = document.getElementById('periode').value;
  const hariPeriode = Math.max(1, Number(document.getElementById('hariPeriode').value) || 30);
  const total = Math.max(0, Number(document.getElementById('totalInsentif').value) || 0);
  const kat = document.getElementById('kategori').value;
  const subB = document.getElementById('subKategoriB').value;

  document.getElementById('infoPeriode').textContent =
    'Periode aktif: ' + formatPeriodeIndo(ym) + ' (' + hariPeriode + ' hari).';

  const counter = {};
  const daftar = posisi.map(p => {
    counter[p.jabatan] = (counter[p.jabatan] || 0) + 1;
    return { ...p, label: p.jabatan + ' #' + counter[p.jabatan] };
  });

  let porsiSpv = 0, porsiCrew = 0, tambahanCrew = 0;
  let aturanSpv = {};
  if (kat === 'A') {
    porsiSpv = total * 0.50;
    porsiCrew = total * 0.50;
    aturanSpv = { 'Supervisor 1st Man': 0.40, 'Supervisor 2nd Man': 0.35, 'Supervisor 3rd Man': 0.25 };
  } else if (kat === 'B') {
    porsiSpv = total * 0.40;
    porsiCrew = total * 0.60;
    aturanSpv = subB === '55-45'
      ? { 'Supervisor 1st Man': 0.55, 'Supervisor 2nd Man': 0.45 }
      : { 'Supervisor 1st Man': 0.60, 'Supervisor 2nd Man': 0.40 };
  } else {
    porsiSpv = total * 0.40;
    tambahanCrew = porsiSpv * 0.30;
    porsiCrew = total * 0.60 + tambahanCrew;
    aturanSpv = { 'Supervisor 1st Man': 0.70 };
  }

  const crewList = daftar.filter(d => !d.jabatan.startsWith('Supervisor'));
  let totalPoin = 0;
  const crewCalc = crewList.map(c => {
    const pt = poinJabatan(c.jabatan, kat, c.masaKerja);
    const faktorHari = Math.min(Math.max(c.hariKerja, 0), hariPeriode) / hariPeriode;
    const poinEfektif = pt * faktorHari;
    totalPoin += poinEfektif;
    return { ...c, poinDasar: pt, poinEfektif, faktorHari };
  });

  const nilaiSatuPoin = totalPoin > 0 ? porsiCrew / totalPoin : 0;

  const spvList = daftar.filter(d => d.jabatan.startsWith('Supervisor'));
  const hasilSpv = spvList.map(s => {
    const persen = aturanSpv[s.jabatan] || 0;
    const alokasiJabatan = porsiSpv * persen;
    const jmlSama = spvList.filter(x => x.jabatan === s.jabatan).length || 1;
    const faktorHari = Math.min(Math.max(s.hariKerja, 0), hariPeriode) / hariPeriode;
    const hak = (alokasiJabatan / jmlSama) * faktorHari;
    const catatan = s.hariKerja > hariPeriode ? 'Hari melebihi periode' :
                    (persen === 0 ? 'Tidak masuk skema kategori ini' :
                    (s.hariKerja < hariPeriode ? 'Prorata ' + s.hariKerja + '/' + hariPeriode + ' hari' : 'Penuh'));
    return { ...s, poinDasar: 0, faktorHari, nominal: Math.round(hak), persen: Math.round(persen * 100) + '%', catatan };
  });

  const hasilCrew = crewCalc.map(c => {
    const nominal = c.poinEfektif * nilaiSatuPoin;
    let catatan = c.masaKerja === 'kurang' ? 'Masa kerja 1 bulan atau kurang (0 poin)' :
                  (c.jabatan === 'Crew Incharge' && kat === 'B' ? 'Masuk Senior Crew (4 poin)' :
                  (c.hariKerja < hariPeriode ? 'Prorata ' + c.hariKerja + '/' + hariPeriode + ' hari' : 'Penuh'));
    if (c.hariKerja > hariPeriode) catatan = 'Hari melebihi periode';
    return { ...c, nominal: Math.round(nominal), persen: c.poinDasar + ' poin', catatan };
  });

  const semua = [...hasilSpv, ...hasilCrew];
  const totalTerbagi = semua.reduce((a, b) => a + b.nominal, 0);
  const selisih = total - totalTerbagi;

  hasilTerakhir = {
    ym, hariPeriode, total, kat, subB, porsiSpv, porsiCrew, tambahanCrew,
    totalPoin, nilaiSatuPoin, semua, totalTerbagi, selisih
  };

  renderKalkulator();
  renderKaryawan(daftar);
  renderAudit();
}
function renderKalkulator() {
  const h = hasilTerakhir;
  document.getElementById('ringkasanUtama').innerHTML = `
    <div class="stat-grid">
      <div class="stat-box"><div class="lbl">Total Insentif Store</div><div class="val">${rupiah(h.total)}</div></div>
      <div class="stat-box"><div class="lbl">Total Terdistribusi</div><div class="val">${rupiah(h.totalTerbagi)}</div></div>
      <div class="stat-box"><div class="lbl">Hak Supervisor</div><div class="val">${rupiah(h.porsiSpv - h.tambahanCrew)}</div></div>
      <div class="stat-box"><div class="lbl">Hak Crew (Total)</div><div class="val">${rupiah(h.porsiCrew)}</div></div>
      <div class="stat-box"><div class="lbl">Total Poin Efektif Crew</div><div class="val">${h.totalPoin.toFixed(2)}</div></div>
      <div class="stat-box"><div class="lbl">Nilai 1 Poin</div><div class="val">${rupiah(h.nilaiSatuPoin)}</div></div>
    </div>
    ${h.tambahanCrew > 0 ? `<p class="note">Termasuk tambahan 30% dari porsi Supervisor sebesar <strong>${rupiah(h.tambahanCrew)}</strong> ke dana insentif Crew.</p>` : ''}
  `;
  const rows = h.semua.map(r => `
    <tr>
      <td>${r.label}</td>
      <td>${r.statusRotasi}</td>
      <td class="num">${r.hariKerja} hari</td>
      <td class="num">${r.persen}</td>
      <td class="num"><strong>${rupiah(r.nominal)}</strong></td>
      <td>${r.catatan}</td>
    </tr>
  `).join('');
  document.getElementById('tabelHasil').innerHTML = `
    <table>
      <thead><tr><th>Jabatan</th><th>Status Rotasi</th><th class="num">Hari Kerja</th><th class="num">Porsi / Poin</th><th class="num">Nominal</th><th>Keterangan</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6">Belum ada data posisi karyawan.</td></tr>'}</tbody>
    </table>
  `;
}
function renderKaryawan(daftar) {
  document.getElementById('jumlahPosisi').textContent = daftar.length;
  document.getElementById('daftarKaryawan').innerHTML = daftar.map(d => `
    <div class="list-item">
      <div>
        <div class="title">${d.label}</div>
        <div class="meta">Status: ${d.statusRotasi} · Hari kerja: ${d.hariKerja} hari · Masa kerja: ${d.masaKerja === 'lebih' ? 'Lebih dari 1 bulan' : '1 bulan atau kurang'}</div>
      </div>
      <button class="btn btn-danger" onclick="hapusPosisi(${d.id})">Hapus</button>
    </div>
  `).join('') || '<p class="note">Belum ada posisi ditambahkan.</p>';
}
function renderAudit() {
  const h = hasilTerakhir;
  const peringatan = [];
  if (Math.abs(h.selisih) > 100) peringatan.push('Terdapat selisih antara total insentif dan total terdistribusi sebesar ' + rupiah(h.selisih) + ' (biasanya karena jumlah Supervisor belum lengkap atau hari kerja kurang dari periode penuh).');
  h.semua.forEach(r => {
    if (r.hariKerja > h.hariPeriode) peringatan.push(r.label + ': jumlah hari kerja (' + r.hariKerja + ') melebihi hari periode (' + h.hariPeriode + ').');
  });
  const lulus = peringatan.length === 0;
  document.getElementById('auditStatus').innerHTML = `
    <p><span class="badge ${lulus ? 'badge-ok' : 'badge-warn'}">${lulus ? 'Sesuai' : 'Perlu Diperiksa'}</span></p>
    <p class="note" style="margin-top:8px;">Total Input: <strong>${rupiah(h.total)}</strong> · Terdistribusi: <strong>${rupiah(h.totalTerbagi)}</strong> · Selisih: <strong>${rupiah(h.selisih)}</strong></p>
    ${peringatan.map(p => `<p class="note" style="color:#b45309;">• ${p}</p>`).join('')}
  `;
  document.getElementById('auditLangkah').innerHTML = `
    <div class="step-box"><div class="st-title">Langkah 1: Periode dan Kategori</div>Periode ${formatPeriodeIndo(h.ym)} (${h.hariPeriode} hari), Kategori ${h.kat}, Total Insentif ${rupiah(h.total)}.</div>
    <div class="step-box"><div class="st-title">Langkah 2: Alokasi Dana Supervisor</div>Porsi awal Supervisor: ${rupiah(h.porsiSpv)}${h.tambahanCrew > 0 ? ', dialihkan ke Crew sebesar ' + rupiah(h.tambahanCrew) : ''}.</div>
    <div class="step-box"><div class="st-title">Langkah 3: Alokasi Dana Crew</div>Total dana Crew yang dibagikan: ${rupiah(h.porsiCrew)}.</div>
    <div class="step-box"><div class="st-title">Langkah 4: Penyaringan Masa Kerja dan Poin</div>Total poin efektif Crew (masa kerja lebih dari 1 bulan, sudah dikali prorata hari kerja): ${h.totalPoin.toFixed(2)} poin.</div>
    <div class="step-box"><div class="st-title">Langkah 5: Nilai 1 Poin</div>${rupiah(h.porsiCrew)} dibagi ${h.totalPoin.toFixed(2)} = ${rupiah(h.nilaiSatuPoin)} per poin.</div>
    <div class="step-box"><div class="st-title">Langkah 6: Rekonsiliasi Akhir</div>Total terdistribusi ${rupiah(h.totalTerbagi)}, selisih pembulatan/prorata ${rupiah(h.selisih)}.</div>
  `;
  const rows = h.semua.map(r => `
    <tr>
      <td>${r.label}</td>
      <td class="num">${r.hariKerja}/${h.hariPeriode}</td>
      <td class="num">${r.persen}</td>
      <td class="num">${rupiah(r.nominal)}</td>
      <td>${r.catatan}</td>
    </tr>
  `).join('');
  document.getElementById('auditTabel').innerHTML = `
    <table>
      <thead><tr><th>Jabatan</th><th class="num">Hari Kerja</th><th class="num">Porsi / Poin</th><th class="num">Terhitung</th><th>Status Audit</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
function simpanRiwayat() {
  const h = hasilTerakhir;
  riwayat.unshift({ waktu: new Date().toLocaleString('id-ID'), ...h });
  safeSet(RIWAYAT_KEY, riwayat.slice(0, 30));
  renderRiwayat();
  toast('Disimpan ke Riwayat');
}
function renderRiwayat() {
  document.getElementById('daftarRiwayat').innerHTML = riwayat.map((r, i) => `
    <div class="list-item">
      <div>
        <div class="title">${formatPeriodeIndo(r.ym)} · Kategori ${r.kat}</div>
        <div class="meta">Total: ${rupiah(r.total)} · Terdistribusi: ${rupiah(r.totalTerbagi)} · ${r.waktu}</div>
      </div>
      <button class="btn btn-danger" onclick="hapusRiwayat(${i})">Hapus</button>
    </div>
  `).join('') || '<p class="note">Belum ada riwayat perhitungan tersimpan.</p>';
}
function hapusRiwayat(idx) {
  riwayat.splice(idx, 1);
  safeSet(RIWAYAT_KEY, riwayat);
  renderRiwayat();
}
function teksRingkasan() {
  const h = hasilTerakhir;
  let t = `*Laporan Insentif Store*\nPeriode: ${formatPeriodeIndo(h.ym)} (${h.hariPeriode} hari)\nKategori: ${h.kat}\nTotal Insentif: ${rupiah(h.total)}\nNilai 1 Poin: ${rupiah(h.nilaiSatuPoin)}\n\n*Rincian Per Jabatan:*\n`;
  h.semua.forEach(r => {
    t += `- ${r.label} (${r.hariKerja} hari, ${r.persen}): ${rupiah(r.nominal)}\n`;
  });
  t += `\nTotal Terdistribusi: ${rupiah(h.totalTerbagi)}\nSelisih: ${rupiah(h.selisih)}`;
  return t;
}
function salinWhatsApp() {
  const t = teksRingkasan();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(() => toast('Ringkasan disalin untuk WhatsApp')).catch(() => fallbackCopy(t));
  } else {
    fallbackCopy(t);
  }
}
function fallbackCopy(t) {
  const ta = document.createElement('textarea');
  ta.value = t; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Ringkasan disalin untuk WhatsApp'); } catch (e) {}
  document.body.removeChild(ta);
}
function unduhCSV() {
  const h = hasilTerakhir;
  let csv = 'Jabatan,Status Rotasi,Hari Kerja,Porsi atau Poin,Nominal,Keterangan\n';
  h.semua.forEach(r => {
    csv += `"${r.label}","${r.statusRotasi}",${r.hariKerja},"${r.persen}",${r.nominal},"${r.catatan}"\n`;
  });
  unduhFile('insentif-store-' + h.ym + '.csv', csv, 'text/csv;charset=utf-8;');
}
function unduhJSON() {
  const h = hasilTerakhir;
  unduhFile('insentif-store-' + h.ym + '.json', JSON.stringify(h, null, 2), 'application/json');
}
function unduhFile(nama, isi, tipe) {
  const blob = new Blob([isi], { type: tipe });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('Mengunduh ' + nama);
}
function bukaTab(nama, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('tab-' + nama);
  if (target) target.classList.add('active');
  document.querySelectorAll('nav.bottom-nav button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  window.scrollTo(0, 0);
}
window.addEventListener('error', (e) => {
  console.error(e);
  toast('Terjadi gangguan, silakan muat ulang halaman.');
});
document.addEventListener('DOMContentLoaded', init);
