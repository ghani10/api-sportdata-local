# Sportdata Public API

REST API server untuk mengekspose konfigurasi dan data live dari **Sportdata Desktop** ke publik atau sistem eksternal.

---

## 🚀 Instalasi & Menjalankan

```bash
# Install dependencies
npm install

# Jalankan server (default port 3000)
npm start

# Jalankan dengan custom props file
PROPS_FILE=/path/ke/set.properties PORT=8888 npm start
```

### Environment Variables

| Variable     | Default                    | Keterangan                        |
|--------------|----------------------------|-----------------------------------|
| `PORT`       | `3000`                     | Port server API                   |
| `PROPS_FILE` | `./sportdata.properties`   | Path ke file `.properties` Sportdata |

---

## 📡 Endpoints

### `GET /api/health`
Status server dan info dasar.

```json
{
  "status": "ok",
  "uptime": 120.5,
  "lastUpdated": "2025-08-01T10:00:00.000Z",
  "propsCount": 250,
  "sseClients": 2
}
```

---

### `GET /api/props`
Semua props dari file konfigurasi Sportdata.

---

### `GET /api/props/:key`
Ambil satu nilai props berdasarkan key.

**Contoh:** `GET /api/props/matchtime`
```json
{ "success": true, "key": "matchtime", "value": 180 }
```

---

### `GET /api/props/group/:prefix`
Ambil semua props yang diawali prefix tertentu.

**Contoh:** `GET /api/props/group/pp`  
Mengembalikan semua props yang dimulai dengan `pp`.

---

### `GET /api/event`
Informasi event/turnamen.

```json
{
  "success": true,
  "data": {
    "organizer": "Kejuaraan Karate Nasional 2025",
    "sport": "Karate (WKF/PPS)",
    "tatamis": ["Tatami 1", "Tatami 2", "Tatami 3"],
    "matchTime": 180,
    "ppType": "wkf"
  }
}
```

---

### `GET /api/tatami`
Daftar tatami yang aktif.

```json
{
  "success": true,
  "count": 3,
  "data": [
    { "id": 1, "name": "Tatami 1", "active": true },
    { "id": 2, "name": "Tatami 2", "active": true }
  ]
}
```

---

### `GET /api/countries`
Daftar negara peserta turnamen.

---

### `GET /api/scoring`
Konfigurasi sistem penilaian/scoring.

---

### `GET /api/display`
Konfigurasi tampilan monitor & display.

---

### `POST /api/props`
Inject/update props dari sistem eksternal (misal: dari aplikasi scoring live).

**Request body:**
```json
{
  "organizername": "Grand Prix Karate 2025",
  "matchtime": 120
}
```

---

### `POST /api/props/reload`
Paksa reload ulang props dari file (tanpa restart server).

---

### `GET /api/stream`
**Server-Sent Events (SSE)** — terima update real-time saat props berubah.

```javascript
// Contoh subscribe di browser/klien
const es = new EventSource('http://localhost:3000/api/stream');

es.addEventListener('props_updated', (e) => {
  const { keys, timestamp } = JSON.parse(e.data);
  console.log('Props diupdate:', keys);
});

es.addEventListener('props_reloaded', (e) => {
  console.log('File props di-reload:', e.data);
});
```

**Events yang dikirim:**
| Event           | Trigger                                  |
|-----------------|------------------------------------------|
| `connected`     | Saat client pertama konek                |
| `heartbeat`     | Setiap 30 detik (keep-alive)             |
| `props_updated` | Saat `POST /api/props` dipanggil         |
| `props_reloaded`| Saat file `.properties` berubah / reload |

---

## 🔄 Cara Kerja

```
Sportdata Desktop
      │
      │  menulis ke
      ▼
set.properties  ──── chokidar watch ───► API Server (Node.js)
                                               │
                              ┌────────────────┼──────────────────┐
                              ▼                ▼                  ▼
                         REST GET          POST inject        SSE Stream
                      (polling klien)   (push dari luar)   (live subscribe)
```

1. **Sportdata Desktop** menyimpan konfigurasi ke file `.properties`
2. **API Server** memonitor file tersebut dengan `chokidar` (file watcher)
3. Saat file berubah, props di-reload otomatis & broadcast ke semua SSE client
4. Sistem eksternal (dashboard, scoreboard, live stream overlay) bisa ambil data via REST atau subscribe via SSE

---

## 🌐 Expose ke Publik

### Menggunakan `ngrok` (mudah/cepat untuk testing)
```bash
ngrok http 3000
```

### Menggunakan reverse proxy Nginx
```nginx
server {
    listen 80;
    server_name api.turnamen-anda.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        
        # Penting untuk SSE
        proxy_buffering off;
        proxy_cache off;
    }
}
```

---

## 📌 Path File Props Sportdata Desktop (Default)

Biasanya ada di:
- `C:\sportdata\SET-OVR\props\set.properties`
- `E:\new_sportdata\SET-OVR\props\set.properties`

Set via env var:
```bash
PROPS_FILE="C:/sportdata/SET-OVR/props/set.properties" npm start
```
