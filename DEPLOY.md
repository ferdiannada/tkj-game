# Panduan Deploy ke Server dengan Domain

Aplikasi **Simulasi Rakit PC (SMK Al Azhar Sempu TJKT)** berjalan dalam satu proses Node.js yang melayani tampilan web (`dist/`), REST API (`/api/*`), WebSocket real-time (`/socket.io/*`), dan database SQLite (`data/game-tkj.db`).

## 1. Jalankan di Server VPS (Ubuntu/Debian + Node.js 22)

```bash
npm install
npm run build
PORT=3000 DATABASE_PATH=./data/game-tkj.db ADMIN_PIN=GantiDenganPinRahasia npm start
```

Agar berjalan terus di background dengan PM2:

```bash
npm install -g pm2
PORT=3000 DATABASE_PATH=/var/lib/game-tkj/game-tkj.db ADMIN_PIN=GantiDenganPinRahasia pm2 start dist-server/server/index.js --name game-tkj
pm2 save
```

> **PIN Admin/Guru:** Halaman login khusus guru berada di `/admin` (misalnya `https://domain-anda.sch.id/admin`). Ubah nilai `ADMIN_PIN` sebelum dipakai di acara promosi agar hanya guru/panitia yang bisa membuat room. Default jika variabel tidak diisi adalah `TJKT2026`.

## 2. Konfigurasi Reverse Proxy Nginx + HTTPS Domain

Contoh blok server Nginx agar domain Anda mendukung HTTPS dan koneksi WebSocket Socket.IO:

```nginx
server {
    server_name rakitpc.smkalazharsempu.sch.id;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Lalu aktifkan sertifikat SSL gratis dengan Certbot:

```bash
sudo certbot --nginx -d rakitpc.smkalazharsempu.sch.id
```

## 3. Opsi Cloudflare Tunnel (`cloudflared`) ke Domain

Jika server berada di balik NAT/WiFi sekolah atau tidak membuka port 80/443 ke publik, Anda dapat mengekspos aplikasi langsung ke domain lewat `cloudflared` tunnel:

```bash
# Jalankan aplikasi di server
PORT=3000 DATABASE_PATH=./data/game-tkj.db ADMIN_PIN=GantiPinRahasia npm start
```

Lalu pada `~/.cloudflared/config.yml` di server:

```yaml
tunnel: NAMA_ATAU_ID_TUNNEL
credentials-file: /root/.cloudflared/ID_TUNNEL.json

ingress:
  - hostname: rakitpc.domainanda.sch.id
    service: http://127.0.0.1:3000
  - service: http_status:404
```

Jalankan tunnel (`cloudflared tunnel run NAMA_TUNNEL`). Socket.IO WebSocket bekerja otomatis melalui Cloudflare Tunnel HTTPS (`wss://`).

## 4. Opsi Docker

```bash
docker build -t game-rakit-pc-tjkt .
docker run -d --name game-tkj -p 3000:3000 -v $(pwd)/data:/app/data --restart unless-stopped game-rakit-pc-tjkt
```
