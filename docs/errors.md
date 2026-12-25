# C06 – Ülesanne 4. Vead ja arendushügieen
## 1. Vigade klassifitseerimine

| Veaklass | HTTP staatus | Kirjeldus |
| NotFound | 404 | Kirjet ei leitud |
| InvalidInput | 422 | Vigane sisend |
| Conflict | 409 | Vastuoluline seis |
| TypeError | 500 | Serveri sisemine viga |

Käitusvead on oodatavad vead, mida rakendus oskab käsitleda.
Programmivead on ootamatud vead, mis võivad tekkida vigase koodi tõttu.
Programmivea korral kuvatakse kasutajale üldine veateade.

## 2. Development ja production

| Kontroll | Production | Development |
| NotFound stack | false | true |
| InvalidInput stack | false | true |
| Conflict stack | false | true |
| TypeError stack | false | true |

Arenduskeskkonnas kuvatakse stack trace, et programmeerija saaks vea põhjust lihtsamini leida.
Tootmiskeskkonnas stack trace kasutajale ei kuvata, sest see võib sisaldada rakenduse sisemist informatsiooni.

## 3. HeadersSent kontroll

| Parameeter | Tulemus |
| headersSent | true |
| Algne HTTP staatus | 200 |
| Ühenduse katkestamine | TypeError |

Kui vastuse päised on juba saadetud, ei saa server enam uut HTTP vastust saata.
Sellisel juhul antakse viga edasi Expressi veakäsitlejale.

## 4. Protsessi tasemel vead

| Kontroll | Exit code |
| uncaughtException | 1 |
| unhandledRejection | 1 |

Mõlemad vead logiti ja testprotsessid lõpetati veakoodiga 1.
Pärast käsitlemata viga ei pruugi protsessi seisund enam olla usaldusväärne.
Protsessi taaskäivitamise eest vastutab protsessihaldur.

## 5. Arendustööriistad

| Käsk | Eesmärk |
| npm ci | Sõltuvuste paigaldamine lukufaili järgi |
| npm test | Automaatsete kontrollide käivitamine |
| npm audit | Sõltuvuste teadaolevate turvanõrkuste kontroll |
| node --watch | Serveri automaatne taaskäivitamine |
| node --env-file | Keskkonnamuutujate laadimine |
| node --test | Sisseehitatud testimisvahend |

Node.js sisseehitatud vahendid võimaldavad vähendada vajadust selliste lisapakettide järele nagu nodemon, dotenv ja eraldi testiraamistikud.

## 6. Turvalisuse kontroll

npm ci paigaldas 87 paketti ja kontrollis 88 paketti.
npm audit tulemus: 0 vulnerabilities.
Arenduskeskkonnas käivitati server pordil 3006.
Päring /api/events/999 tagastas staatuse 404, veateate, päringu identifikaatori ja stack trace'i.

## 7. Automaatsete kontrollide tulemused

| Test | Tulemus |
| check-env.js | 29/29 |
| check-plain.js | 29/29 |
| check-app.js | 27/27 |
| Kokku | 85/85 |

Kõik kontrollid läbisid edukalt.