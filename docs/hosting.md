# Ülesanne 4 – Hoidla ja majutus
## Tehtud töö
Realiseerisin Firebase Storage turvareeglid, failide üleslaadimise, turvaliste failiteede genereerimise ning vahemälu seadistamise. Uurisin ka Firebase Hosting võimalusi.

## Hoidla turvareeglid
| Kontroll | Tulemus |
| Korraldaja laadib oma sündmuse pildi | ALLOWED |
| Teise sündmuse korraldaja | DENIED |
| 3 MB suurune fail | DENIED |
| HTML-fail | DENIED |
| Oma sündmuse pilt | ALLOWED |
| Võõra pildi kustutamine | DENIED |
| Oma pildi kustutamine | ALLOWED |
| Oma kausta üleslaadimine | ALLOWED |
| Võõrasse kausta üleslaadimine | DENIED |
| Tundmatu failitee | DENIED |
| Puuduv sisutüüp | DENIED |

Kõik 11 hoidla turvareeglite katset vastasid oodatud tulemustele.
Korraldaja õigusi kontrollitakse Firestore sündmuse dokumendi põhjal. Pildi suurus ja määratud sisutüüp kontrollitakse enne üleslaadimise lubamist.

## Turvaline failitee
Kontrollisin failinime genereerimist.
- Algne failinimi: ../../demo.png
- Genereeritud failitee: users/other/abc123.png

Kasutaja antud algset failinime ei kasutata otse failiteena. See salvestatakse metaandmetesse.

## Allalaadimislinkide võrdlus
| Omadus | getDownloadURL | Allkirjastatud URL |
| Loomine | Firebase SDK | Server |
| Ligipääs | Märgiga link | Allkirjastatud link |
| Aegumine | Ei aegu automaatselt | Määratud ajal |
| Avalik pilt | Sobib | Sobib |
| Privaatne pilet | Ei ole eelistatud | Sobib ajutiseks ligipääsuks |
| Kehtivuse lõpetamine | Märgi tühistamine | Tähtaja möödumine |

Allalaadimislingi kontroll ilma sisselogimiseta tagastas HTTP staatuse 200. See näitab, et ligipääsumärki sisaldavat linki tuleb privaatsete failide puhul kaitsta.

## Cache-Control
| Fail | Vahemälu seadistus |
| app.a1b2c3d4.js | public, max-age=31536000, immutable |
| index.html | no-cache |
| logo.png | public, max-age=3600 |

Räsiga failidele määratakse pikk vahemälu aeg, HTML-failidele aga no-cache.

## Firebase Hosting
Uurisin Firebase Hosting võimalusi:
- HTTPS
- CDN
- Staatiliste failide majutamine
- Versioonide haldamine

Firebase Hosting ei asenda iseseisvalt püsivat Node.js või WebSocket serverit. Admin SDK privaatseid võtmeid ei tohi panna brauserisse.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-storage.js`
Tulemus: 26 kontrolli OK.

## Kokkuvõte
Sain aru, kuidas Firebase Storage kaitseb faile turvareeglite abil, miks kasutaja sisestatud failinime ei tohi otse kasutada ja kuidas erinevad allalaadimislingid ning vahemälu seadistused töötavad. Kontroll viidi läbi kohalikus emulaatoris ilma pilve juurutamiseta.