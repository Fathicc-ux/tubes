const el = (id) => document.getElementById(id);

const filterKlub = el('filterKlub');
const filterNegara = el('filterNegara');
const inputN = el('n');
const inputContoh = el('contoh');
const maksLabel = el('maks');
const daftarBody = el('daftarPemain');
const infoHalaman = el('infoHalaman');
const inputHal = el('halaman');
const jumlahHal = el('jumlahHalaman');
const tombolSebelum = el('sebelumnya');
const tombolBerikut = el('berikutnya');
const jumlahTerpilih = el('jumlahTerpilih');
const modeInfo = el('modeInfo');
const galat = el('galat');
const hasilEl = el('hasil');
const tombolHitung = el('hitung');

let halaman = 1;
let totalHalaman = 1;
let totalPemain = 0;
let itemHalaman = new Map();   // pemain yang tampil di halaman aktif
const terpilih = new Map();    // pemain yang dipilih manual (lintas halaman)
let chartFakt = null;

const angka = (x) => Number(x).toLocaleString('id-ID');
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function tampilGalat(pesan) { galat.textContent = pesan || ''; }
function paramFilter() {
  return `klub=${encodeURIComponent(filterKlub.value)}&negara=${encodeURIComponent(filterNegara.value)}`;
}

async function muatDaftar() {
  try {
    const res = await fetch(`/api/pemain?${paramFilter()}&halaman=${halaman}`);
    const d = await res.json();
    totalPemain = d.total;
    totalHalaman = d.jumlahHalaman;
    halaman = d.halaman;

    maksLabel.textContent = `(Maks: ${angka(totalPemain)})`;
    inputN.max = totalPemain;

    itemHalaman = new Map(d.items.map((it) => [it.id, it]));
    daftarBody.innerHTML = '';
    for (const it of d.items) {
      const tr = document.createElement('tr');
      const dipilih = terpilih.has(it.id);
      tr.className = dipilih ? 'dipilih' : '';
      tr.innerHTML =
        `<td><input type="checkbox" data-id="${it.id}" ${dipilih ? 'checked' : ''}></td>` +
        `<td>${it.no}</td><td>${esc(it.nama)}</td><td>${esc(it.klub)}</td><td>${esc(it.negara)}</td>` +
        `<td>${esc(it.posisi)}</td><td>${it.overall}</td><td>${it.penalti}</td>`;
      daftarBody.appendChild(tr);
    }

    if (totalPemain === 0) {
      infoHalaman.textContent = 'Tidak ada pemain pada filter aktif.';
    } else {
      const mulai = (halaman - 1) * d.ukuranHalaman + 1;
      const akhir = Math.min(halaman * d.ukuranHalaman, totalPemain);
      infoHalaman.textContent = `Menampilkan ${angka(mulai)}-${angka(akhir)} dari ${angka(totalPemain)} pemain pada filter aktif.`;
    }

    inputHal.value = halaman;
    inputHal.max = totalHalaman;
    jumlahHal.textContent = totalHalaman;
    tombolSebelum.disabled = halaman <= 1;
    tombolBerikut.disabled = halaman >= totalHalaman;
    updateInfoPilihan();
  } catch (err) {
    tampilGalat('Gagal memuat daftar pemain: ' + err);
  }
}

function updateInfoPilihan() {
  const n = parseInt(inputN.value, 10) || 0;
  const m = terpilih.size;
  jumlahTerpilih.textContent = `Dipilih manual: ${m} pemain`;
  if (m === 0) {
    modeInfo.textContent = `Mode otomatis: menggunakan ${n} pemain teratas pada filter aktif.`;
  } else if (m < n) {
    modeInfo.textContent = `Mode campuran: ${m} pemain dipilih manual, ${n - m} sisanya diambil dari urutan teratas pada filter aktif.`;
  } else if (m === n) {
    modeInfo.textContent = `Mode manual: ${n} pemain dipilih sendiri.`;
  } else {
    modeInfo.textContent = `Pemain yang dipilih (${m}) lebih banyak dari n (${n}). Kurangi pilihan atau naikkan n.`;
  }
}

daftarBody.addEventListener('change', (e) => {
  if (e.target.type !== 'checkbox') return;
  const id = Number(e.target.dataset.id);
  if (e.target.checked) {
    terpilih.set(id, itemHalaman.get(id));
  } else {
    terpilih.delete(id);
  }
  e.target.closest('tr').className = e.target.checked ? 'dipilih' : '';
  updateInfoPilihan();
});

filterKlub.addEventListener('change', () => { halaman = 1; muatDaftar(); });
filterNegara.addEventListener('change', () => { halaman = 1; muatDaftar(); });
el('reset').addEventListener('click', () => {
  filterKlub.value = '';
  filterNegara.value = '';
  halaman = 1;
  muatDaftar();
});
el('kosongkan').addEventListener('click', () => {
  terpilih.clear();
  muatDaftar();
});
inputN.addEventListener('input', updateInfoPilihan);
inputContoh.addEventListener('change', () => {
  inputN.value = inputContoh.value;
  updateInfoPilihan();
});
tombolSebelum.addEventListener('click', () => { halaman--; muatDaftar(); });
tombolBerikut.addEventListener('click', () => { halaman++; muatDaftar(); });
inputHal.addEventListener('change', () => {
  let v = parseInt(inputHal.value, 10);
  if (isNaN(v) || v < 1) v = 1;
  if (v > totalHalaman) v = totalHalaman;
  halaman = v;
  muatDaftar();
});

tombolHitung.addEventListener('click', hitung);

async function hitung() {
  tampilGalat('');
  const n = parseInt(inputN.value, 10);
  if (isNaN(n) || n < 1) {
    tampilGalat('Jumlah pemain (n) harus berupa angka minimal 1.');
    return;
  }
  tombolHitung.disabled = true;
  hasilEl.innerHTML = '<section class="kartu"><p>Sedang menghitung dan menguji running time. Untuk n besar ini bisa memakan beberapa detik...</p></section>';
  try {
    const res = await fetch('/api/hitung', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        klub: filterKlub.value,
        negara: filterNegara.value,
        n: n,
        ids: [...terpilih.keys()],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      hasilEl.innerHTML = '';
      tampilGalat(data.galat);
      return;
    }
    renderHasil(data);
    hasilEl.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    hasilEl.innerHTML = '';
    tampilGalat('Gagal menghubungi server: ' + err);
  } finally {
    tombolHitung.disabled = false;
  }
}

function buatGrafik(idKanvas, labels, iter, rek, sumbuY, sumbuX) {
  if (typeof Chart === 'undefined') return null; // Chart.js tidak termuat (tidak ada internet)
  return new Chart(el(idKanvas), {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        { label: 'Iteratif (Rata-rata)', data: iter, borderColor: '#3478eb', backgroundColor: '#3478eb', tension: 0.2 },
        { label: 'Rekursif (Rata-rata)', data: rek, borderColor: '#e34f61', backgroundColor: '#e34f61', tension: 0.2 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      color: '#000',
      scales: {
        x: { title: { display: true, text: sumbuX } },
        y: { title: { display: true, text: sumbuY }, beginAtZero: true },
      },
    },
  });
}

function renderHasil(d) {
  if (chartFakt) { chartFakt.destroy(); chartFakt = null; }

  const nomorGrafik = d.urutan && d.urutan.length ? 5 : 4;
  const teksJumlah = d.digit <= 60
    ? d.awalFaktorial
    : `${d.awalFaktorial}... (${angka(d.digit)} digit)`;

  let html = '';

  html += `
  <section class="kartu">
    <h2>2. Pemain Penendang (${d.n} pemain)</h2>
    <div class="tabel-wrap">
      <table>
        <thead><tr><th>#</th><th>Nama</th><th>Klub</th><th>Negara</th><th>Posisi</th><th>Overall</th><th>Penalti</th><th>Sumber</th></tr></thead>
        <tbody>
          ${d.pemain.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.nama)}</td><td>${esc(p.klub)}</td><td>${esc(p.negara)}</td><td>${esc(p.posisi)}</td><td>${p.overall}</td><td>${p.penalti}</td><td>${p.sumber === 'manual' ? 'Manual' : 'Otomatis'}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  </section>`;

  html += `
  <section class="kartu">
    <h2>3. Jumlah Kemungkinan Urutan</h2>
    <p class="besar">${d.n}! = ${teksJumlah}</p>
    <p>Dihitung dengan faktorial iteratif (1 × 2 × … × ${d.n}). ${d.cek ? 'Hasil faktorial rekursif sama.' : '<span class="galat">Hasil faktorial rekursif tidak sama!</span>'}</p>
    ${d.catatan ? `<p class="info">${esc(d.catatan)}</p>` : ''}
  </section>`;

  if (d.urutan && d.urutan.length) {
    html += `
    <section class="kartu">
      <h2>4. Daftar Kombinasi Urutan Penendang</h2>
      <p>${d.dibatasi
        ? `Menampilkan ${angka(d.urutan.length)} dari ${teksJumlah} kombinasi pertama.`
        : `Menampilkan seluruh ${angka(d.urutan.length)} kombinasi.`}</p>
      <div class="tabel-wrap">
        <table>
          <thead><tr><th>#</th>${d.kolom.map((k) => `<th>Tendangan ${k}</th>`).join('')}</tr></thead>
          <tbody>
            ${d.urutan.map((baris, i) => `<tr><td>${i + 1}</td>${baris.map((nm) => `<td>${esc(nm)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>`;
  }

  html += `
  <section class="kartu">
    <h2>${nomorGrafik}. Grafik Perbandingan Running Time (Iteratif vs Rekursif)</h2>
    <p class="info">Diuji untuk ukuran masukan ${d.fakt.length} titik, sampai n = ${angka(d.n)}.</p>
    <div class="grafik"><canvas id="grafikFakt"></canvas></div>
  </section>
  <section class="kartu">
    <h2>${nomorGrafik + 1}. Tabel Hasil Pengujian Rata-rata</h2>
    <div class="tabel-wrap">
      <table>
        <thead><tr><th>Jumlah Pemain (n)</th><th>Hasil Faktorial (n!)</th><th>Waktu Iteratif (ms)</th><th>Waktu Rekursif (ms)</th></tr></thead>
        <tbody>
          ${d.fakt.map((f) => `<tr><td>${angka(f.n)}</td><td>${esc(f.hasil)}</td><td>${(f.iterUs / 1000).toFixed(4)} ms</td><td>${(f.rekUs / 1000).toFixed(4)} ms</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  </section>`;

  hasilEl.innerHTML = html;

  chartFakt = buatGrafik(
    'grafikFakt',
    d.fakt.map((f) => String(f.n)),
    d.fakt.map((f) => f.iterUs / 1000),
    d.fakt.map((f) => f.rekUs / 1000),
    'Rata-rata Waktu Eksekusi (ms)',
    'Jumlah Pemain (n)'
  );
}

muatDaftar();
updateInfoPilihan();
