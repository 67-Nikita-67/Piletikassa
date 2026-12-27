# C08 – Tagasisurve ja serveri vahemälu
## Tagasisurve strateegiad
Kui klient ei suuda kõiki teateid piisavalt kiiresti vastu võtta, peab server otsustama, milliseid teateid säilitada.
Viie teate ja kolme kohaga puhvri korral:

| Strateegia | Säilitatud teated | Kaotatud |
| drop_new | 1, 2, 3 | 2 |
| drop_old | 3, 4, 5 | 2 |
| last_only | 5 | 4 |
| buffer | 1, 2, 3, 4, 5 | 0 |

Drop_new säilitab vanemad teated ja drop_old uuemad teated.
Buffer säilitab kõik teated, kuid mälu kasutamine kasvab.
Piletikassa vabade kohtade arvu edastamiseks sobib last_only, sest kasutajal on vaja teada kõige uuemat seisu.

## Aeglane klient
Server kontrollib bufferedAmount väärtust.
Kui puhvris on rohkem kui 1 MB andmeid, tuleb ühendus sulgeda, et vältida liigset mälu kasutamist.

## Serveri vahemälu
Vahemälu kasutab TTL-i, LRU-d ja silte.
TTL määrab, kui kaua kirje vahemälus kehtib.
LRU eemaldab kõige kauem kasutamata kirje, kui vahemälu saab täis. Hiljuti loetud kirje jääb alles.

## Kehtetuks muutmine
| Meetod | Puudus või eelis |
| TTL | Andmed võivad olla aegunud kuni TTL-i lõpuni |
| Võti | Tuleb teada kõiki mõjutatud võtmeid |
| Silt | Kõik seotud kirjed saab korraga eemaldada |

Sildi event:3 eemaldamisel kustutatakse kaks seotud kirjet. Teise sündmusega seotud kirje jääb alles.

## Vahemälu piirangud
Salajasi ja kasutajapõhiseid andmeid ei tohi panna jagatud vahemällu, sest teine kasutaja võib saada ligipääsu privaatsetele andmetele.
Tihti muutuvate andmete TTL on 5 sekundit.
Stabiilsete andmete TTL on 300 sekundit.

## Katse tulemus

C08 funktsioonid lisati olemasolevasse server/cache.js faili.
C04 ja C08 kontrollid asuvad eraldi failides, et säilitada varasem funktsionaalsus.
C04 kontrollid läbiti edukalt.
C08 kontrollimiseks kasutasin faili materials/check-cache-c08.js.