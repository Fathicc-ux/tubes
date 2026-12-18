package main

import (
	"math/big"
	"strconv"
	"time"
)

// HasilFakt: hasil dan waktu menghitung n! (mikrodetik).
type HasilFakt struct {
	N      int     `json:"n"`
	Hasil  string  `json:"hasil"`
	IterUs float64 `json:"iterUs"`
	RekUs  float64 `json:"rekUs"`
}

// sink menyimpan hasil agar pemanggilan tidak dioptimasi hilang.
var sink *big.Int

// ujiFaktorial mengukur waktu menghitung n! dengan cara iteratif dan rekursif.
func ujiFaktorial(n int) HasilFakt {
	reps := 20000 / (n + 1)
	if reps < 2 {
		reps = 2
	}
	hasil := FaktorialIteratif(n).String()
	if len(hasil) > 60 {
		hasil = hasil[:60] + "... (" + strconv.Itoa(len(hasil)) + " digit)"
	}
	return HasilFakt{
		N:      n,
		Hasil:  hasil,
		IterUs: ukurFaktorial(n, FaktorialIteratif, reps),
		RekUs:  ukurFaktorial(n, FaktorialRekursif, reps),
	}
}

// ukurFaktorial mengembalikan rata-rata waktu (µs) per perhitungan n!.
func ukurFaktorial(n int, f func(int) *big.Int, reps int) float64 {
	mulai := time.Now()
	for k := 0; k < reps; k++ {
		sink = f(n)
	}
	selesai := time.Since(mulai)
	return float64(selesai.Nanoseconds()) / float64(reps) / 1e3
}

// inputan memilih ukuran masukan yang diuji: semua 1..n untuk n kecil,
// dan sampel berjarak tetap (1, 10, 20, ...) untuk n besar.
func inputan(n int) []int {
	var titik []int
	if n <= 100 {
		for k := 1; k <= n; k++ {
			titik = append(titik, k)
		}
		return titik
	}
	langkah := 10 * (1 + n/1000)
	titik = append(titik, 1)
	for k := langkah; k < n; k += langkah {
		titik = append(titik, k)
	}
	return append(titik, n)
}
