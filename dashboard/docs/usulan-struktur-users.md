# Usulan struktur `users/` di Firebase

Status: **usulan untuk dibahas dengan tim AI**. Belum ada yang diterapkan di Firebase, dan `database.rules.json` tidak diubah. Dashboard saat ini memakai struktur ini hanya sebagai data contoh.

## Yang diminta dari tim AI

1. Setuju atau tidak dengan node baru `users/` dan `device_meta/`.
2. Setuju atau tidak dengan dua field baru di `sos_events/`.
3. Memastikan gelang tidak menimpa field tersebut saat mengirim data.

`devices/` tidak berubah. Firmware gelang tidak perlu diubah, selama tidak menulis ulang kejadian SOS lama (lihat bagian 3).

## 1. `users/<uid>`

`uid` berasal dari Firebase Auth.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | string | ya | Nama yang tampil di dashboard |
| `role` | string | ya | `caregiver` (penanggap) atau `admin` |
| `device_ids` | object | tidak | Gelang yang dipegang: `{ "<deviceId>": true }` |
| `created_at_ms` | number | ya | Waktu akun dibuat |

```json
{
  "users": {
    "uidAdmin1": {
      "name": "Admin",
      "role": "admin",
      "created_at_ms": 1796083200000
    },
    "uidDapin": {
      "name": "Dapin",
      "role": "caregiver",
      "device_ids": { "wristband-01": true },
      "created_at_ms": 1796083200000
    },
    "uidRani": {
      "name": "Rani",
      "role": "caregiver",
      "device_ids": { "wristband-02": true, "wristband-03": true },
      "created_at_ms": 1796083200000
    }
  }
}
```

`device_ids` berbentuk objek, bukan array, supaya Rules bisa memeriksa satu gelang secara langsung dan dua admin yang mengubah penugasan bersamaan tidak saling menimpa. Data contoh di `src/data/dummy.js` memakai array karena lebih ringkas di JavaScript; konversinya `Object.keys(device_ids)`.

## 2. `device_meta/<deviceId>`

Nama pemakai belum punya tempat. Sebaiknya tidak ditaruh di `devices/`, karena node itu ditulis oleh gelang dan bisa tertimpa.

```json
{
  "device_meta": {
    "wristband-01": { "wearer_name": "Bu Sari" }
  }
}
```

## 3. Tambahan di `sos_events/<deviceId>/<eventId>`

| Field | Tipe | Keterangan |
|---|---|---|
| `acknowledged_by` | string | `uid` yang menanggapi |
| `acknowledged_at_ms` | number | Waktu ditanggapi, sebaiknya waktu server Firebase |

```json
{
  "acknowledged": true,
  "acknowledged_by": "uidDapin",
  "acknowledged_at_ms": 1796083380000
}
```

Gelang perlu membuat kejadian satu kali saja. Kalau gelang menulis ulang seluruh kejadian dengan `acknowledged: false`, tanggapan akan hilang.

## 4. Arah penugasan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Di `users/<uid>/device_ids`** (diusulkan) | Penanggap langsung tahu gelangnya; mudah diperiksa di Rules | Mencari pemegang satu gelang perlu membaca `users/` |
| B. Di `device_meta/<id>/caregiver_uid` | Satu gelang pasti satu penanggap | Penanggap harus mencari gelangnya |

Dengan pilihan A, aturan "satu gelang satu penanggap" dijaga dashboard saat admin mengganti penugasan. Penghapusan dari penanggap lama dan penambahan ke penanggap baru harus dalam satu *multi-path update*.

## 5. Gambaran hak akses (belum diterapkan)

| Data | Penanggap | Admin | Gelang |
|---|---|---|---|
| `devices/<id>` | baca, gelangnya saja | baca semua | tulis |
| `sos_events/<id>` | baca gelangnya; tulis field tanggapan | baca semua | buat kejadian |
| `device_meta/<id>` | baca gelangnya | baca, tulis | tidak |
| `users/<uid>` | baca datanya sendiri | baca, tulis | tidak |

Penanggap tidak boleh bisa mengubah `role` atau `device_ids` miliknya sendiri. Pengecekan peran di dashboard hanya mengatur navigasi; perlindungan data harus ada di Rules.

## 6. Yang belum diputuskan

- Bagaimana gelang (ESP32) membuktikan identitasnya bila Rules diperketat?
- Apakah satu gelang boleh punya lebih dari satu penanggap?
- Siapa yang mengembalikan `sos_active` menjadi `false` setelah SOS ditanggapi: gelang, waktu tunggu, atau dashboard? Saat ini dashboard tidak mengubahnya.
- Apakah admin juga boleh menanggapi SOS? Saat ini tidak.
- Admin membaca beberapa gelang sekaligus: baca `devices/` secara utuh, atau satu per satu dari daftar `device_meta/`?
