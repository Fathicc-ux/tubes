(function (global) {
  "use strict";

  const DEFAULT_PLAYERS = [
    { name: "Kylian Mbappé", club: "Real Madrid", nationality: "France", overall: 91, penalties: 84 },
    { name: "Vinícius Júnior", club: "Real Madrid", nationality: "Brazil", overall: 90, penalties: 71 },
    { name: "Jude Bellingham", club: "Real Madrid", nationality: "England", overall: 90, penalties: 78 },
    { name: "Federico Valverde", club: "Real Madrid", nationality: "Uruguay", overall: 88, penalties: 72 },
    { name: "Luka Modrić", club: "Real Madrid", nationality: "Croatia", overall: 86, penalties: 82 },
    { name: "Erling Haaland", club: "Manchester City", nationality: "Norway", overall: 91, penalties: 86 },
    { name: "Rodri", club: "Manchester City", nationality: "Spain", overall: 91, penalties: 79 },
    { name: "Kevin De Bruyne", club: "Manchester City", nationality: "Belgium", overall: 90, penalties: 83 },
    { name: "Phil Foden", club: "Manchester City", nationality: "England", overall: 88, penalties: 74 },
    { name: "Bernardo Silva", club: "Manchester City", nationality: "Portugal", overall: 88, penalties: 75 },
    { name: "Lamine Yamal", club: "FC Barcelona", nationality: "Spain", overall: 84, penalties: 68 },
    { name: "Robert Lewandowski", club: "FC Barcelona", nationality: "Poland", overall: 88, penalties: 90 },
    { name: "Pedri", club: "FC Barcelona", nationality: "Spain", overall: 86, penalties: 66 },
    { name: "Raphinha", club: "FC Barcelona", nationality: "Brazil", overall: 85, penalties: 80 },
    { name: "Bukayo Saka", club: "Arsenal", nationality: "England", overall: 87, penalties: 84 },
    { name: "Martin Ødegaard", club: "Arsenal", nationality: "Norway", overall: 89, penalties: 81 },
    { name: "Declan Rice", club: "Arsenal", nationality: "England", overall: 87, penalties: 73 },
    { name: "Kai Havertz", club: "Arsenal", nationality: "Germany", overall: 84, penalties: 82 },
    { name: "Mohamed Salah", club: "Liverpool", nationality: "Egypt", overall: 89, penalties: 87 },
    { name: "Virgil van Dijk", club: "Liverpool", nationality: "Netherlands", overall: 89, penalties: 69 },
    { name: "Alexis Mac Allister", club: "Liverpool", nationality: "Argentina", overall: 86, penalties: 85 },
    { name: "Trent Alexander-Arnold", club: "Liverpool", nationality: "England", overall: 86, penalties: 74 },
    { name: "Harry Kane", club: "Bayern Munich", nationality: "England", overall: 90, penalties: 93 },
    { name: "Jamal Musiala", club: "Bayern Munich", nationality: "Germany", overall: 87, penalties: 70 },
    { name: "Joshua Kimmich", club: "Bayern Munich", nationality: "Germany", overall: 86, penalties: 77 },
    { name: "Manuel Neuer", club: "Bayern Munich", nationality: "Germany", overall: 86, penalties: 47 },
    { name: "Ousmane Dembélé", club: "Paris Saint-Germain", nationality: "France", overall: 86, penalties: 75 },
    { name: "Achraf Hakimi", club: "Paris Saint-Germain", nationality: "Morocco", overall: 84, penalties: 76 },
    { name: "Vitinha", club: "Paris Saint-Germain", nationality: "Portugal", overall: 85, penalties: 80 },
    { name: "Lautaro Martínez", club: "Inter Milan", nationality: "Argentina", overall: 89, penalties: 80 },
    { name: "Nicolò Barella", club: "Inter Milan", nationality: "Italy", overall: 87, penalties: 73 },
    { name: "Hakan Çalhanoğlu", club: "Inter Milan", nationality: "Turkey", overall: 86, penalties: 91 },
    { name: "Rafael Leão", club: "AC Milan", nationality: "Portugal", overall: 86, penalties: 74 },
    { name: "Christian Pulisic", club: "AC Milan", nationality: "United States", overall: 84, penalties: 81 },
    { name: "Theo Hernández", club: "AC Milan", nationality: "France", overall: 87, penalties: 76 },
    { name: "Bruno Fernandes", club: "Manchester United", nationality: "Portugal", overall: 87, penalties: 91 },
    { name: "Marcus Rashford", club: "Manchester United", nationality: "England", overall: 82, penalties: 81 },
    { name: "Cole Palmer", club: "Chelsea", nationality: "England", overall: 85, penalties: 89 },
    { name: "Enzo Fernández", club: "Chelsea", nationality: "Argentina", overall: 83, penalties: 77 },
    { name: "Son Heung-min", club: "Tottenham Hotspur", nationality: "South Korea", overall: 87, penalties: 84 },
    { name: "Lionel Messi", club: "Inter Miami", nationality: "Argentina", overall: 88, penalties: 79 },
    { name: "Cristiano Ronaldo", club: "Al-Nassr", nationality: "Portugal", overall: 86, penalties: 90 },
    { name: "Neymar Jr", club: "Al-Hilal", nationality: "Brazil", overall: 87, penalties: 91 },
    { name: "Takefusa Kubo", club: "Real Sociedad", nationality: "Japan", overall: 82, penalties: 71 },
    { name: "Jay Idzes", club: "Venezia", nationality: "Indonesia", overall: 74, penalties: 58 },
    { name: "Thom Haye", club: "Almere City", nationality: "Indonesia", overall: 73, penalties: 74 },
    { name: "Marselino Ferdinan", club: "Oxford United", nationality: "Indonesia", overall: 69, penalties: 65 },
    { name: "Rizky Ridho", club: "Persija Jakarta", nationality: "Indonesia", overall: 70, penalties: 60 }
  ];

  function splitCsvLine(line, delimiter) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function findHeaderIndex(headers, candidates) {
    for (const candidate of candidates) {
      const idx = headers.indexOf(candidate);
      if (idx !== -1) return idx;
    }
    for (const candidate of candidates) {
      const idx = headers.findIndex((h) => h.includes(candidate));
      if (idx !== -1) return idx;
    }
    return -1;
  }

  function parsePlayersCsv(csvText) {
    const lines = csvText
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      throw new Error("File CSV kosong atau tidak memiliki baris data.");
    }

    const firstLine = lines[0];
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const delimiter = semiCount > commaCount ? ";" : ",";

    const headers = splitCsvLine(firstLine, delimiter).map((h) =>
      h.toLowerCase().replace(/["']/g, "").trim()
    );

    const nameIdx = findHeaderIndex(headers, [
      "short_name",
      "long_name",
      "player_name",
      "name",
      "nama"
    ]);
    const clubIdx = findHeaderIndex(headers, [
      "club_name",
      "club",
      "klub",
      "team"
    ]);
    const natIdx = findHeaderIndex(headers, [
      "nationality_name",
      "nationality",
      "country",
      "negara"
    ]);
    const ovrIdx = findHeaderIndex(headers, [
      "overall",
      "ovr",
      "rating"
    ]);
    const penIdx = findHeaderIndex(headers, [
      "mentality_penalties",
      "penalties",
      "penalti",
      "penalty"
    ]);

    if (nameIdx === -1) {
      throw new Error(
        "Kolom nama pemain tidak ditemukan. Pastikan ada header seperti 'short_name', 'long_name', atau 'name'."
      );
    }

    const players = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i], delimiter);
      const name = (cols[nameIdx] || "").trim();
      if (!name) continue;

      const club = clubIdx !== -1 && cols[clubIdx] ? cols[clubIdx].trim() : "Unknown Club";
      const nationality = natIdx !== -1 && cols[natIdx] ? cols[natIdx].trim() : "Unknown";
      const overallRaw = ovrIdx !== -1 ? parseInt(cols[ovrIdx], 10) : NaN;
      const penRaw = penIdx !== -1 ? parseInt(cols[penIdx], 10) : NaN;

      players.push({
        name,
        club,
        nationality,
        overall: Number.isFinite(overallRaw) ? overallRaw : 75,
        penalties: Number.isFinite(penRaw) ? penRaw : 70
      });
    }

    if (players.length === 0) {
      throw new Error("Tidak ada baris pemain valid yang dapat dibaca dari CSV.");
    }

    return players;
  }

  function buildSampleCsv() {
    const header = "short_name,club_name,nationality_name,overall,mentality_penalties";
    const rows = DEFAULT_PLAYERS.map((p) =>
      [
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.club.replace(/"/g, '""')}"`,
        `"${p.nationality.replace(/"/g, '""')}"`,
        p.overall,
        p.penalties
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  global.FifaData = {
    DEFAULT_PLAYERS,
    parsePlayersCsv,
    buildSampleCsv
  };
})(window);
