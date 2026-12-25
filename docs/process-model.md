# C06 – Ülesanne 6. Protsessimudel mõõdetuna
## 1. Mõõtmise tulemused

Arvutil on 12 loogilist protsessorit.
| Server | Vaikselt p95 | Koormuse all p95 | Halvenemine | Raskeid töid |
| Blokeeriv | 1,0 ms | 36,1 ms | 36,1x | 45 |
| worker_threads | 0,6 ms | 1,3 ms | 2,17x | 6 |

## 2. Latentsuse võrdlus

Blokeeriva serveri latentsus suurenes:
36,1 / 1,0 = 36,1 korda.

Worker threads serveri latentsus suurenes:
1,3 / 0,6 = 2,17 korda.

Koormuse all oli worker threads serveri kerge päringu latentsus ligikaudu 27,8 korda väiksem.
36,1 / 1,3 = 27,8

## 3. Raskete tööde võrdlus

Blokeeriv server lõpetas 45 rasket tööd.
Worker threads server lõpetas 6 rasket tööd.
Blokeeriv server lõpetas mõõtmisperioodil rohkem raskeid töid, kuid selle ajal pidid kerged päringud kauem ootama.
Iga raske päringu jaoks uue worker'i loomine tekitab lisakulu.
Worker pool võimaldab olemasolevaid töölõimi uuesti kasutada.

## 4. Mõõtmise soojendus

Enne mõõtmist saadetakse viis soojenduspäringut.
Soojendus vähendab esimese ühenduse loomise ja fetch'i käivitamise mõju mõõtmistulemustele.
P95 näitab aega, mille jooksul lõpetatakse ligikaudu 95% mõõdetud päringutest.

## 5. Protsessimudelite võrdlus

| Mudel | Eelis | Puudus |
| Üks protsess | Lihtne ja sobib I/O töödeks | Raske arvutus blokeerib sündmuste tsükli |
| Cluster | Kasutab mitut protsessorituuma | Protsessidel on eraldi mälu |
| Worker threads | Raske arvutus toimub eraldi lõimes | Töölõimede loomine tekitab lisakulu |

## 6. Kasutamine Piletikassas

- Sündmuste nimekirja laadimine – üks protsess, sest tegemist on peamiselt I/O tööga.
- Andmebaasipäringud – asünkroonne I/O.
- Suurte müügiaruannete arvutamine – worker threads.
- Suure kasutajate arvu teenindamine – cluster.
- Suurte failide töötlemine – streams.

## 7. Järeldus

Worker threads aitab hoida serveri reageerimisaja väiksemana ka raske arvutuse ajal.
Mõõtmine näitas, et koormuse all suurenes blokeeriva serveri latentsus oluliselt rohkem kui worker threads serveri latentsus.