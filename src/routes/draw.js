// ─────────────────────────────────────────────────────────────────────────────
// routes/draw.js  —  Draw/Bagan routes, proxy ke Sportdata lokal
// ─────────────────────────────────────────────────────────────────────────────
const express = require('express');
const router = express.Router();

// Daftar catid valid (punya data draw) — di-generate dari SQL backup
// Update ini kalau turnamen baru diinput
// Daftar catid valid (dari 1 hingga 142 sesuai jumlah row di database)
const VALID_CATIDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
  61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80,
  81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120,
  121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140,
  141, 142
];

// Daftar semua kategori (dari DB backup terbaru) — fallback kalau Sportdata offline
const CATEGORIES_CACHE = [
  { id: 1, name: '035. KUMITE PERORANGAN PEMULA +52 KG PUTRI', gender: 'f', team: false },
  { id: 2, name: '050. KATA BEREGU JUNIOR PUTRA', gender: 'm', team: true },
  { id: 3, name: '049. KATA PERORANGAN JUNIOR PUTRA', gender: 'm', team: false },
  { id: 4, name: '053. KUMITE PERORANGAN JUNIOR -55 KG PUTRA', gender: 'm', team: false },
  { id: 5, name: '055. KUMITE PERORANGAN JUNIOR -68 KG PUTRA', gender: 'm', team: false },
  { id: 6, name: '041. KUMITE PERORANGAN KADET -57 KG PUTRA', gender: 'm', team: false },
  { id: 7, name: '019. KUMITE PERORANGAN PRA PEMULA -35 KG PUTRA', gender: 'm', team: false },
  { id: 8, name: '022. KUMITE PERORANGAN PRA PEMULA +30 KG PUTRI', gender: 'f', team: false },
  { id: 9, name: '009. KATA PERORANGAN USIA DINI PUTRI', gender: 'f', team: false },
  { id: 10, name: '015. KATA PERORANGAN PRA PEMULA PUTRA', gender: 'm', team: false },
  { id: 11, name: '036. KATA PERORANGAN KADET PUTRA', gender: 'm', team: false },
  { id: 12, name: '038. KATA PERORANGAN KADET PUTRI', gender: 'f', team: false },
  { id: 13, name: '051. KATA PERORANGAN JUNIOR PUTRI', gender: 'f', team: false },
  { id: 14, name: '025. KATA PERORANGAN PEMULA PUTRI', gender: 'f', team: false },
  { id: 15, name: '094. KUMITE +40 KG SMP PUTRI', gender: 'f', team: false },
  { id: 16, name: '090. KUMITE +30 KG SD PUTRI', gender: 'f', team: false },
  { id: 17, name: '068. KATA SABUK COKLAT SD PUTRI', gender: 'f', team: false },
  { id: 18, name: '065. KATA SABUK COKLAT SD PUTRA', gender: 'm', team: false },
  { id: 19, name: '003. KATA PERORANGAN PRA USIA DINI PUTRI', gender: 'f', team: false },
  { id: 20, name: '040. KUMITE PERORANGAN KADET -52 KG PUTRA', gender: 'm', team: false },
  { id: 21, name: '029. KUMITE PERORANGAN PEMULA -50 KG PUTRA', gender: 'm', team: false },
  { id: 22, name: '001. KATA PERORANGAN PRA USIA DINI PUTRA', gender: 'm', team: false },
  { id: 23, name: '005. KUMITE PERORANGAN PRA USIA DINI PUTRA', gender: 'm', team: false },
  { id: 24, name: '011. KUMITE PERORANGAN USIA DINI -30 KG PUTRA', gender: 'm', team: false },
  { id: 25, name: '007. KATA PERORANGAN USIA DINI PUTRA', gender: 'm', team: false },
  { id: 26, name: '010. KATA BEREGU USIA DINI PUTRI', gender: 'f', team: true },
  { id: 27, name: '042. KUMITE PERORANGAN KADET -63 KG PUTRA', gender: 'm', team: false },
  { id: 28, name: '030. KUMITE PERORANGAN PEMULA -55 KG PUTRA', gender: 'm', team: false },
  { id: 29, name: '052. KATA BEREGU JUNIOR PUTRI', gender: 'f', team: true },
  { id: 30, name: '023. KATA PERORANGAN PEMULA PUTRA', gender: 'm', team: false },
  { id: 31, name: '059. KUMITE PERORANGAN JUNIOR -53 KG PUTRI', gender: 'f', team: false },
  { id: 32, name: '045. KUMITE PERORANGAN KADET -47 KG PUTRI', gender: 'f', team: false },
  { id: 33, name: '046. KUMITE PERORANGAN KADET -54 KG PUTRI', gender: 'f', team: false },
  { id: 34, name: '026. KATA BEREGU PEMULA PUTRI', gender: 'f', team: true },
  { id: 35, name: '039. KATA BEREGU KADET - JUNIOR PUTRI', gender: 'f', team: true },
  { id: 36, name: '017. KATA PERORANGAN PRA PEMULA PUTRI', gender: 'f', team: false },
  { id: 37, name: '014. KUMITE PERORANGAN USIA DINI +25 KG PUTRI', gender: 'f', team: false },
  { id: 38, name: '013. KUMITE PERORANGAN USIA DINI -25 KG PUTRI', gender: 'f', team: false },
  { id: 39, name: '020. KUMITE PERORANGAN PRA PEMULA +35 KG PUTRA', gender: 'm', team: false },
  { id: 40, name: '027. KUMITE PERORANGAN PEMULA -40 KG PUTRA', gender: 'm', team: false },
  { id: 41, name: '028. KUMITE PERORANGAN PEMULA -45 KG PUTRA', gender: 'm', team: false },
  { id: 42, name: '031. KUMITE PERORANGAN PEMULA +55 KG PUTRA', gender: 'm', team: false },
  { id: 43, name: '043. KUMITE PERORANGAN KADET -70 KG PUTRA', gender: 'm', team: false },
  { id: 44, name: '054. KUMITE PERORANGAN JUNIOR -61 KG PUTRA', gender: 'm', team: false },
  { id: 45, name: '057. KUMITE PERORANGAN JUNIOR +76 KG PUTRA', gender: 'm', team: false },
  { id: 46, name: '061. KUMITE PERORANGAN JUNIOR -66 KG PUTRI', gender: 'f', team: false },
  { id: 47, name: '021. KUMITE PERORANGAN PRA PEMULA -30 KG PUTRI', gender: 'f', team: false },
  { id: 48, name: '064. KATA SABUK HIJAU-BIRU SD PUTRA', gender: 'm', team: false },
  { id: 49, name: '091. KUMITE -50 KG SMP PUTRA', gender: 'm', team: false },
  { id: 50, name: '073. KATA SABUK HIJAU-BIRU SMP PUTRI', gender: 'f', team: false },
  { id: 51, name: '072. KATA SABUK PUTIH-KUNING SMP PUTRI', gender: 'f', team: false },
  { id: 52, name: '063. KATA SABUK PUTIH-KUNING SD PUTRA', gender: 'm', team: false },
  { id: 53, name: '067. KATA SABUK HIJAU-BIRU SD PUTRI', gender: 'f', team: false },
  { id: 54, name: '066. KATA SABUK PUTIH-KUNING SD PUTRI', gender: 'f', team: false },
  { id: 55, name: '095. KUMITE -60 KG SMA PUTRA', gender: 'm', team: false },
  { id: 56, name: '076. KATA SABUK HIJAU-BIRU SMA PUTRA', gender: 'm', team: false },
  { id: 57, name: '070. KATA SABUK HIJAU-BIRU SMP PUTRA', gender: 'm', team: false },
  { id: 58, name: '087. KUMITE -40 KG SD PUTRA', gender: 'm', team: false },
  { id: 59, name: '092. KUMITE +50 KG SMP PUTRA', gender: 'm', team: false },
  { id: 60, name: '089. KUMITE -30 KG SD PUTRI', gender: 'f', team: false },
  { id: 61, name: '074. KATA SABUK COKLAT SMP PUTRI', gender: 'f', team: false },
  { id: 62, name: '088. KUMITE +40 KG SD PUTRA', gender: 'm', team: false },
  { id: 63, name: '078. KATA SABUK PUTIH-KUNING SMA PUTRI', gender: 'f', team: false },
  { id: 64, name: '069. KATA SABUK PUTIH-KUNING SMP PUTRA', gender: 'm', team: false },
  { id: 65, name: '093. KUMITE -40 KG SMP PUTRI', gender: 'f', team: false },
  { id: 66, name: '080. KATA SABUK COKLAT SMA PUTRI', gender: 'f', team: false },
  { id: 67, name: '079. KATA SABUK HIJAU-BIRU SMA PUTRI', gender: 'f', team: false },
  { id: 68, name: '097. KUMITE -50 KG SMA PUTRI', gender: 'f', team: false },
  { id: 69, name: '098. KUMITE +50 KG SMA PUTRI', gender: 'f', team: false },
  { id: 70, name: '071. KATA SABUK COKLAT SMP PUTRA', gender: 'm', team: false },
  { id: 71, name: '075. KATA SABUK PUTIH-KUNING SMA PUTRA', gender: 'm', team: false },
  { id: 72, name: '018. KATA BEREGU PRA PEMULA PUTRI', gender: 'f', team: true },
  { id: 73, name: '056. KUMITE PERORANGAN JUNIOR -76 KG PUTRA', gender: 'm', team: false },
  { id: 74, name: '058. KUMITE PERORANGAN JUNIOR -48 KG PUTRI', gender: 'f', team: false },
  { id: 75, name: '034. KUMITE PERORANGAN PEMULA -52 KG PUTRI', gender: 'f', team: false },
  { id: 76, name: '044. KUMITE PERORANGAN KADET +70 KG PUTRA', gender: 'm', team: false },
  { id: 77, name: '016. KATA BEREGU USIA DINI -  PRA PEMULA PUTRA', gender: 'm', team: true },
  { id: 78, name: '032. KUMITE PERORANGAN PEMULA -42 KG PUTRI', gender: 'f', team: false },
  { id: 79, name: '062. KUMITE PERORANGAN JUNIOR +66 KG PUTRI', gender: 'f', team: false },
  { id: 80, name: '008. KATA BEREGU USIA DINI PUTRA', gender: 'm', team: true },
  { id: 81, name: '024. KATA BEREGU PEMULA PUTRA', gender: 'm', team: true },
  { id: 82, name: '033. KUMITE PERORANGAN PEMULA -47 KG PUTRI', gender: 'f', team: false },
  { id: 83, name: '006. KUMITE PERORANGAN PRA USIA DINI PUTRI', gender: 'f', team: false },
  { id: 84, name: '060. KUMITE PERORANGAN JUNIOR -59 KG PUTRI', gender: 'f', team: false },
  { id: 85, name: '077. KATA SABUK COKLAT SMA PUTRA', gender: 'm', team: false },
  { id: 86, name: '047. KUMITE PERORANGAN KADET -61 KG PUTRI', gender: 'f', team: false },
  { id: 87, name: '048. KUMITE PERORANGAN KADET +61 KG PUTRI', gender: 'f', team: false },
  { id: 88, name: '079. KUMITE PERORANGAN U-21 -61 KG PUTRI', gender: 'f', team: false },
  { id: 89, name: '082. KATA PERORANGAN SENIOR PUTRA', gender: 'm', team: false },
  { id: 90, name: '084. KATA PERORANGAN SENIOR PUTRI', gender: 'f', team: false },
  { id: 91, name: '093. KUMITE PERORANGAN SENIOR -55 KG PUTRI', gender: 'f', team: false },
  { id: 92, name: '073. KUMITE PERORANGAN U-21 -67 KG PUTRA', gender: 'm', team: false },
  { id: 93, name: '053. KATA BEREGU JUNIOR PUTRI', gender: 'f', team: true },
  { id: 94, name: '054. KATA BEREGU JUNIOR PUTRI', gender: 'f', team: true },
  { id: 95, name: '086. KUMITE PERORANGAN SENIOR -55 KG PUTRA', gender: 'm', team: false },
  { id: 96, name: '091. KUMITE PERORANGAN SENIOR +84 KG PUTRA', gender: 'm', team: false },
  { id: 97, name: '087. KUMITE PERORANGAN SENIOR -60 KG PUTRA', gender: 'm', team: false },
  { id: 98, name: '127. KUMITE -50 KG SMP PUTRA', gender: 'm', team: false },
  { id: 99, name: '134. KUMITE +50 KG SMA PUTRI', gender: 'f', team: false },
  { id: 100, name: '132. KUMITE +60 KG SMA PUTRA', gender: 'm', team: false },
  { id: 101, name: '106. KATA SABUK HIJAU-BIRU SMP PUTRA', gender: 'm', team: false },
  { id: 102, name: '101. KATA SABUK COKLAT SD PUTRA', gender: 'm', team: false },
  { id: 103, name: '126. KUMITE +30 KG SD PUTRI', gender: 'f', team: false },
  { id: 104, name: '129. KUMITE -40 KG SMP PUTRI', gender: 'f', team: false },
  { id: 105, name: '096. KUMITE PERORANGAN SENIOR +68 KG PUTRI', gender: 'f', team: false },
  { id: 106, name: '088. KUMITE PERORANGAN SENIOR -67 KG PUTRA', gender: 'm', team: false },
  { id: 107, name: '092. KUMITE PERORANGAN SENIOR -50 KG PUTRI', gender: 'f', team: false },
  { id: 108, name: '077. KUMITE PERORANGAN U-21 -50 KG PUTRI', gender: 'f', team: false },
  { id: 109, name: '099. KATA SABUK PUTIH-KUNING SD PUTRA', gender: 'm', team: false },
  { id: 110, name: '090. KUMITE PERORANGAN SENIOR -84 KG PUTRA', gender: 'm', team: false },
  { id: 111, name: '109. KATA SABUK HIJAU-BIRU SMP PUTRI', gender: 'f', team: false },
  { id: 112, name: '123. KUMITE -40 KG SD PUTRA', gender: 'm', team: false },
  { id: 113, name: '125. KUMITE -30 KG SD PUTRI', gender: 'f', team: false },
  { id: 114, name: '124. KUMITE +40 KG SD PUTRA', gender: 'm', team: false },
  { id: 115, name: '104. KATA SABUK COKLAT SD PUTRI', gender: 'f', team: false },
  { id: 116, name: '130. KUMITE +40 KG SMP PUTRI', gender: 'f', team: false },
  { id: 117, name: '108. KATA SABUK PUTIH-KUNING SMP PUTRI', gender: 'f', team: false },
  { id: 118, name: '133. KUMITE -50 KG SMA PUTRI', gender: 'f', team: false },
  { id: 119, name: '116. KATA SABUK COKLAT SMA PUTRI', gender: 'f', team: false },
  { id: 120, name: '128 KUMITE +50 KG SMP PUTRA', gender: 'm', team: false },
  { id: 121, name: '102. KATA SABUK PUTIH-KUNING SD PUTRI', gender: 'f', team: false },
  { id: 122, name: '103. KATA SABUK HIJAU-BIRU SD PUTRI', gender: 'f', team: false },
  { id: 123, name: '097. KATA PERORANGAN VETERAN PUTRA', gender: 'm', team: false },
  { id: 124, name: '100. KATA SABUK HIJAU-BIRU SD PUTRA', gender: 'm', team: false },
  { id: 125, name: '113. KATA SABUK COKLAT SMA PUTRA', gender: 'm', team: false },
  { id: 126, name: '066. KUMITE PERORANGAN JUNIOR +66 KG PUTRI', gender: 'f', team: false },
  { id: 127, name: '081. KUMITE PERORANGAN U-21 +68 KG PUTRI', gender: 'm', team: false },
  { id: 128, name: '089. KUMITE PERORANGAN SENIOR -75 KG PUTRA', gender: 'm', team: false },
  { id: 129, name: '074. KUMITE PERORANGAN U-21 -75 KG PUTRA', gender: 'm', team: false },
  { id: 130, name: '075. KUMITE PERORANGAN U-21 -84 KG PUTRA', gender: 'm', team: false },
  { id: 131, name: '002. KATA PERORANGAN PRA USIA DINI PUTRI', gender: 'f', team: false },
  { id: 132, name: '006. KUMITE PERORANGAN +20 KG PUTRI', gender: 'f', team: false },
  { id: 133, name: '004. KUMITE PERORANGAN +25 KG PUTRA', gender: 'm', team: false },
  { id: 134, name: '012. KUMITE PERORANGAN USIA DINI +30 KG PUTRA', gender: 'm', team: false },
  { id: 135, name: '005. KUMITE PERORANGAN -20 KG PUTRI', gender: 'f', team: false },
  { id: 136, name: '138. KUMITE +50 KG MAHASISWA PUTRI', gender: 'f', team: false },
  { id: 137, name: '003. KUMITE PERORANGAN -25 KG PUTRA', gender: 'm', team: false },
  { id: 138, name: '076. KUMITE PERORANGAN U-21 +84 KG PUTRA', gender: 'm', team: false },
  { id: 139, name: '072. KUMITE PERORANGAN U-21 -60 KG PUTRA', gender: 'm', team: false },
  { id: 140, name: '071. KUMITE PERORANGAN U-21 -55 KG PUTRA', gender: 'm', team: false },
  { id: 141, name: '094. KUMITE PERORANGAN SENIOR -61 KG PUTRI', gender: 'f', team: false },
  { id: 142, name: '083. KATA BEREGU SENIOR PUTRA', gender: 'm', team: true }
];

// ─── Helper: fetch dari Sportdata lokal ───────────────────────────────────────
async function fetchFromSportdata(catid, sportdataBase) {
  const url = `${sportdataBase}/set/info_drawrecord_xml_json?catid=${catid}&json=true`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

// ─── GET /api/draw/categories ─────────────────────────────────────────────────
// Daftar semua kategori yang punya data draw
router.get('/categories', (req, res) => {
  const { gender, type, q } = req.query;

  let cats = CATEGORIES_CACHE;

  if (gender) cats = cats.filter(c => c.gender === gender);
  if (type === 'team') cats = cats.filter(c => c.team === true);
  if (type === 'individual') cats = cats.filter(c => c.team === false);
  if (q) cats = cats.filter(c => c.name.toLowerCase().includes(q.toLowerCase()));

  res.json({
    success: true,
    count: cats.length,
    data: cats.map(c => ({
      catid: c.id,
      name: c.name,
      gender: c.gender === 'm' ? 'male' : 'female',
      type: c.team ? 'team' : 'individual',
      genderLabel: c.gender === 'm' ? 'PUTRA' : 'PUTRI',
      typeLabel: c.team ? 'BEREGU' : 'PERORANGAN'
    }))
  });
});

// ─── GET /api/draw/random ──────────────────────────────────────────────────────
// Ambil data draw dari catid random (bisa difilter)
router.get('/random', async (req, res) => {
  const sportdataBase = req.app.get('sportdataBase');
  const { gender, type, exclude } = req.query;

  let pool = [...VALID_CATIDS];

  // Filter berdasarkan metadata kategori
  if (gender || type) {
    const filtered = CATEGORIES_CACHE.filter(c => {
      if (gender && c.gender !== gender) return false;
      if (type === 'team' && !c.team) return false;
      if (type === 'individual' && c.team) return false;
      return true;
    }).map(c => c.id);
    pool = pool.filter(id => filtered.includes(id));
  }

  // Exclude catid tertentu
  if (exclude) {
    const excl = exclude.split(',').map(Number);
    pool = pool.filter(id => !excl.includes(id));
  }

  if (!pool.length) {
    return res.status(404).json({ success: false, message: 'Tidak ada kategori yang cocok dengan filter' });
  }

  const catid = pool[Math.floor(Math.random() * pool.length)];
  const catMeta = CATEGORIES_CACHE.find(c => c.id === catid);

  try {
    const data = await fetchFromSportdata(catid, sportdataBase);
    res.json({
      success: true,
      catid,
      category: catMeta ? {
        name: catMeta.name,
        gender: catMeta.gender === 'm' ? 'male' : 'female',
        type: catMeta.team ? 'team' : 'individual'
      } : null,
      source: `${sportdataBase}/set/info_drawrecord_xml_json?catid=${catid}&json=true`,
      data
    });
  } catch (err) {
    res.status(502).json({
      success: false,
      catid,
      message: `Gagal fetch dari Sportdata: ${err.message}`,
      hint: 'Pastikan Sportdata Desktop berjalan di jaringan lokal'
    });
  }
});

// ─── GET /api/draw/:catid ──────────────────────────────────────────────────────
// Ambil data draw by catid spesifik
router.get('/:catid', async (req, res) => {
  const catid = parseInt(req.params.catid);
  const sportdataBase = req.app.get('sportdataBase');

  if (isNaN(catid)) {
    return res.status(400).json({ success: false, message: 'catid harus berupa angka' });
  }

  if (!VALID_CATIDS.includes(catid)) {
    return res.status(404).json({
      success: false,
      message: `catid ${catid} tidak ditemukan atau tidak memiliki data draw`,
      validCatids: VALID_CATIDS
    });
  }

  const catMeta = CATEGORIES_CACHE.find(c => c.id === catid);

  try {
    const data = await fetchFromSportdata(catid, sportdataBase);
    res.json({
      success: true,
      catid,
      category: catMeta ? {
        name: catMeta.name,
        gender: catMeta.gender === 'm' ? 'male' : 'female',
        type: catMeta.team ? 'team' : 'individual'
      } : null,
      data
    });
  } catch (err) {
    res.status(502).json({
      success: false,
      catid,
      message: `Gagal fetch dari Sportdata: ${err.message}`,
      hint: 'Pastikan Sportdata Desktop berjalan dan bisa diakses dari server ini'
    });
  }
});

// ─── GET /api/draw/shuffle/next ───────────────────────────────────────────────
// Rotate catid — untuk display loop otomatis (next dari list berurutan)
const shuffleState = { index: 0, order: [...VALID_CATIDS].sort(() => Math.random() - 0.5) };

router.get('/shuffle/next', async (req, res) => {
  const sportdataBase = req.app.get('sportdataBase');

  // Maju ke index berikutnya, wrap around
  shuffleState.index = (shuffleState.index + 1) % shuffleState.order.length;
  const catid = shuffleState.order[shuffleState.index];
  const catMeta = CATEGORIES_CACHE.find(c => c.id === catid);

  try {
    const data = await fetchFromSportdata(catid, sportdataBase);
    res.json({
      success: true,
      catid,
      queueIndex: shuffleState.index,
      queueTotal: shuffleState.order.length,
      category: catMeta ? {
        name: catMeta.name,
        gender: catMeta.gender === 'm' ? 'male' : 'female',
        type: catMeta.team ? 'team' : 'individual'
      } : null,
      data
    });
  } catch (err) {
    res.status(502).json({ success: false, catid, message: err.message });
  }
});

// ─── POST /api/draw/shuffle/reset ─────────────────────────────────────────────
// Reset & re-shuffle urutan
router.post('/shuffle/reset', (req, res) => {
  shuffleState.index = 0;
  shuffleState.order = [...VALID_CATIDS].sort(() => Math.random() - 0.5);
  res.json({ success: true, message: 'Shuffle direset', order: shuffleState.order });
});

module.exports = router;
module.exports.VALID_CATIDS = VALID_CATIDS;
module.exports.CATEGORIES_CACHE = CATEGORIES_CACHE;