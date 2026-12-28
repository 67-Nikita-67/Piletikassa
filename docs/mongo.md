# C10 Ex2 – MongoDB: ühendus, skeem ja päringud
## 1. Ühendus andmebaasiga
MongoDB töötab Dockeris.
- Andmebaas: piletikassa_c10
- Port: 27019
- Replica Set: rs0
- Ühenduse kontroll: 18 kontrolli OK

## 2. Indeksid

| Indeks | Eesmärk |
| _id_ | Dokumendi leidmine ID järgi |
| name_1 | Sündmuse otsimine nime järgi |
| startsAt_1_id_1 | Sortimine ja lehekülgede jaotus |
| venue.city_1_startsAt_1 | Linna järgi filtreerimine ja sortimine |

Kokku on neli indeksit, millest kolm lisasin ise.

## 3. Skeemi valideerimine

| Katse | Tulemus |
| Korrektne dokument | PASSED |
| Puuduv kohustuslik väli | VALIDATION_ERROR |
| Vale kuupäeva tüüp | VALIDATION_ERROR |
| Negatiivne hind | VALIDATION_ERROR |
| Kohtade arv on null | VALIDATION_ERROR |
| Vigane saali objekt | VALIDATION_ERROR |
| Tundmatu lisaväli | PASSED |

MongoDB kasutab dokumentide kontrollimiseks $jsonSchema skeemi.
Valideerimise tase on strict ja tegevus error.
Tundmatu lisaväli on lubatud, sest skeem ei keela täiendavaid välju.
Erinevalt ainult rakenduses tehtavast valideerimisest kontrollib MongoDB skeemi ka otse andmebaasi kirjutamisel.

## 4. Regex ja EXPLAIN

Katse tehti 2000 sündmusega.
| Otsing | Etapid | Vaadatud kirjed | Tagastatud | Suhe | Aeg |
| Ankurdatud | FETCH, IXSCAN | 201 | 100 | 2.01 | 3 ms |
| Ankurdamata | FETCH, IXSCAN | 2100 | 100 | 21 | 3 ms |

Mõlemad päringud kasutasid indeksit ja tagastasid 100 dokumenti.
Ankurdatud otsing vaatas umbes 10,45 korda vähem kirjeid.
Mõlema päringu mõõdetud aeg oli 3 ms. Sellest hoolimata oli ankurdatud otsing vaadatud kirjete arvu järgi efektiivsem.
Ainult IXSCAN olemasolu ei näita, et päring on optimaalne.

## 5. Päringute turvalisus

Kasutaja sisendit kontrollitakse safeEquals funktsiooniga.
Objekte, mis sisaldavad MongoDB operaatoreid, ei lubata otse filtrisse.
Regulaaravaldiste erimärgid põgenetakse, et kasutaja sisend ei muudaks otsingu tähendust.

## 6. Päringuplaani hindamine

Päringu hindamisel kasutatakse executionStats andmeid.
Suhe arvutatakse vaadatud indeksivõtmete ja dokumentide summa jagamisel tagastatud dokumentide arvuga.
Kui executionStats puudub, ei saa päringu efektiivsust usaldusväärselt hinnata.

## 7. Kokkuvõte

Selles ülesandes õppisin MongoDB ühenduse loomist, skeemi valideerimist, indeksite kasutamist ja päringuplaanide analüüsimist.
Kontrollkäsk: node materials/check-mongo.js
Tulemus: 39 kontrolli OK.
