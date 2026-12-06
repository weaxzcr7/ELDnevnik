# Развёртывание PWA для iOS и Android (HTTPS)

Чтобы PWA устанавливалась на iPhone и Android, работала вне домашнего Wi-Fi и поддерживала оффлайн-кэш (`sw.js`), приложению нужен **HTTPS**.

## Способ 1: Бесплатный хостинг (Render / Railway / Timeweb / VPS)
Проект полностью готов к запуску через `Dockerfile` или напрямую через Node.js:
- **Команда сборки:** `npm install && npm run build`
- **Команда запуска:** `npm start`
- **Порт:** `3001` (или переменная окружения `PORT`)
- Каждое устройство (iPhone, Android, ПК) получает изолированную сессию через cookie `spb_sid`.

## Способ 2: Мгновенный HTTPS-адрес прямо с твоего ПК (Cloudflare Tunnel)
1. Запусти сервер в PowerShell:
   ```powershell
   npm start
   ```
2. Во втором окне PowerShell запусти временный HTTPS-туннель (если установлен `cloudflared`):
   ```powershell
   cloudflared tunnel --url http://localhost:3001
   ```
3. Открой выданную ссылку `https://....trycloudflare.com` на iPhone или Android.

## Установка на телефон
- **iPhone (Safari):** открой HTTPS-ссылку → кнопка **Поделиться** → **«На экран „Домой“»**.
- **Android (Chrome):** открой HTTPS-ссылку → меню `⋮` → **«Установить приложение»**.
