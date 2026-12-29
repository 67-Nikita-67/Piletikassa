# C14 Ex3 – Majutus ja andmebaas pilves
## 1. Eesmärk
Ülesande eesmärk oli uurida Azure App Service'i seadistamist, juurutamise pesasid, andmebaasi tulemüüri ning andmete varundamist ja taastamist.

## 2. Andmebaasi keskkond
Kautasin varasemas C09 ülesandes loodud MySQL-i konteinerit.
| Parameeter | Väärtus |
| Andmebaas | piletikassa_c09 |
| Docker-konteiner | piletikassa-c09-mysql |
| MySQL versioon | 8.4 |
| Kohalik port | 3309 |

Olemasoleva konteineri kasutamine võimaldas jätkata tööd varasemate ülesannete andmetega.

## 3. Rakenduse seadistamine
Kontrollisin rakenduse seadete lugemist.
| Seade | Väärtus |
| DB_HOST | localhost |
| DB_NAME | piletikassa_c09 |

Seejärel kontrollisin olukorda, kus kohustuslik seade DB_PASSWORD puudus.
Programm tagastas veateate:
`Puduvad seaded: DB_PASSWORD – käivitus katkeb`
See näitab, et puuduv seadistus tuvastatakse kohe, mitte alles kasutaja päringu ajal.
Pilvekeskkonnas saab rakenduse seadeid hoida keskkonnamuutujates. Salajaste väärtuste hoidmiseks sobib Azure Key Vault.

## 4. Juurutamise pesad
Azure App Service'i juurutamise pesad võimaldavad uut rakenduse versiooni enne tootmiskeskkonda viimist testida.
Kohalikus mudelis kasutasin kahte pesa:
- production – tootmiskeskkond
- staging – testkeskkond

### Kleepuvate seadetega
| Seade | Enne | Pärast |
| VERSION | v1 | v2 |

Muutus ainult üks seade.

### Ilma kleepuvate seadeteta
| Seade | Enne | Pärast |
| VERSION | v1 | v2 |
| DB_HOST | prod.mysql | test.mysql |
| DB_NAME | piletikassa | piletikassa_test |
| ENVIRONMENT | prod | test |

Ilma kleepuvate seadeteta oleks muutunud neli seadet ning tootmiskeskkond oleks hakanud kasutama testandmebaasi.

## 5. Tulemus pärast pesade vahetamist
| Seade | Väärtus |
| VERSION | v2 |
| DB_HOST | prod.mysql |
| DB_NAME | piletikassa |
| ENVIRONMENT | prod |

Rakenduse versioon muutus, kuid tootmiskeskkonna andmebaasi seaded jäid samaks.
Kleepuvad seaded on vajalikud selleks, et uus rakenduse versioon ei hakkaks pärast pesade vahetust kasutama vale andmebaasi.
Vana versiooni taastamiseks saab pesad uuesti vahetada.
Pesade vahetamist kontrollisin kohalikus JavaScripti mudelis, mitte päris Azure App Service'is.

## 6. Andmebaasi tulemüür
Kontrollisin kitsast ja kõiki IP-aadresse lubavat reeglistikku.
| IP-aadress | Reegel | Lubatud |
| 90.190.10.42 | office | Jah |
| 185.20.7.9 | Kitsas reeglistik | Ei |
| 185.20.7.9 | all | Jah |

Sama võõras IP-aadress oli kitsa reeglistikuga keelatud, kuid kõiki aadresse lubava reegliga lubatud.

### Tulemüüri reeglite võrdlus
| Reegel | Tegelik tähendus |
| Üks IP-aadress | Lubab ühe kindla aadressi |
| Kontori IP-vahemik | Lubab määratud aadressivahemiku |
| Rakenduse IP-aadress | Lubab määratud rakenduse aadressi |
| Kõik IP-aadressid | Lubab ühendusi kõikjalt |
| Azure'i teenuste lubamine | Võib lubada ka teiste Azure'i klientide ühendusi |
| Privaatne otspunkt | Võimaldab ühendust privaatse võrgu kaudu |

Turvalisem lahendus on piirata ligipääsu vajalike aadressidega või kasutada privaatset otspunkti ja keelata avalik ligipääs.
Tulemüüri reegleid kontrollisin kohalikus mudelis.

## 7. Andmete varundamine ja taastamine
Tegin olemasolevast MySQL-i andmebaasist varukoopia ja taastasin selle uude ajutisse andmebaasi.
| Näitaja | Mõõdetud tulemus |
| Algne andmebaas | piletikassa_c09 |
| Taastatud andmebaas | piletikassa_restore_8f1fca48cc |
| Varukoopia suurus | 8 kB |
| Varukoopia loomise aeg | 109 ms |
| Taastamise aeg | 297 ms |
| Ridu originaalis enne taastamist | 12 |
| Ridu taastatud andmebaasis | 12 |
| Ridu originaalis pärast taastamist | 12 |

Originaalis ja taastatud andmebaasis oli sama arv ridu.
Algse andmebaasi ridade arv jäi pärast taastamist muutumatuks.
Pärast kontrollimist kustutati ajutine taastatud andmebaas.
Katse tehti päris MySQL-i andmebaasiga kohalikus Docker-konteineris.

## 8. Miks taastatakse uude andmebaasi?
Uude andmebaasi taastamine võimaldab taastatud andmeid kontrollida ilma olemasolevaid andmeid üle kirjutamata.
Azure Database for MySQL-i taastamise põhimõte on sarnane: taastamine loob uue serveri, mida saab enne kasutuselevõttu kontrollida.
Minu katses loodi uus andmebaas samas kohalikus MySQL-i konteineris, mitte eraldi Azure'i server.

## 9. Testimine
Käivitasin kontrollskripti:
`node materials/check-hosting.js piletikassa_c09`
Tulemused:
- Kohustuslike seadete kontroll töötas.
- Kleepuvad seaded jäid õigesse keskkonda.
- Rakenduse versioon muutus v1-lt v2-le.
- Kitsas tulemüür blokeeris võõra IP-aadressi.
- Varukoopia loomine võttis 109 ms.
- Taastamine võttis 297 ms.
- Originaalis ja taastatud andmebaasis oli 12 rida.
- Ajutine andmebaas kustutati.
**15 kontrolli OK.**

## 10. Kokkuvõte
Ülesande käigus õppisin rakenduse seadete kontrollimist, juurutamise pesade kasutamist, IP-aadresside põhist ligipääsu kontrollimist ning andmebaasi varundamist ja taastamist.
Kõige olulisem praktiline tulemus oli see, et sain taastada olemasoleva MySQL-i andmebaasi uude andmebaasi ilma originaali üle kirjutamata.
Kõik 15 automaatset kontrolli läbiti edukalt.