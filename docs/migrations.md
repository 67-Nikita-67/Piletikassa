# C15 – Migratsioonid ja tagasipööramine
## 1. Migratsioonide kordamine
Kontrollisin migratsioonide käivitamist MySQL andmebaasis.
| Käivitus | Rakendatud | Vahele jäetud |
| Esimene | 2 | 0 |
| Teine | 0 | 2 |

Teisel käivitamisel ei rakendatud samu migratsioone uuesti. Migratsioonide versioonid olid salvestatud tabelisse schema_version.

## 2. Vana ja uue koodi ühilduvus
| Kontroll | Tulemus |
| Vana kood | WORKS |
| Uus kood | WORKS |
| Pärast veeru ümbernimetamist | ER_BAD_FIELD_ERROR |

Uue veeru lisamisel töötasid vana ja uus kood koos. Olemasoleva veeru ümbernimetamisel tekkis vanas koodis viga.

## 3. Tagasipööramine
| Omadus | Tulemus |
| Telefoninumber enne tagasipööramist | 5123456 |
| Telefoninumber pärast migratsiooni uuesti rakendamist | null |
| Klientide arv | 1 |
| Versioon pärast tagasipööramist | 1 |
| Uuesti rakendatud migratsioonid | 1 |
Tagasipööramine töötas, kuid telefoninumber kadus. See näitab, et andmebaasi struktuuri saab taastada, aga kustutatud andmed ei pruugi taastuda.

## 4. Muudatuste ohutus
| Muudatus | Ohutu katse mudelis |
| NULL-väärtusega veeru lisamine | Jah |
| NOT NULL veeru lisamine | Ei |
| Veeru kustutamine | Ei |
| Veeru ümbernimetamine | Ei |
| Tabeli kustutamine | Ei |
| Uue tabeli loomine | Jah |

Muudatuste tegelik ohutus sõltub ka andmebaasi suurusest, olemasolevatest andmetest ja rakenduse koodist.

## 5. Expand-contract meetod
Andmebaasi muutmiseks ilma vana koodi lõhkumata saab kasutada järgmisi samme:
1. Lisada uus veerg, mis lubab NULL-väärtust.
2. Juurutada kood, mis toetab vana ja uut struktuuri.
3. Täita uus veerg andmetega ja võtta see kasutusele.
4. Eemaldada vana veerg pärast vana koodi eemaldamist.

## 6. Juurutamise järjekord
| Etapp | Tegevus |
| 1 | Expand migration |
| 2 | Uue koodi juurutamine |
| 3 | Vana koodi eemaldamine |
| 4 | Contract migration |

Piletikassa projektis kasutaksin seda meetodit, et andmebaasi uuendamisel piletite ostmine ei katkeks.
Enne andmete kustutamist või suuremaid muudatusi teeksin varukoopia.

## 7. Kokkuvõte
Katse toimus olemasolevas MySQL-konteineris eraldi ajutises andmebaasis. Pärast katset kustutati ajutine andmebaas. Projekti olemasolevat andmebaasi ei kasutatud migratsioonide katsetamiseks.

Kõik 13 kontrolli läbiti edukalt.