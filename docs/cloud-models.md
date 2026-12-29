# C14 Ex1 – Mudelid, piirkonnad ja vastutus
## 1. Eesmärk
Ülesande eesmärk oli uurida pilveteenuste mudeleid, jagatud vastutust, piirkondade valikut, võrgulatentsust ja isikuandmete asukoha mõju pilveteenuse valikule.

## 2. Jagatud vastutus
Pilveteenustes jagatakse vastutus kasutaja ja teenusepakkuja vahel.
Kontrollisin nelja pilveteenuse mudelit.
| Mudel | Kasutaja kihte | Teenusepakkuja kihte |
| IaaS | 5 | 3 |
| PaaS | 3 | 5 |
| FaaS | 3 | 5 |
| SaaS | 2 | 6 |

Kokku on kaheksa vastutuskihti.
Kõigis neljas mudelis jäävad andmed ja ligipääsu haldamine kasutaja vastutusele.

## 3. Pilveteenuste mudelite võrdlus
| Mudel | Näide | Kasutaja kihte | Mida haldab teenusepakkuja |
| IaaS | Azure Virtual Machine | 5 | Füüsilised serverid ja virtualiseerimine |
| PaaS | Azure App Service | 3 | Operatsioonisüsteem ja käituskeskkond |
| FaaS | Azure Functions | 3 | Funktsioonide käituskeskkond |
| SaaS | Microsoft 365 | 2 | Valmisrakendus ja infrastruktuur |
| PaaS | Azure Database for MySQL | 3 | Andmebaasiteenus ja infrastruktuur |
| FaaS | AWS Lambda | 3 | Funktsioonide käitamine ja skaleerimine |
PaaS-i ja FaaS-i vastutuskihtide arv on sama. Peamine erinevus on rakenduse töötsüklis ja hinnastamises.
PaaS sobib pidevalt töötavale rakendusele. FaaS sobib sündmuste põhjal käivitatavatele funktsioonidele.

## 4. Sobiva mudeli valimine
| Rakenduse vajadus | Valitud mudel |
| Püsiv WebSocket-ühendus | PaaS |
| Harv kasutamine | FaaS |
| Oma operatsioonisüsteem | IaaS |
| Valmislahendus | SaaS |
Piletikassa rakenduse jaoks sobib PaaS, sest rakendus kasutab Node.js serverit ning võib vajada püsivaid WebSocket-ühendusi.
Eraldi sündmuste töötlemiseks saab kasutada FaaS-i.

## 5. Mõõdetud kohalik RTT
RTT ehk Round-Trip Time näitab aega, mis kulub päringu saatmiseks ja vastuse saamiseks.
Kohalikus arvutis mõõdetud tulemus:
**0,58 ms**
See mõõtmine toimus kohalikus keskkonnas, mitte Azure'i serveriga.

## 6. Piirkondade minimaalne RTT
Arvutustes kasutasin signaali ligikaudset levimiskiirust valguskaablis:
200 000 km/s.
RTT arvutamisel tuleb arvestada edasi- ja tagasisuunaga.
Valem:
RTT (ms) = 2 × vahemaa / 200 000 × 1000

| Piirkond | Vahemaa Tallinnast | EL-is | Minimaalne RTT |
| Gävle | 444 km | Jah | 4,4 ms |
| Amsterdam | 1458 km | Jah | 14,6 ms |
| Dublin | 2003 km | Jah | 20,0 ms |
| Virginia | 7239 km | Ei | 72,4 ms |
| Singapur | 9269 km | Ei | 92,7 ms |

Kõige lähem piirkond on Sweden Central ehk Gävle.
Arvutatud minimaalne RTT Dublinini on ligikaudu 34,5 korda suurem kui mõõdetud kohalik RTT.
Tabelis olevad piirkondade RTT väärtused on arvutatud füüsikalised miinimumid, mitte tegelikult mõõdetud võrguühenduse ajad.

## 7. Isikuandmed ja piirkonna valik
Ülesandes kasutatud valikureegli järgi piiratakse isikuandmete puhul piirkonnad Euroopa Liiduga.
| Tingimus | Piirkondi valikus | Valitud piirkond |
| Isikuandmetega | 3 | Sweden Central |
| Isikuandmeteta | 5 | Sweden Central |
Mõlemal juhul valiti sama piirkond, sest see asub Tallinnale kõige lähemal.
Isikuandmete olemasolu muutis võimalike piirkondade arvu, kuid mitte lõplikku tulemust.
Tegelikus rakenduses tuleb lisaks arvestada andmekaitsenõudeid ja andmete rahvusvahelise edastamise tingimusi.

## 8. Tsoonid ja piirkonnad
| Mõiste | Mille eest kaitseb |
| Käideldavustsoon | Ühe andmekeskuse rikke eest |
| Mitme piirkonna kasutamine | Ühe piirkonna ulatusliku rikke eest |
Kolm tsooni samas piirkonnas ei tähenda täielikku katastroofitaluvust. Kui terve piirkond muutub kättesaamatuks, võivad kõik selle piirkonna tsoonid olla mõjutatud.
Katastroofitaluvuse parandamiseks tuleb kasutada mitut piirkonda ning planeerida andmete taastamine ja teenuse ümberlülitamine.

## 9. Varukoopiate asukoht
Varukoopia asukohta tuleb hinnata samade andmekaitsepõhimõtete järgi nagu põhiandmete asukohta.
Kui Piletikassa varukoopia sisaldab kasutajate nimesid, e-posti aadresse ja ostuandmeid, tuleb ka selle hoidmisel arvestada isikuandmete kaitsega.

## 10. Testimine
Käivitasin kontrollskripti:
`node materials/check-models.js`
Tulemused:
- Kohalik RTT: 0,58 ms.
- Lähim piirkond: Sweden Central.
- Minimaalne RTT lähimasse piirkonda: 4,4 ms.
- Isikuandmetega piirkondi: 3.
- Isikuandmeteta piirkondi: 5.
- Kõik kontrollitud pilvemudelid jätavad andmed ja ligipääsu kasutaja vastutusele.
**25 kontrolli OK.**

## 11. Kokkuvõte
Ülesande käigus õppisin eristama pilveteenuste mudeleid ja nende vastutuspiire. Arvutasin erinevate piirkondade minimaalse RTT ning võrdlesin seda kohaliku mõõtmise tulemusega.
Piletikassa jaoks sobib hästi PaaS-mudel. Ülesandes kasutatud piirkondade põhjal on lähim valik Sweden Central.
Kõik 25 kontrollskripti kontrolli läbiti edukalt.