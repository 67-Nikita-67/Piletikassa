# C09 – Tehing ja võidujooks
## Samaaegsed ostud

Katses proovis 100 ostjat korraga osta ühte vaba istekohta.
Võrdlesin kolme ostu realiseerimise varianti.

| Meetod | Müüdud pileteid | Õnnestus | Keeldus | Erindeid |
| buyWRONG koos UNIQUE piiranguga | 1 | 1 | 0 | 99 |
| buyWRONG ilma UNIQUE piiranguta | 100 | 100 | 0 | 0 |
| buy koos FOR UPDATE lukuga | 1 | 1 | 99 | 0 |

Ilma UNIQUE piiranguta müüdi sama istekoht 100 korda.
UNIQUE piirang takistas topeltmüüki, kuid 99 ostjat said andmebaasi erindi.
Õige tehinguga müüdi ainult üks pilet ja ülejäänud 99 ostjat said korrektse keeldumise.

## Tehingu kasutamine

Ost toimub ühe tehinguna:
1. BEGIN – tehingu alustamine.
2. SELECT FOR UPDATE – istekoha lukustamine.
3. Kontrollitakse, kas koht on vaba.
4. Luuakse tellimus ja pilet.
5. COMMIT – muudatuste kinnitamine.

Vea korral kasutatakse ROLLBACK-i.
Andmebaasi ühendus vabastatakse finally plokis.
Mitme istekoha ostmisel kehtib põhimõte kõik või mitte midagi.

## Indeks ja lukustamine

UNIQUE indeksi eemaldamisel sain vea ER_DROP_INDEX_FK, sest indeksit kasutas võõrvõti.
Katse jaoks lisati ajutine indeks. Pärast katset taastati UNIQUE piirang.
Lukusatud istekoha kontrollimisel sain vea ER_LOCK_NOWAIT.
See kinnitas, et FOR UPDATE lukustas istekoha.

## Andmebaasi vigade teisendamine

| MySQL veakood | HTTP staatus | Korduskatse |
| ER_DUP_ENTRY | 409 | Ei |
| ER_NO_REFERENCED_ROW_2 | 422 | Ei |
| ER_ROW_IS_REFERENCED_2 | 409 | Ei |
| ER_CHECK_CONSTRAINT_VIOLATED | 422 | Ei |
| ER_DATA_TOO_LONG | 422 | Ei |
| ER_LOCK_DEADLOCK | 409 | Jah |
| ER_LOCK_WAIT_TIMEOUT | 409 | Jah |

Funktsioon translateError teisendab andmebaasi vead rakendusele sobivateks HTTP staatuskoodideks.
Liiga pika väärtuse salvestamisel sain ER_DATA_TOO_LONG ja HTTP staatuseks määrati 422.
Duplikaadi korral ei ole mõtet päringut korrata, sest sama istekoht on juba müüdud.

## Ummikseisud

Istekohad lukustatakse alati ID kasvavas järjekorras.
Vastassuunas ostude katse tulemused:

| Näitaja | Tulemus |
| Müüdud kohti | 30 |
| Erindeid | 0 |
| Ummikseise | 0 |

Eraldi ummikseisu katses korrati ebaõnnestunud tehingut ja ost õnnestus.
Ummikseisu korral korratakse tervet tehingut, mitte ainult viimast SQL-päringut.

## Luku ootamine

Esimene tehing hoidis lukku 300 ms.
Teine ostja ootas kokku 308 ms.
MySQL innodb_lock_wait_timeout väärtus oli 50 sekundit.
Seetõttu tuleb tehingud hoida võimalikult lühikesed. HTTP-päringud, e-kirjade saatmine ja makseteenuse vastuse ootamine peavad toimuma väljaspool andmebaasi tehingut.

## Katse tulemus

Käivitasin käsu `node materials/check-transaction.js`.
Kõik 35 kontrolli läbiti edukalt.
FOR UPDATE, UNIQUE piirang ja tehingud takistasid sama istekoha korduvat müüki.