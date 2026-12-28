# C10 Ex6 – SQL, MongoDB ja Firestore kõrvuti
## 1. Repositooriumi liides
Loodi MongoDB repositoorium, mis sisaldab kuut meetodit:
- findAll
- readTotal
- findById
- add
- update
- remove

Repositoorium peidab andmebaasi tehnilised erinevused rakenduse eest.
MongoDB väli _id teisendatakse väljaks id.
Väljad startsAt ja seatCount teisendatakse väljadel starts_at ja seat_count põhinevasse väljundkujusse.

## 2. CRUD-operatsioonide kontroll

| Näitaja | Lisatud objekt | Muudetud objekt |
| ID | uus1 | uus1 |
| Nimi | Uus sündmus | Uus sündmus |
| Kohtade arv | 10 | 10 |
| Hind | 15 | 18 |

Objekti lisamine, lugemine, muutmine ja kustutamine toimisid edukalt.
Puuduva objekti otsimine ja muutmine tagastasid null.
Korduv kustutamine tagastas false.

## 3. Kolme andmebaasi võrdlus

| Omadus | SQL | MongoDB | Firestore |
| Andmemudel | Tabelid | Dokumendid | Dokumendid |
| Skeem | Kindel skeem | Paindlik skeem | Paindlik skeem |
| Seosed | Välisvõtmed | Viited ja pesastamine | Viited ja alamkollektsioonid |
| JOIN | Olemas | $lookup | Puudub |
| Tehingud | Olemas | Olemas | Olemas |
| Reaalaja uuendused | Eraldi lahendus | Change streams | Kuulajad |
| Aruanded | GROUP BY | Aggregation pipeline | Piiratud koondpäringud |
| Indeksid | Olemas | Olemas | Olemas |

## 4. Andmebaasi valik

| Olukord | Valitud andmebaas |
| Range kooskõla ja aruanded | SQL |
| Reaalaja uuendused ilma keeruliste aruanneteta | Firestore |
| Muutuv andmete struktuur ja aruanded | MongoDB |
| Range kooskõla | SQL |

Piletikassa põhiandmete jaoks sobib SQL hästi, kuna piletite müümisel on vajalik range kooskõla.
MongoDB sobib paindliku struktuuriga dokumentide hoidmiseks.
Firestore sobib reaalajas uueneva kasutajaliidese jaoks.

## 5. Porteeritavus

Andmebaaside vahel saab üle kanda:
- CRUD-operatsioone.
- Repositooriumi liidest.
- Lehekülgede jaotust.
- Rakenduses tehtavat valideerimist.
- Äriloogikat.

Otse ei saa üle kanda JOIN-päringuid, reaalaja kuulajaid, skeemipiiranguid, koondamiskonveiereid ega tehingute täpset käitumist.
Andmebaasispetsiifilised lukud ja päringud peavad asuma repositooriumis, mitte üldises äriloogikas.
MongoDB findOneAndUpdate tagastab muudetud dokumendi või null. Seetõttu ei ole selles lahenduses eraldi matchedCount kontrolli vaja.

## 6. Hübriidlahendus

| Lahendus | Lubatud | Põhjendus |
| Üks algallikas ja ühesuunaline sünkroon | Jah | Üks tõe allikas |
| Kaks algallikat | Ei | Andmed lähevad lahku |
| Kahesuunaline sünkroon | Ei | Võivad tekkida konfliktid |

Mitme andmebaasi kasutamisel peab selles lahenduses olema üks põhiline tõe allikas.
Teised andmebaasid võivad sisaldada põhiandmetest tuletatud koopiaid.

## 7. Migratsiooni sammud
1. Kopeeri andmed uude andmebaasi.
2. Sünkrooni muudatused algallikast koopiasse.
3. Võrdle andmeid ja lülita lugemine uuele andmebaasile.
4. Lõpeta vanasse andmebaasi kirjutamine, kuid hoia vana andmebaas alles.
5. Kustuta vana andmebaas pärast edukat kontrollimist.
Vana andmebaasi kustutamine peab olema viimane samm, sest seda tegevust ei saa ilma varukoopiata tagasi pöörata.

## 8. Kokkuvõte
Selles ülesandes õppisin võrdlema kolme andmebaasi, kasutama ühist repositooriumi liidest ning planeerima andmebaaside vahelist migratsiooni.
Andmebaasi valik sõltub rakenduse vajadustest. Üks andmebaas ei ole igas olukorras parim.
Kontrollkäsk: node materials/check-choice.js
Tulemus: 38 kontrolli OK.
