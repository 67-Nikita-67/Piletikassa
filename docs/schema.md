# C09 – Andmeskeem ja migratsioonid
## Andmebaas
Kasutasin MySQL 8.4 andmebaasi Dockeris.
Andmebaasi nimi on piletikassa_c09 ja ühenduse port on 3309.
Node.js ühendub andmebaasiga mysql2 teegi kaudu.

## Andmeskeem

| Tabel | Otstarve |
| user | Kasutajad ja korraldajad |
| venue | Sündmuste toimumiskohad |
| event | Sündmused |
| seat | Istekohad |
| orders | Tellimused |
| ticket | Piletid |
| hold | Ajutised broneeringud |
| schema_version | Migratsioonide versioonid |

## Migratsioonid

Esimene migratsioon loob põhilised tabelid ja nende seosed.
Teine migratsioon lisab ajutiste broneeringute tabeli.

| Käivitamine | Enne | Pärast | Täidetud migratsioonid |
| Esimene | 0 | 2 | 1, 2 |
| Teine | 2 | 2 | Puuduvad |

Teisel käivitamisel migratsioone uuesti ei täidetud, sest nende versioonid olid juba salvestatud.
Kui olemasolevat migratsiooni muuta, ei käivitata seda vanas andmebaasis automaatselt uuesti. Seetõttu tuleb muudatuste jaoks luua uus migratsioon.

## Algandmete lisamine

| Katse | Kasutajad | Toimumiskohad | Sündmused | Istekohad |
| Esimene seed | 1 | 1 | 1 | 12 |
| Teine seed | 1 | 1 | 1 | 12 |
| Kolmanda rea kustutamine | 1 | 1 | 1 | 8 |
| Taastamine | 1 | 1 | 1 | 12 |

Korduv seed ei tekitanud duplikaate ja taastas puuduvad istekohad.

## Andmebaasi piirangud

| Katse | Veakood |
| Korduv e-posti aadress | ER_DUP_ENTRY |
| Olematu toimumiskoht | ER_NO_REFERENCED_ROW_2 |
| Null istekohta | ER_CHECK_CONSTRAINT_VIOLATED |
| Negatiivne hind | ER_CHECK_CONSTRAINT_VIOLATED |
| Sama koha korduv müük | ER_DUP_ENTRY |
| Seotud kasutaja kustutamine | ER_ROW_IS_REFERENCED_2 |
| Müüdud istekoha kustutamine | ER_ROW_IS_REFERENCED_2 |

Kõik kontrollitud vigased tegevused peatati andmebaasi piirangute abil.

## Võõrvõtmed

| Tabel ja veerg | Viidatud tabel | ON DELETE |
| event.organizer_id | user | RESTRICT |
| event.venue_id | venue | RESTRICT |
| hold.seat_id | seat | CASCADE |
| hold.user_id | user | RESTRICT |
| orders.user_id | user | RESTRICT |
| seat.event_id | event | CASCADE |
| ticket.order_id | orders | CASCADE |
| ticket.seat_id | seat | RESTRICT |

CASCADE kustutab seotud kirjed automaatselt.
RESTRICT takistab kirje kustutamist, kui sellega on seotud teised kirjed.
Pärast tellimuse kustutamist jäi alles 0 piletit.
Pärast sündmuse kustutamist jäi alles 0 istekohta. Seejärel taastati andmed tehingu tagasipööramisega.
Kasutaja ja müüdud istekoha kustutamine ebaõnnestus, nagu oli oodatud.

## Katse tulemus

Käivitasin käsu `node materials/check-migrations.js`.
Kõik 23 kontrolli läbiti edukalt.
Migratsioonid ja algandmete lisamine on korratavad ning andmebaasi piirangud takistavad vigaste andmete salvestamist.