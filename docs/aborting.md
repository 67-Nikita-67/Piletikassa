# C05 – Ülesanne 4. Katkestamine, ajalõpp ja kordamine
## 1. Korduvate päringute kontroll

| Olukord | Katsete arv | Tulemus |
| 503, 503, 200 | 3 | 200 |
| 404 | 1 | 404 |
| POST 503 | 1 | 503 |
| Võrguviga | 3 | TypeError |
| Katkestamine | 1 | AbortError |
| Ajalõpp | 2 | TimeoutError |

Ajutise serverivea 503 korral korratakse GET-päringut.
404 vea korral pole kordamine vajalik, sest soovitud ressurssi ei leitud.
POST-päringut automaatselt ei korrata, sest see võib põhjustada näiteks topeltostu.

## 2. Katkestamine ja ajalõpp

| Kontroll | Tulemus |
| Abort | AbortError |
| Timeout | TimeoutError |

AbortController võimaldab poolelioleva päringu katkestada.
Ajalõpp võimaldab lõpetada päringu, kui server ei vasta määratud aja jooksul.
Kasutaja katkestatud päringut automaatselt ei korrata.

## 3. Exponential backoff ja jitter

Mõõdetud ooteajad millisekundites:
| Katse | Ilma jitterita | Klient A | Klient B |
| 1 | 200 | 283 | 248 |
| 2 | 400 | 465 | 449 |
| 3 | 800 | 838 | 893 |

Exponential backoff suurendab iga järgmise katse ooteaega.
Jitter lisab ooteajale juhusliku väärtuse, et erinevad kliendid ei saadaks korduvaid päringuid täpselt samal ajal.
See aitab vähendada serveri ülekoormust.

## 4. Kasutamine Piletikassas

- GET-päringu kordamine ajutise serverivea korral.
- Päringu katkestamine teisele lehele liikumisel.
- Ajalõpu kasutamine aeglase võrgu korral.
- Topeltostude vältimine POST-päringute automaatse kordamise keelamisega.

## 5. Kontrollide tulemused

36 kontrolli 36-st läbisid edukalt.