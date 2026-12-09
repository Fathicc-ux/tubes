const el = (id) => document.getElementById(id);

function factorialIterative(n) {
  let result = 1n;

  for (let i = 2; i <= n; i++) {
    result *= BigInt(i);
  }

  return result;
}

function factorialRecursive(n) {
  if (n <= 1) {
    return 1n;
  }

  return BigInt(n) * factorialRecursive(n - 1);
}

function measure(fn, n, repetitions = 1000) {
  // Pemanasan agar pengukuran lebih stabil.
  for (let i = 0; i < 30; i++) {
    fn(n);
  }

  const start = performance.now();

  for (let i = 0; i < repetitions; i++) {
    fn(n);
  }

  return (performance.now() - start) / repetitions;
}

function showProcess(n) {
  if (n === 0) {
    return "0! = 1";
  }

  if (n <= 30) {
    return Array.from({ length: n }, (_, i) => n - i).join(" × ");
  }

  return `${n} × ${n - 1} × ... × 2 × 1`;
}

function drawChart(data) {
  const canvas = el("chart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  if (!data.length) {
    ctx.fillStyle = "#68727d";
    ctx.font = "14px Arial";
    ctx.fillText("Grafik akan tampil setelah tombol Jalankan ditekan.", 20, 35);
    return;
  }

  const left = 65;
  const right = 20;
  const top = 20;
  const bottom = 40;
  const plotW = w - left - right;
  const plotH = h - top - bottom;
  const max = Math.max(...data.flatMap((d) => [d.iter, d.rec]), 0.000001) * 1.2;

  ctx.font = "11px Arial";
  ctx.strokeStyle = "#e3e6e9";
  ctx.fillStyle = "#68727d";

  for (let i = 0; i <= 4; i++) {
    const y = top + (plotH * i) / 4;

    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(w - right, y);
    ctx.stroke();

    ctx.fillText((max * (4 - i) / 4).toFixed(4), 5, y + 4);
  }

  const x = (i) => left + (data.length === 1 ? plotW / 2 : (plotW * i) / (data.length - 1));
  const y = (value) => top + plotH - (value / max) * plotH;

  function drawLine(key, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    data.forEach((d, i) => {
      if (i === 0) {
        ctx.moveTo(x(i), y(d[key]));
      } else {
        ctx.lineTo(x(i), y(d[key]));
      }
    });

    ctx.stroke();
    ctx.fillStyle = color;

    data.forEach((d, i) => {
      ctx.beginPath();
      ctx.arc(x(i), y(d[key]), 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawLine("iter", "#2776a8");
  drawLine("rec", "#d28b36");

  ctx.fillStyle = "#68727d";
  ctx.textAlign = "center";

  data.forEach((d, i) => {
    ctx.fillText(d.n, x(i), h - 12);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#2776a8";
  ctx.fillRect(w - 175, 8, 12, 3);
  ctx.fillText("Iteratif", w - 158, 13);

  ctx.fillStyle = "#d28b36";
  ctx.fillRect(w - 95, 8, 12, 3);
  ctx.fillText("Rekursif", w - 78, 13);
}

function run() {
  const n = Number(el("nInput").value);

  if (!Number.isInteger(n) || n < 0 || n > 1000) {
    alert("Masukkan bilangan bulat dari 0 sampai 1000.");
    return;
  }

  const iterativeResult = factorialIterative(n);
  const recursiveResult = factorialRecursive(n);

  el("nLabel").textContent = `${n}! =`;
  el("process").textContent = showProcess(n);
  el("factorialResult").textContent = iterativeResult.toString();

  const repetitions = n < 100 ? 1500 : 300;
  const iterTime = measure(factorialIterative, n, repetitions);
  const recTime = measure(factorialRecursive, n, repetitions);

  el("comparison").innerHTML =
    `<tr><td>Iteratif</td><td>${iterativeResult}</td><td>${iterTime.toFixed(6)}</td></tr>` +
    `<tr><td>Rekursif</td><td>${recursiveResult}</td><td>${recTime.toFixed(6)}</td></tr>`;

  const sizes = [1, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000];
  const data = [];

  for (const size of sizes) {
    const reps = size <= 100 ? 800 : size <= 500 ? 200 : 50;

    data.push({
      n: size,
      iter: measure(factorialIterative, size, reps),
      rec: measure(factorialRecursive, size, reps)
    });
  }

  el("benchmarkRows").innerHTML = data
    .map((d) => `<tr><td>${d.n}</td><td>${d.iter.toFixed(6)}</td><td>${d.rec.toFixed(6)}</td></tr>`)
    .join("");

  drawChart(data);

  el("measurementNote").textContent =
    `Waktu untuk N = ${n} merupakan rata-rata dari ${repetitions.toLocaleString("id-ID")} kali pengujian.`;
}

el("runButton").addEventListener("click", run);

el("nInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    run();
  }
});

drawChart([]);
