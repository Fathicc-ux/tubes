package main

import (
	"encoding/json"
	"fmt"
	"html/template"
	"log"
	"math/big"
	"net/http"
	"sort"
	"strconv"
)

const (
	ukuranHalaman = 200 // jumlah baris per halaman daftar pemain
	maksEnumerasi = 10  // batas n untuk mendaftar semua urutan
	batasTampil   = 500 // jumlah baris urutan yang dikirim ke browser
)

var (
	semuaPemain []Pemain
	pemainByID  map[int]Pemain
	opsiKlub    []string
	opsiNegara  []string
	templateHal *template.Template
)

// itemPemain adalah bentuk pemain yang dikirim ke browser (JSON).
type itemPemain struct {
	ID      int    `json:"id"`
	No      int    `json:"no"`
	Nama    string `json:"nama"`
	Klub    string `json:"klub"`
	Negara  string `json:"negara"`
	Posisi  string `json:"posisi"`
	Overall int    `json:"overall"`
	Penalti int    `json:"penalti"`
	Sumber  string `json:"sumber,omitempty"`
}

type responDaftar struct {
	Total         int          `json:"total"`
	Halaman       int          `json:"halaman"`
	JumlahHalaman int          `json:"jumlahHalaman"`
	UkuranHalaman int          `json:"ukuranHalaman"`
	Items         []itemPemain `json:"items"`
}

type permintaanHitung struct {
	Klub   string `json:"klub"`
	Negara string `json:"negara"`
	N      int    `json:"n"`
	IDs    []int  `json:"ids"`
}

type responHitung struct {
	N             int          `json:"n"`
	Pemain        []itemPemain `json:"pemain"`
	Digit         int          `json:"digit"`
	AwalFaktorial string       `json:"awalFaktorial"`
	Cek           bool         `json:"cek"`
	Kolom         []int        `json:"kolom"`
	Urutan        [][]string   `json:"urutan"`
	Dibatasi      bool         `json:"dibatasi"`
	Catatan       string       `json:"catatan"`
	Fakt          []HasilFakt  `json:"fakt"`
}

type penyimpanUrutan struct {
	pemain []itemPemain
	hasil  *[][]string
}

func panggil(p penyimpanUrutan, urutan []int) bool {
	baris := make([]string, len(urutan))
	for i, idx := range urutan {
		baris[i] = p.pemain[idx].Nama
	}
	*p.hasil = append(*p.hasil, baris)
	return len(*p.hasil) < batasTampil
}

type dataHalaman struct {
	OpsiKlub     []string
	OpsiNegara   []string
	JumlahKlub   int
	JumlahNegara int
}

func main() {
	semua, err := loadPemain("data/fifa18.csv")
	if err != nil {
		log.Fatal("gagal membaca data: ", err)
	}
	semuaPemain = semua
	pemainByID = make(map[int]Pemain, len(semua))
	klubSet := make(map[string]bool)
	negaraSet := make(map[string]bool)
	for _, p := range semua {
		pemainByID[p.ID] = p
		if p.Klub != "" {
			klubSet[p.Klub] = true
		}
		if p.Negara != "" {
			negaraSet[p.Negara] = true
		}
	}
	for k := range klubSet {
		opsiKlub = append(opsiKlub, k)
	}
	for k := range negaraSet {
		opsiNegara = append(opsiNegara, k)
	}
	sort.Strings(opsiKlub)
	sort.Strings(opsiNegara)

	templateHal = template.Must(template.ParseFiles("templates/index.html"))

	http.HandleFunc("/", halamanUtama)
	http.HandleFunc("/api/pemain", apiPemain)
	http.HandleFunc("/api/hitung", apiHitung)
	http.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("static"))))

	log.Println("Aplikasi berjalan di http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

func halamanUtama(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}
	d := dataHalaman{
		OpsiKlub:     opsiKlub,
		OpsiNegara:   opsiNegara,
		JumlahKlub:   len(opsiKlub),
		JumlahNegara: len(opsiNegara),
	}
	if err := templateHal.ExecuteTemplate(w, "index.html", d); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
	}
}

// apiPemain mengembalikan satu halaman daftar pemain sesuai filter klub dan negara.
func apiPemain(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	daftar := filterPemain(q.Get("klub"), q.Get("negara"))
	total := len(daftar)

	jumlahHal := (total + ukuranHalaman - 1) / ukuranHalaman
	if jumlahHal < 1 {
		jumlahHal = 1
	}
	hal, err := strconv.Atoi(q.Get("halaman"))
	if err != nil || hal < 1 {
		hal = 1
	}
	if hal > jumlahHal {
		hal = jumlahHal
	}

	mulai := (hal - 1) * ukuranHalaman
	akhir := min(mulai+ukuranHalaman, total)

	resp := responDaftar{
		Total:         total,
		Halaman:       hal,
		JumlahHalaman: jumlahHal,
		UkuranHalaman: ukuranHalaman,
		Items:         make([]itemPemain, 0, akhir-mulai),
	}
	for i := mulai; i < akhir; i++ {
		resp.Items = append(resp.Items, toItem(daftar[i], i+1, ""))
	}
	kirimJSON(w, resp)
}

// apiHitung menyusun pemain penendang (manual + otomatis) lalu menghitung dan menguji.
func apiHitung(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "gunakan metode POST", http.StatusMethodNotAllowed)
		return
	}
	var req permintaanHitung
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		kirimGalat(w, "data permintaan tidak valid")
		return
	}

	daftar := filterPemain(req.Klub, req.Negara)
	if req.N < 1 {
		kirimGalat(w, "Jumlah pemain (n) minimal 1")
		return
	}
	if req.N > len(daftar) {
		kirimGalat(w, fmt.Sprintf("n (%d) melebihi jumlah pemain pada filter aktif (%d)", req.N, len(daftar)))
		return
	}
	if len(req.IDs) > req.N {
		kirimGalat(w, fmt.Sprintf("Pemain yang dipilih (%d) lebih banyak dari n (%d)", len(req.IDs), req.N))
		return
	}

	kickers, err := susunPenendang(req, daftar)
	if err != nil {
		kirimGalat(w, err.Error())
		return
	}
	kirimJSON(w, hitungHasil(kickers))
}

// susunPenendang: pemain pilihan manual dulu, sisanya diambil dari urutan teratas filter.
func susunPenendang(req permintaanHitung, daftar []Pemain) ([]itemPemain, error) {
	dipilih := make(map[int]bool)
	var hasil []itemPemain
	for _, id := range req.IDs {
		if dipilih[id] {
			continue
		}
		p, ok := pemainByID[id]
		if !ok {
			return nil, fmt.Errorf("pemain dengan ID %d tidak ditemukan", id)
		}
		dipilih[id] = true
		hasil = append(hasil, toItem(p, 0, "manual"))
	}
	for _, p := range daftar {
		if len(hasil) == req.N {
			break
		}
		if dipilih[p.ID] {
			continue
		}
		hasil = append(hasil, toItem(p, 0, "otomatis"))
	}
	if len(hasil) != req.N {
		return nil, fmt.Errorf("gagal menyusun %d pemain", req.N)
	}
	return hasil, nil
}

// hitungHasil menghitung n!, mendaftar urutan (jika n kecil), dan menguji running time.
func hitungHasil(kickers []itemPemain) responHitung {
	n := len(kickers)
	total := FaktorialIteratif(n)
	s := total.String()

	res := responHitung{
		N:             n,
		Pemain:        kickers,
		Digit:         len(s),
		AwalFaktorial: s[:min(60, len(s))],
		Cek:           FaktorialRekursif(n).Cmp(total) == 0,
	}

	if n <= maksEnumerasi {
		for i := 1; i <= n; i++ {
			res.Kolom = append(res.Kolom, i)
		}
		penyimpan := penyimpanUrutan{pemain: kickers, hasil: &res.Urutan}
		PermutasiIteratif(n, func(urutan []int) bool {
			return panggil(penyimpan, urutan)
		})
		res.Dibatasi = total.Cmp(big.NewInt(int64(len(res.Urutan)))) > 0
	} else {
		res.Catatan = "Daftar seluruh urutan hanya ditampilkan untuk n sampai 10, karena jumlahnya terlalu besar. Jumlah urutan tetap dihitung dengan faktorial."
	}

	for _, k := range inputan(n) {
		res.Fakt = append(res.Fakt, ujiFaktorial(k))
	}
	return res
}

func filterPemain(klub, negara string) []Pemain {
	var hasil []Pemain
	for _, p := range semuaPemain {
		if klub != "" && p.Klub != klub {
			continue
		}
		if negara != "" && p.Negara != negara {
			continue
		}
		hasil = append(hasil, p)
	}
	return hasil
}

func toItem(p Pemain, no int, sumber string) itemPemain {
	return itemPemain{
		ID:      p.ID,
		No:      no,
		Nama:    p.Nama,
		Klub:    p.Klub,
		Negara:  p.Negara,
		Posisi:  p.Posisi,
		Overall: p.Overall,
		Penalti: p.Penalti,
		Sumber:  sumber,
	}
}

func kirimJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(v)
}

func kirimGalat(w http.ResponseWriter, pesan string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusBadRequest)
	_ = json.NewEncoder(w).Encode(map[string]string{"galat": pesan})
}
