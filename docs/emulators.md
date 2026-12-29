# C13 Ex5 – Funktsioonid ja emulaatorid
## 1. Eesmärk
Ülesande eesmärk oli uurida Firebase Cloud Functionsi, sündmuste korduvat käivitamist, idempotentsust, külmkäivitust ja Firebase'i emulaatoreid.

## 2. HTTP-funktsiooni ja andmebaasipäästiku võrdlus
| Omadus | HTTP-funktsioon | Andmebaasipäästik |
| Käivitamine | HTTP-päring | Andmebaasi sündmus |
| Käivitaja | Klient või teine server | Andmebaas |
| Vastus | HTTP-vastus | Otsene vastus kliendile puudub |
| Kasutusnäide | API-päring | Müüdud kohtade loenduri uuendamine |
| Vigade käsitlemine | HTTP-veakoodid | Logimine ja korduskatsed |
| Korduskäivitamine | Võimalik | Võimalik |

Andmebaasipäästik käivitub pärast andmete kirjutamist. Seetõttu ei saa sellega keelata juba toimunud kirjutamist.

## 3. Idempotentsus
Katsetasin viit funktsiooni väljakutset kahe erineva funktsiooniisendiga A ja B.
| Näitaja | Tulemus |
| Funktsiooni väljakutsed | 5 |
| Unikaalsed sündmused | 2 |
| Tulemus ilma korduskaitseta | 12 |
| Tulemus korduskaitsega | 5 |
| Salvestatud sündmuste markerid | 2 |
| Andmebaasi ühendused | 2 |

Ila korduskaitseta oleks kohtade loendur suurenenud 12 võrra. Idempotentsuse kasutamisel suurenes loendur õigesti ainult 5 võrra.
Korduvate sündmuste tuvastamiseks kasutatakse sündmuse ID-d ja Firestore'i tehingut.
See on Piletikassa projektis oluline, sest sama ostusündmus ei tohi muuta müüdud kohtade arvu mitu korda.

## 4. Tehingu vea kontroll

Kontrollisin olukorda, kus funktsiooni täitmisel tekib viga.
| Kontroll | Tulemus |
| Viga tekkis | true |
| Sündmuse marker jäi alles | false |
| Dokument jäi alles | false |

Tulemused näitavad, et ebaõnnestunud tehing ei jätnud andmebaasi poolikuid andmeid.

## 5. Tsüklilised päästikud
| Olukord | Tsükli oht |
| Sama kollektsioon | true |
| Erinevad kollektsioonid | false |
| Alamkollektsioon | true |

Kui funktsioon kirjutab samasse kollektsiooni, mille muudatused seda käivitavad, võib tekkida lõputu käivitamiste tsükkel.
Minu lahenduses jälgib funktsioon ostude kollektsiooni `orders` ja uuendab sündmuste kollektsiooni `events`.

## 6. Külmkäivitus ja ühenduste korduskasutamine
Külmkäivitus toimub siis, kui funktsiooni jaoks tuleb luua uus käituskeskkond.
Andmebaasiühenduse loomine ja teekide laadimine võivad suurendada käivitusaega.
Katses tehti viis funktsiooni väljakutset, kuid loodi ainult kaks andmebaasiühendust. Mõlemad funktsiooniisendid kasutasid oma ühendust korduvalt.
Pilvekeskkonna tegelikku külmkäivituse aega selles katses ei mõõdetud.

## 7. Firebase'i emulaatorid
Lõin konfiguratsioonifaili `firebase.c13.full.json`.

| Emulaator | Port |
| Authentication | 9099 |
| Firestore | 8085 |
| Storage | 9199 |
| Functions | 5001 |
| Hosting | 5000 |
| Emulator UI | 4000 |

Kõik emulaatorid on seadistatud kasutama aadressi `127.0.0.1`.
Emulator UI on välja lülitatud ja `singleProjectMode` on sisse lülitatud.

## 8. Emulaatori ja pilvekeskkonna erinevused
- Firestore'i emulaator ei nõua komposiitindekseid samamoodi nagu tootmiskeskkond.
- Kohalik emulaator ei esita pilveteenuse arveid ega näita tegelikku kvoodikasutust.
- Kohaliku funktsiooniisendi korduskasutamine ei näita pilve tegelikku külmkäivituse aega.

Funktsiooni loogikat kontrollisin otseste väljakutsetega ja kohaliku Firestore'i emulaatoriga. Funktsioone pilve ei avaldanud.

## 9. Testimine
Käivitasin kontrollskripti:
`node materials/check-functions.js`
Tulmus: **28 kontrolli OK.**
Konfiguratsioonifaili loomiseks käivitasin:
`node materials/c13-firebase-config.js`
Tulemus: **firebase.c13.full.json loodud.**

## 10. Kokkuvõte
Ülesande käigus õppisin, kuidas vältida sündmuste korduvat töötlemist, kasutada Firestore'i tehinguid, taaskasutada andmebaasiühendusi ja vältida tsüklilisi päästikuid. Samuti lõin Firebase'i emulaatorite konfiguratsiooni kohalikuks arendamiseks ja testimiseks.
Kõik 28 automaatset kontrolli läbiti edukalt.