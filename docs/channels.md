# C08 – WebSocket: kanalid ja taasühendus
## Kanalid
WebSocketi kanalid võimaldavad saata teateid ainult konkreetse kanali liikmetele.
Kui viimane kasutaja lahkub kanalist, kustutatakse tühi kanal mälust. See aitab vältida mäluleket.
Suletud ühendustele teateid ei saadeta.

## Autentimine
Kasutaja autenditakse ühenduse loomisel küpsise või esimese sõnumi abil.
Tokenit ei tohiks panna URL-i, sest see võib jääda serveri logidesse.
Pärast WebSocketi käepigistust ei saa kasutada tavalisi HTTP päiseid iga sõnumi autentimiseks.

## Sulgemiskoodid

| Kood | Tähendus | Taasühendus |
| 1000 | Normaalne sulgemine | Ei |
| 1006 | Ühendus kadus | Jah |
| 4401 | Autentimata kasutaja | Ei |
| 4403 | Puuduvad õigused | Ei |
| 4429 | Serveri ülekoormus | Jah, hiljem |
| 4503 | Server seiskub | Jah |

## Taasühendus

Katses sain järgmised ooteajad:
| Katse | Ooteaeg |
| 1 | 500 ms |
| 2 | 1000 ms |
| 3 | 2000 ms |

Ooteaeg kasvab pärast iga ebaõnnestunud katset.
Jitter lisab juhuslikkuse, et kõik kliendid ei prooviks samal ajal uuesti ühenduda.
Maksimaalne ooteaeg on vaikimisi 30 sekundit.
Eduka ühenduse korral nullitakse katsete loendur.

## Ping ja Pong

Server saadab ühenduse kontrollimiseks ping-sõnumi. Klient peab vastama pong-sõnumiga.
Katses saadeti ping mõlemale ühendusele. Ühendus p vastas, kuid ühendus q ei vastanud.
Katkenud ühendus q suleti.
Nii saab server tuvastada ühenduse katkemise ka siis, kui TCP sellest kohe teada ei anna.

## Katse tulemus

Käivitasin käsu `node materials/check-channels.js`.
Kõik 34 kontrolli läbiti edukalt.