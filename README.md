# workinpeace 🧘

> Masa başı çalışanlar için sakin, stressiz mini oyun hub'ı. Skor yok, zamanlayıcı yok — sadece nefes alma molası.

Web tabanlı; Vite + React + Three.js (React Three Fiber) ile yazıldı. Oyunlar lazy-loaded route'lar olarak gelir; her biri kısa bir "zihin temizleme" amaçlıdır.

## İçindeki Oyunlar

| Oyun | Mood | Açıklama |
|------|------|----------|
| 🏕️ **Oasis Builder** | Cozy • Explore • Create | Pixel art doğada kamp kur. Stres yok, acele yok. |
| 🚴 **Bicycle Therapy** | Peace • Nature • Flow | Sessiz köy yollarında bisiklet sür. |
| ⛷️ **Mountain Descent** | Snow • Serenity • Downhill | Sonsuz karlı yamaçta kayak. |
| ⛰️ **Mountain Climb** | Air • Focus • Climb | Sakin dağ tırmanışı. |

## Tech Stack

| Katman | Teknoloji |
|--------|-----------|
| Build | Vite 5 |
| UI | React 18, TypeScript |
| 3D | Three.js + @react-three/fiber + @react-three/drei |
| Routing | react-router-dom v6 |
| Styling | Tailwind CSS 3 + PostCSS |
| Container | Docker (multi-stage: node build → nginx serve) |

## Klasör Yapısı

```
src/
├── App.tsx                # router + lazy game loading
├── main.tsx               # vite entry
├── pages/
│   ├── HubPage.tsx        # game seçim ekranı
│   └── games/
│       ├── OasisBuilder/
│       ├── BicycleTherapy/
│       ├── MountainDescent/
│       └── MountainClimb/
├── components/
│   ├── layout/
│   └── ui/
├── registry/
│   └── games.ts           # tek yerden oyun listesi
├── hooks/
├── styles/
└── types/
```

## Hızlı Başlangıç (Geliştirme)

```bash
npm install
npm run dev
# → http://localhost:5173
```

## Build

```bash
npm run build
npm run preview
```

## Docker — Tek Komutla Yayında

```bash
docker compose up -d --build
# → http://localhost:80
```

Multi-stage Dockerfile:
- **Stage 1** node:20-alpine'da `npm ci && npm run build`
- **Stage 2** nginx:alpine'da `dist/` serve

`nginx.conf` SPA fallback'i ile (`try_files`) doğrudan URL açma desteği.

## Yeni Oyun Ekleme

1. `src/pages/games/YourGame/index.tsx` oluştur
2. `src/registry/games.ts` içine bir entry ekle (id, title, path, emoji, mood, description, lazy component)
3. Otomatik olarak HubPage'de gözükür ve router'da kaydedilir

## Lisans

MIT
