# C06 – Ülesanne 3. Express: marsruudid ja vahevara
## 1. Vahevara järjekord

1. requestId
2. logger
3. express.json
4. express.static
5. API marsruudid
6. notFound
7. errorHandler

RequestId lisab igale päringule identifikaatori.
Logger salvestab päringu meetodi, aadressi, staatuse ja töötlemise aja.
Express.json töötleb JSON-keha ja piirab selle suurust 10 kB-ni.
NotFound käsitleb tundmatuid marsruute.
ErrorHandler käsitleb päringu töötlemisel tekkinud vigu.

## 2. HTTP staatuskoodide kontroll

| Staatus | Tähendus | Olukord |
| 200 | OK | Edukas päring |
| 201 | Created | Uus ost loodi |
| 204 | No Content | Ostu kustutamine ilma vastuse kehata |
| 404 | Not Found | Sündmust ei leitud |
| 409 | Conflict | Vabu kohti ei jätku |
| 413 | Payload Too Large | Päringu keha on liiga suur |
| 422 | Unprocessable Entity | Vigased ostu andmed |

Uue ostu loomisel saadi ID 9001 ja Location päis /api/orders/9001.
Pärast liiga suure päringu tagasilükkamist vastas /api/health staatusega 200.

## 3. Tahtlikult tekitatud vead

| Muudatus | Edukad kontrollid | Ebaõnnestunud kontrollid |
| Algne kood | 27 | 0 |
| express.json eemaldatud | 19 | 8 |
| requestId eemaldatud | 25 | 2 |
| Vabade kohtade kontroll eemaldatud | 26 | 1 |

Ilma express.json vahevarata ei töödelda JSON-keha õigesti.
Ilma requestId vahevarata puudub vastuses X-Request-Id päis.
Ilma vabade kohtade kontrollita saab osta pileteid ka väljamüüdud sündmusele.
Kui /popular marsruut asub pärast /:id marsruuti, võib Express käsitleda sõna popular ID-na.
Staatuse 204 korral peab vastuse keha olema tühi.

## 4. Logimise tulemused

| Päring | Staatus | Aeg |
| GET /api/events/999 | 404 | 0.7 ms |
| POST /api/orders | 409 | 0.6 ms |
| POST /api/orders | 422 | 0.5 ms |
| POST /api/orders | 413 | 0.8 ms |
| GET /api/health | 200 | 1.1 ms |

## 5. Kontrollide tulemused

Algse koodiga läbisid kõik 27 automaatset kontrolli edukalt.