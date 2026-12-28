# C10 Ex4 – Firestore: mudel ja kuulajad
## 1. Firestore andmemudel
Katse tehti kohalikus Firestore emulaatoris pordil 8085.
Firestore kasutab kollektsioone, dokumente ja alamkollektsioone.
Sündmused asuvad events kollektsioonis ja istekohad seats alamkollektsioonis.
Koha ID on tuletatav rea ja koha numbri järgi, näiteks r3n4. See võimaldab leida dokumendi otse ilma täiendava otsingupäringuta.
Alamkollektsiooni andmete lugemiseks tuleb teha eraldi päring.
Dokumendi maksimaalne suurus on 1 MiB.

## 2. Reaalaja kuulaja
| Teade | Vabad kohad | Added | Removed |
| Esimene | 12 | 12 | 0 |
| Teine | 11 | 0 | 1 |

Kuulaja sai kokku kaks teadet.
Esimene teade sisaldas kõiki 12 vaba kohta, kuigi andmeid ei muudetud pärast kuulaja käivitamist.
Pärast ühe koha müümist jäi alles 11 vaba kohta. Kuulaja sai ühe removed sündmuse.
docChanges() võimaldab töödelda ainult muutunud dokumente.

## 3. Firestore kuulaja ja WebSocket
| Küsimus | Firestore | WebSocket |
| Kes hoiab ühendust? | Firestore SDK | Rakendus |
| Kes haldab kliente? | Firestore teenus | Serveri rakendus |
| Taasühendumine | SDK haldab automaatselt | Tuleb ise lahendada |
| Kulud | Dokumentide lugemised ja muud toimingud | Server ja võrguliiklus |
| Piirangud | Firestore päringud ja kvoodid | Serveri ressursid |

## 4. Kollektsioonirühm
Kollektsioonirühma päring tagastas kokku 15 vaba kohta.
Esimesel sündmusel oli 11 vaba kohta ja teisel sündmusel 4 vaba kohta.
collectionGroup võimaldab teha päringu sama nimega alamkollektsioonide kohta.

## 5. Indeksid ja päringud
| Katse | Tulemus |
| Komposiitindeksit nõudev päring | 14 ms, 1 dokument |
| Võrratus ja orderBy erinevatel väljadel | 1 dokument |
| Kaks võrratust erinevatel väljadel | 1 dokument |
Mõlemad võrratustega päringud töötasid emulaatoris edukalt.
Varem kasutatud reegel, et võrratus võib olla ainult ühel väljal, ei kehti enam.
Emulaator lubas komposiitindeksit nõudva päringu ka ilma vastava indeksi seadistamiseta. Päris Firestore andmebaasis tuleb vajalik komposiitindeks luua.

## 6. Kokkuvõte
Selles ülesandes õppisin kasutama Firestore dokumente, alamkollektsioone, kollektsioonirühmi, indekseid ja reaalaja kuulajaid.
Firestore sobib hästi rakendustele, kus kasutajaliides peab andmete muutumisel automaatselt uuenema.
Kontrollkäsk: node materials/check-firestore.js
Tulemus: 31 kontrolli OK.
