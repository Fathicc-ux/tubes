package main

import (
	"encoding/csv"
	"fmt"
	"os"
	"strconv"
	"strings"
	"unicode/utf8"
)

// Pemain adalah satu baris data dari dataset FIFA 18.
type Pemain struct {
	ID      int
	Nama    string
	Klub    string
	Negara  string
	Posisi  string
	Overall int
	Penalti int
}

// loadPemain membaca file CSV hasil ekspor dari FIFA18_official_data.xlsx.
func loadPemain(path string) ([]Pemain, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	r := csv.NewReader(f)
	r.LazyQuotes = true
	r.FieldsPerRecord = -1

	rows, err := r.ReadAll()
	if err != nil {
		return nil, err
	}
	if len(rows) < 2 {
		return nil, fmt.Errorf("file %s kosong", path)
	}

	header := rows[0]
	header[0] = strings.TrimPrefix(header[0], "\ufeff") // hapus BOM dari Excel
	idx := make(map[string]int)
	for i, h := range header {
		idx[strings.TrimSpace(h)] = i
	}
	wajib := []string{"ID", "Name", "Nationality", "Club", "Best Position", "Overall", "Penalties"}
	for _, kolom := range wajib {
		if _, ok := idx[kolom]; !ok {
			return nil, fmt.Errorf("kolom %q tidak ditemukan di CSV", kolom)
		}
	}

	var hasil []Pemain
	for _, row := range rows[1:] {
		if len(row) < len(header) {
			continue
		}
		id, err0 := strconv.Atoi(strings.TrimSpace(row[idx["ID"]]))
		penalti, err1 := strconv.Atoi(strings.TrimSpace(row[idx["Penalties"]]))
		overall, err2 := strconv.Atoi(strings.TrimSpace(row[idx["Overall"]]))
		if err0 != nil || err1 != nil || err2 != nil {
			continue
		}
		hasil = append(hasil, Pemain{
			ID:      id,
			Nama:    perbaikiTeks(strings.TrimSpace(row[idx["Name"]])),
			Klub:    perbaikiTeks(strings.TrimSpace(row[idx["Club"]])),
			Negara:  perbaikiTeks(strings.TrimSpace(row[idx["Nationality"]])),
			Posisi:  strings.TrimSpace(row[idx["Best Position"]]),
			Overall: overall,
			Penalti: penalti,
		})
	}
	return hasil, nil
}

// cp1252Balik memetakan karakter khusus cp1252 (0x80-0x9F) kembali ke byte aslinya.
var cp1252Balik = map[rune]byte{
	0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
	0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
	0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
	0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
	0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
	0x017E: 0x9E, 0x0178: 0x9F,
}

// perbaikiTeks memperbaiki teks UTF-8 yang terbaca ulang sebagai Latin-1/cp1252.
// Contoh: "SuÃ¡rez" -> "Suárez", "RakitiÄ‡" -> "Rakitić".
func perbaikiTeks(s string) string {
	buf := make([]byte, 0, len(s))
	for _, r := range s {
		if b, ok := cp1252Balik[r]; ok {
			buf = append(buf, b)
		} else if r <= 255 {
			buf = append(buf, byte(r))
		} else {
			return s // karakter asli di luar Latin-1, biarkan apa adanya
		}
	}
	if utf8.Valid(buf) {
		return string(buf)
	}
	return s
}
