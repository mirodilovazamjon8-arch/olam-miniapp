# ONE MAFIA — veb-lobby serveri

Saytdagi `mafia-lobby/` sahifasi **Cloudflare Worker** dagi WebSocket serverga ulanadi
(eski `suga.run` sandbox serveri o‘chgan edi).

## Manzillar

| Nima | Manzil |
|---|---|
| WebSocket | `wss://playrell-mars.timaau90.workers.dev/mafia/ws` |
| Holat | `GET https://playrell-mars.timaau90.workers.dev/mafia/health` → `{rooms, socks}` |
| Hub API | `/api/me`, `/api/rooms`, `/api/top`, `/api/missions` (CORS: `*`) |

Klient (`lobby.js`) WS manzilini `?ws=…` parametri bilan ham almashtira oladi (lokal test uchun).

## Protokol (klient → server)

Birinchi xabar (ulanishdan keyin):

```json
{"action":"create","name":"Ali","gender":"erkak","avatar":"student-erkak","config":{"mode":"classic","capacity":10},"bots":0}
{"action":"quick"}                        // ochiq xona bo'lsa qo'shiladi, bo'lmasa yangi ochadi
{"action":"join","code":"ABC23","name":"Vali"}
{"action":"resume","code":"ABC23","token":"…"}   // uzilishdan keyin qaytish
{"action":"join","code":"ABC23"}          // o'yin boshlangan bo'lsa — kuzatuvchi (spectator)
```

Keyingi amallar:

```json
{"action":"ready","value":true}
{"action":"start"}                        // xona egasi (yoki hamma tayyor bo'lsa)
{"action":"practice_step","target":"<pid>","mode":"inspect|shoot"}   // tun tanlovi / ovoz
{"action":"skip_discussion"}
{"action":"chat","channel":"public|mafia","text":"…","reply_to":"m12"}
{"action":"voice","channel":"public","mime":"audio/webm","duration":7,"audio":"<base64>"}
{"action":"voice_get","id":"m12"}
{"action":"kick","id":"<pid>"}
{"action":"leave"}
```

## Server → klient

```json
{"type":"joined","code":"ABC23","token":"…"}
{"type":"state", …}      // har o'zgarishda; me, players, phase, practice_state, messages
{"type":"error","message":"…"}
{"type":"kicked","message":"…"}
{"type":"voice_data","id":"m12","data":"<base64>","mime":"audio/webm"}
```

`state` ning muhim maydonlari (klient shularga qarab render qiladi):
`phase` (`lobby|night|discussion|vote|last|elimination|finished`), `countdown`,
`code`, `capacity`, `config`, `host` (men egasimanmi), `spectator`,
`me {id,name,avatar,gender,role}`, `players[{id,name,avatar,gender,ready,online,alive,bot}]`,
`visible_roles`, `messages[]`, `practice_state {round, can_choose, selected_target,
mafia_allies, votes, voters, vote_submitted, vote_total, revealed, team_choices,
skip_count, skip_needed, private_info, winner, …}`.

## Qoidalar (server tomonida)

* Raund vaqtlari: tun 30s · muhokama 60s · ovoz 30s · oxirgi so‘z 15s · hukm 8s.
* Qorong‘u kuchlar soni: `n<8 → 1`, `8–11 → 2`, `12+ → 3`. Qolganlar: komissar (5+),
  shifokor (5+), tansoqchi (9+), serjant (10+), qolgani `tinch-aholi`.
* Tun: mafia/don otadi (`team_choices`), shifokor davolaydi, komissar tekshiradi
  (`inspect`) yoki bir marta otadi (`shoot`), manyak alohida o‘ldiradi.
* G‘alaba: qorong‘u kuchlar soni tinch aholidan kam bo‘lmasa — Mafia; hammasi yo‘q bo‘lsa — Tinch aholi.
* Botlar: `{"action":"create","bots":9}` — 9 ta bot qo‘shiladi (tunda/ovozda o‘zlari tanlaydi),
  hamma bot tayyor bo‘lsa 10 soniyalik countdown avtomatik boshlanadi.
* Uzilgan o‘yinchi 20 sekund ichida qaytmasa xonadan chiqariladi (lobby fazasida).

## Kod

* Server: `/home/user/cf-worker/qr-main.js` — `MafiaLobby` klassi,
  `OneGroupMafia` (GM) Durable Object ichida `mafia-lobby-v4` nomli instansiyada ishlaydi.
  Tashqi marshrut: `/mafia/ws`, `/mafia/health`, `/api/*`.
* Deploy: `cd /home/user/cf-worker && curl -X PUT "https://api.cloudflare.com/client/v4/accounts/<acc>/workers/scripts/playrell-mars" -H "Authorization: Bearer <CF_TOKEN>" -F "metadata=@meta.json;type=application/json" -F "qr-main.js=@qr-main.js;type=application/javascript+module"`
  (kod o‘zgargach instansiya nomini `mafia-lobby-v5` ga oshiring — eski DO eski kodni ushlab qoladi).
* Klient: `mafia-lobby/lobby.js` (xona UI, ulanish), `mafia-lobby/one-mafia.js` (hub sahifalari).
