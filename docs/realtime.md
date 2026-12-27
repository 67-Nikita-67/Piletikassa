# C08 – Polling, SSE ja WebSocket kõrvuti
## Mõõdetud tulemused
Mõõtmine kestis 3 sekundit, toimus 6 muutust ja pollingu intervall oli 250 ms.

| Viis | Päringuid | Baite | Teateid | Latents |
| Polling | 14 | 5250 | 6 | 180 ms |
| Long polling | 7 | 2420 | 6 | 1 ms |
| SSE | 1 | 624 | 6 | 9 ms |
| WebSocket | 1 | 559 | 6 | 1 ms |

## Tulemuste võrdlus

Polling kasutas SSE-ga võrreldes 8,4 korda rohkem baite.
Pollingu latents oli SSE-ga võrreldes 20 korda suurem.
WebSocket kasutas 559 baiti ja SSE 624 baiti. WebSocket kasutas 65 baiti vähem, sest tema sõnumiraamide üldkulu on väiksem.

## Meetodite võrdlus

| Omadus | Polling | Long polling | SSE | WebSocket |
| Suund | Klient küsib | Klient küsib | Server kliendile | Mõlemas suunas |
| Päringud | Korduvad | Korduvad | Üks püsiühendus | Üks püsiühendus |
| Taasühendus | Kliendi loogika | Kliendi loogika | Automaatne | Kliendi loogika |
| Puhverserver | Lihtne | Võimalik ajalõpp | Võimalik puhverdamine | Vajab WebSocketi tuge |
| HTTP vahemälu | Võimalik | Tavaliselt ei | Ei | Ei |

## SSE taasühendus

SSE saadab ühenduse loomisel kohe retry: 3000.
See saadab kliendile kohe HTTP päised koos esimeste andmetega ning määrab taasühenduse ooteajaks 3000 ms.
Automaatne taasühendus on SSE eelis, sest ühenduse katkemisel ei pea klient ise taasühendamise loogikat kirjutama.

## Kasutamine piletikassas

- Polling – harva muutuva sündmuste nimekirja uuendamine.
- Long polling – muutuste ootamine, kui püsiühendust ei saa kasutada.
- SSE – vabade kohtade arvu edastamine serverist kliendile.
- WebSocket – interaktiivne saaliplaan ja kohtade valimine reaalajas.

Vabade kohtade arvu kuvamiseks valiksin SSE, sest andmed liiguvad ainult serverist kliendile ja taasühendus toimub automaatselt.

## Katse tulemus

Käivitasin käsu node materials/realtime-tool.js.
Kõik neli meetodit edastasid edukalt 6 teadet.
Kõige rohkem võrguressursse kasutas polling. Kõige vähem baite kasutas WebSocket.