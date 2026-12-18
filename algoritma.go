package main

import "math/big"

// FaktorialIteratif menghitung n! dengan perulangan. Waktu O(n), ruang O(1).
func FaktorialIteratif(n int) *big.Int {
	hasil := big.NewInt(1)
	for i := 2; i <= n; i++ {
		hasil.Mul(hasil, big.NewInt(int64(i)))
	}
	return hasil
}

// FaktorialRekursif menghitung n! dengan memanggil dirinya sendiri. Waktu O(n), ruang O(n) untuk call stack.
func FaktorialRekursif(n int) *big.Int {
	if n <= 1 {
		return big.NewInt(1)
	}
	return new(big.Int).Mul(big.NewInt(int64(n)), FaktorialRekursif(n-1))
}

// PermutasiIteratif membangkitkan semua urutan n penendang (indeks 0..n-1)
// dengan algoritma next-permutation. Waktu O(n · n!), ruang O(n).
// panggil dipanggil untuk tiap urutan; kembalikan false untuk berhenti.
func PermutasiIteratif(n int, panggil func([]int) bool) {
	p := make([]int, n)
	for i := range p {
		p[i] = i
	}
	for {
		if !panggil(p) {
			return
		}
		// 1. cari indeks i terbesar dengan p[i] < p[i+1]
		i := n - 2
		for i >= 0 && p[i] >= p[i+1] {
			i--
		}
		if i < 0 {
			return // sudah urutan terakhir
		}
		// 2. cari j terbesar dengan p[j] > p[i]
		j := n - 1
		for p[j] <= p[i] {
			j--
		}
		// 3. tukar, lalu balik bagian belakang
		p[i], p[j] = p[j], p[i]
		for l, r := i+1, n-1; l < r; l, r = l+1, r-1 {
			p[l], p[r] = p[r], p[l]
		}
	}
}

// PermutasiRekursif membangkitkan semua urutan dengan backtracking (tukar lalu kembalikan).
// Jumlah pemanggilan sekitar e·n!, total waktu O(n · n!), ruang O(n) untuk stack.
func PermutasiRekursif(n int, panggil func([]int) bool) {
	p := make([]int, n)
	for i := range p {
		p[i] = i
	}
	var telusuri func(k int) bool
	telusuri = func(k int) bool {
		if k == n {
			return panggil(p)
		}
		for i := k; i < n; i++ {
			p[k], p[i] = p[i], p[k]
			lanjut := telusuri(k + 1)
			p[k], p[i] = p[i], p[k]
			if !lanjut {
				return false
			}
		}
		return true
	}
	telusuri(0)
}
