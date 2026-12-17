
function faktorialIteratif(n) {
    var hasil = 1n;
    for (var i = 2; i <= n; i++) {
        hasil = hasil * BigInt(i);
    }
    return hasil;
}

function faktorialRekursif(n) {
    if (n <= 1) {
        return 1n;
    }
    return BigInt(n) * faktorialRekursif(n - 1);
}

function ukurWaktu(fungsi, n) {
    var ulang = 1;
    if (n < 50) {
        ulang = 300;
    } else if (n < 500) {
        ulang = 30;
    } else if (n < 3000) {
        ulang = 5;
    }

    fungsi(n);

    var mulai = performance.now();
    for (var i = 0; i < ulang; i++) {
        fungsi(n);
    }
    var selesai = performance.now();

    return (selesai - mulai) / ulang;
}

function bisaRekursif(n) {
    try {
        faktorialRekursif(n);
        return true;
    } catch (e) {
        return false;
    }
}


function pilihPemain(n) {
   
    var indeks = [];
    for (var i = 0; i < P.length; i++) {
        indeks.push(i);
    }

    for (var i = 0; i < n; i++) {
        var j = i + Math.floor(Math.random() * (indeks.length - i));
        var tmp = indeks[i];
        indeks[i] = indeks[j];
        indeks[j] = tmp;
    }

    var pemain = [];
    for (var i = 0; i < n; i++) {
        pemain.push(P[indeks[i]]);
    }
    return pemain;
}

function peluangSatuUrutan(teks) {
    if (teks === "1") {
        return "1";
    }
    var depan = Number(teks.charAt(0) + "." + teks.substring(1, 4));
    var mantissa = 10 / depan;
    return mantissa.toFixed(3) + " x 10^-" + teks.length;
}

// ---------- 5. Tampilan ----------

var dataWaktu = []; // setiap elemen: [n, waktuIteratif, waktuRekursif]

function tampilkanHasil(n, algo, faktorial, waktu) {
    var teks = faktorial.toString();
    var tampilan = teks;
    if (teks.length > 40) {
        tampilan = teks.substring(0, 20) + "... (" + teks.length + " digit)";
    }

    var html = "";
    html += '<div class="hasil-item"><b>' + tampilan + '</b><span>banyak urutan penendang (' + n + '!)</span></div>';
    html += '<div class="hasil-item"><b>' + peluangSatuUrutan(teks) + '</b><span>peluang 1 urutan tertentu (1/' + n + '!)</span></div>';
    html += '<div class="hasil-item"><b>' + waktu.toFixed(4) + ' ms</b><span>waktu ' + algo + '</span></div>';
    document.getElementById("hasil").innerHTML = html;
}

function tampilkanPemain(daftar) {
    var isi = "";
    var batas = Math.min(daftar.length, 500);
    for (var i = 0; i < batas; i++) {
        var p = daftar[i];
        isi += "<tr>";
        isi += "<td>" + (i + 1) + "</td>";
        isi += "<td>" + p[0] + "</td>";
        isi += "<td>" + p[4] + "</td>";
        isi += "<td>" + p[1] + "</td>";
        isi += "<td>" + p[2] + "</td>";
        isi += "<td>" + p[3] + "</td>";
        isi += "</tr>";
    }
    document.querySelector("#tabelPemain tbody").innerHTML = isi;

    var catatan = "";
    if (daftar.length > 500) {
        catatan = "Ditampilkan 500 pertama dari " + daftar.length + " pemain.";
    }
    document.getElementById("catatanPemain").textContent = catatan;
}

// Ukuran input yang diuji: 1 sampai n (maksimal sekitar 12 titik)
function buatUkuranUji(n) {
    var ukuran = [1];
    var langkah = Math.ceil(n / 11);
    for (var k = langkah; k < n; k += langkah) {
        if (k > 1) {
            ukuran.push(k);
        }
    }
    if (n > 1) {
        ukuran.push(n);
    }
    return ukuran;
}

function jalankanPerbandingan(n) {
    var ukuran = buatUkuranUji(n);
    dataWaktu = [];

    for (var i = 0; i < ukuran.length; i++) {
        var k = ukuran[i];
        var waktuIter = ukurWaktu(faktorialIteratif, k);
        var waktuRek = null;
        if (bisaRekursif(k)) {
            waktuRek = ukurWaktu(faktorialRekursif, k);
        }
        dataWaktu.push([k, waktuIter, waktuRek]);
    }

    // isi tabel
    var isi = "";
    for (var i = 0; i < dataWaktu.length; i++) {
        var d = dataWaktu[i];
        var teksRek = "stack overflow";
        if (d[2] !== null) {
            teksRek = d[2].toFixed(4);
        }
        isi += "<tr><td>" + d[0] + "</td><td>" + d[1].toFixed(4) + "</td><td>" + teksRek + "</td></tr>";
    }
    document.querySelector("#tabelWaktu tbody").innerHTML = isi;

    gambarGrafik();
}
function gambarGrafik() {
    var canvas = document.getElementById("grafik");
    canvas.width = canvas.clientWidth;
    canvas.height = 300;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "12px Arial";

    if (dataWaktu.length === 0) {
    ctx.fillStyle = "#888";
    ctx.fillText("Belum ada data.", 20, 30);
    return;
}

    // area gambar
    var kiri = 60, kanan = 20, atas = 25, bawah = 40;
    var lebar = canvas.width - kiri - kanan;
    var tinggi = canvas.height - atas - bawah;

    // nilai maksimum sumbu x dan y
    var maxX = 1;
    var maxY = 0.0001;
    for (var i = 0; i < dataWaktu.length; i++) {
        var d = dataWaktu[i];
        if (d[0] > maxX) maxX = d[0];
        if (d[1] > maxY) maxY = d[1];
        if (d[2] !== null && d[2] > maxY) maxY = d[2];
    }
    maxY = maxY * 1.1;

    // ubah nilai data jadi posisi piksel
    function posX(n) {
        return kiri + (n / maxX) * lebar;
    }
    function posY(ms) {
        return atas + tinggi - (ms / maxY) * tinggi;
    }

    // garis bantu + angka sumbu
    ctx.strokeStyle = "#ddd";
    ctx.fillStyle = "#555";
    for (var k = 0; k <= 5; k++) {
        var y = atas + (tinggi * k) / 5;
        ctx.beginPath();
        ctx.moveTo(kiri, y);
        ctx.lineTo(kiri + lebar, y);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.fillText((maxY * (1 - k / 5)).toFixed(3), kiri - 6, y + 4);

        ctx.textAlign = "center";
        ctx.fillText(Math.round((maxX * k) / 5), kiri + (lebar * k) / 5, canvas.height - 22);
    }
    ctx.fillText("input size (n)", kiri + lebar / 2, canvas.height - 6);
    ctx.save();
    ctx.translate(14, atas + tinggi / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("waktu (ms)", 0, 0);
    ctx.restore();

    // gambar satu garis (kolom 1 = iteratif, kolom 2 = rekursif)
    function gambarGaris(kolom, warna) {
        ctx.strokeStyle = warna;
        ctx.fillStyle = warna;
        ctx.lineWidth = 2;
        ctx.beginPath();
        var mulai = true;
        for (var i = 0; i < dataWaktu.length; i++) {
            var nilai = dataWaktu[i][kolom];
            if (nilai === null) continue;
            var x = posX(dataWaktu[i][0]);
            var y = posY(nilai);
            if (mulai) {
                ctx.moveTo(x, y);
                mulai = false;
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // titik di tiap data
        for (var i = 0; i < dataWaktu.length; i++) {
            var nilai = dataWaktu[i][kolom];
            if (nilai === null) continue;
            ctx.beginPath();
            ctx.arc(posX(dataWaktu[i][0]), posY(nilai), 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    gambarGaris(1, "blue");
    gambarGaris(2, "red");

    // legenda
    ctx.textAlign = "left";
    ctx.fillStyle = "blue";
    ctx.fillRect(kiri + 10, 8, 14, 3);
    ctx.fillText("Iteratif", kiri + 30, 12);
    ctx.fillStyle = "red";
    ctx.fillRect(kiri + 100, 8, 14, 3);
    ctx.fillText("Rekursif", kiri + 120, 12);
}

function hitung() {
    var n = parseInt(document.getElementById("inputN").value);
    var algo = document.getElementById("pilihAlgo").value;
    var pesan = document.getElementById("pesan");
    pesan.textContent = "";

    if (isNaN(n) || n < 1 || n > P.length) {
        pesan.textContent = "Masukkan bilangan bulat 1 sampai " + P.length + ".";
        return;
    }
    var faktorial, waktu;
    if (algo === "iteratif") {
        faktorial = faktorialIteratif(n);
        waktu = ukurWaktu(faktorialIteratif, n);
    } else {
        if (!bisaRekursif(n)) {
            pesan.textContent = "Rekursif gagal (stack overflow) untuk n = " + n + ". Coba iteratif atau n yang lebih kecil.";
            return;
        }
        faktorial = faktorialRekursif(n);
        waktu = ukurWaktu(faktorialRekursif, n);
    }

    tampilkanHasil(n, algo, faktorial, waktu);
    tampilkanPemain(pilihPemain(n));
    jalankanPerbandingan(n);
}

document.getElementById("jumlahData").textContent = P.length;
document.getElementById("tombolHitung").addEventListener("click", hitung);
gambarGrafik();