# Ülesanne 1 – Platvorm teenusena ja kaks SDK-d
## Tehtud töö
Käivitasin Firebase Authentication, Firestore ja Storage emulaatorid. Uurisin Firebase Client SDK ja Admin SDK erinevusi ning realiseerisin serveripoolse ligipääsukontrolli.

## Kahe SDK võrdlus
| Omadus | Client SDK | Admin SDK |
| Pakett | firebase | firebase-admin |
| Kasutamise koht | Brauser | Server |
| Identiteet | Kasutaja | Teenusekonto |
| Turvareeglid | Kehtivad | Ei kehti |
| Võti | Avalik API-võti | Salajane teenusekonto võti |
| Ligipääsukontroll | Turvareeglid | Serveripoolne kontroll |

## Dokumentide kirjutamise kontroll
| Tegevus | Tulemus |
| Client SDK, oma dokument | ALLOWED |
| Client SDK, võõras dokument | DENIED |
| Admin SDK, võõras dokument | ALLOWED |

Admin SDK ei allu Firestore turvareeglitele, mistõttu tuleb serveris kasutaja õigusi eraldi kontrollida.

## Admin SDK kaitse
Realiseerisin makeAdminGuard funktsiooni.
| Kontroll | Staatus |
| Omaniku ligipääs | 200 |
| Võõra kasutaja ligipääs | 404 |
| Administraatori ligipääs | 200 |
| Lubatud välja muutmine | 200 |
| Hinna ja seisundi muutmine | 400 |
| Võõra dokumendi muutmine | 404 |

Võõrale kasutajale tagastatakse 404, et mitte avaldada dokumendi olemasolu. Omanikul ei lubata muuta ostu hinda ega seisundit, sest need väljad peavad olema serveri kontrolli all.

## Lugemiste arv ja Spark-plaani kvoot
Arvutasin ühe kuulaja lugemiste arvu 100 dokumendi korral, kui iga dokument muutub kord minutis.
100 + 100 × 60 × 24 = 144 100 lugemist päevas.
| Näitaja | Tulemus |
| Esialgsed lugemised | 100 |
| Muutustest tulenevad lugemised | 144 000 |
| Lugemisi kokku | 144 100 |
| Spark-plaani päevane kvoot | 50 000 |
| Mahub kvoodi sisse | false |
Lugemiste arv ületab õppematerjalis toodud päevast kvooti 94 100 lugemise võrra.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-db.js`
Tulemus: 27 kontrolli OK.

## Kokkuvõte
Sain aru, kuidas Firebase platvorm teenusena töötab, mille poolest erinevad kaks SDK-d ning miks Admin SDK vajab täiendavat ligipääsukontrolli. Samuti sain aru, kuidas reaalaja kuulajad mõjutavad andmebaasi lugemiste arvu ja kasutuskulusid.