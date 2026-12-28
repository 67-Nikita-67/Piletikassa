# C09 – Repositoorium ja CRUD
## Repositoorium
Repositoorium eraldab andmebaasi päringud rakenduse äriloogikast.
SQL-päringud asuvad failis db/repo.js. Teenus saab kasutada repositooriumi meetodeid ilma SQL-i teadmata.

## CRUD operatsioonid

| Meetod | Tegevus |
| findAll | Sündmuste nimekirja lugemine |
| readTotal | Sündmuste koguarvu leidmine |
| findById | Ühe sündmuse leidmine |
| add | Uue sündmuse lisamine |
| update | Sündmuse muutmine |
| remove | Sündmuse kustutamine |

## Andmete teisendamine

Funktsioon rowToEvent teisendab andmebaasist saadud read rakenduse objektideks.
| Andmebaasis | Rakenduses | Põhjus |
| starts_at | startsAt | JavaScripti nimetamisstiil |
| seat_count | seatCount | JavaScripti nimetamisstiil |
| price | price arvuna | Arvutuste tegemine |
| venue_name | venue.name | Seotud andmete grupeerimine |
| venue_city | venue.city | Seotud andmete grupeerimine |

MySQL DECIMAL väärtus tagastatakse sõnena. Repositoorium teisendab selle arvuks.
Sõne korral annab "24.00" + 2 tulemuseks "24.002", kuid arvude korral on tulemus 26.
Ühine teisendusfunktsioon tagab, et kõik meetodid tagastavad andmed samas formaadis.

## Otsing ja sorteerimine

Otsing, sorteerimine ja lehekülgedeks jagamine toimuvad andmebaasis.
Sorteerimiseks kasutatakse lubatud veergude nimekirja.
Muutmisel kasutatakse ainult lubatud välju. Tundmatud väljad ei jõua SQL-päringusse.

## Uue sündmuse lisamine

Katses lisati sündmus järgmiste andmetega:
- ID: 5
- Nimi: Proovikontsert (repo)
- Algusaeg: 2026-11-11 18:00:00
- Istekohti: 40
- Hind: 19,5 eurot
- Toimumiskoht: Vanemuine, Tartu

Add tagastas terve sündmuse objekti, mitte ainult ID.

## Mõõdetud tulemused
| Katse | Tulemus |
| Olematu sündmuse leidmine | null |
| Olematu sündmuse muutmine | null |
| Sama väärtusega muutmine | Objekt ID-ga 5 |
| Tundmatu välja muutmine | Hind jäi 21 eurot |
| Esimene kustutamine | true |
| Teine kustutamine | false |

Sama väärtusega muutmine ei tähenda, et sündmust ei ole olemas.
Olematu sündmuse korral saab rakendus tagastada HTTP 404. Olemasoleva sündmuse edukal muutmisel saab tagastada HTTP 200.

## Katse tulemus

Käivitasin käsu `node materials/check-repo.js`.
Kõik 32 kontrolli läbiti edukalt.
CRUD operatsioonid, andmete teisendamine, otsing ja sorteerimine töötasid õigesti.