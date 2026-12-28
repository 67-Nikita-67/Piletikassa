# C11 Ex1 – Paroolid ja sisselogimine
## 1. Parooli räsimine
Paroolide räsimiseks kasutasin scrypt algoritmi.
Sama parooli kaks korda räsides sain kaks erinevat räsi, sest iga kord genereeritakse uus juhuslik sool.
Räsi sisaldab algoritmi nime, töömahutegurit, muid parameetreid, soola ja räsitud väärtust.
SHA-256 ei sobi üksinda paroolide räsimiseks, sest see on liiga kiire ja võimaldab teha palju paroolikatseid lühikese aja jooksul.

## 2. Scrypt kalibreerimine

Katse tehti minu arvutis. Iga töömahuteguri puhul kasutati kolme mõõtmise mediaani.
| Töömahutegur | Aeg |
| 2^12 | 9 ms |
| 2^13 | 18 ms |
| 2^14 | 34 ms |
| 2^15 | 70 ms |
| 2^16 | 148 ms |
| 2^17 | 277 ms |

Soovitatud töömahutegur on 2^16 ehk 65536, sest selle mõõdetud aeg oli 148 ms ja jäi sihtvahemikku 100–250 ms.
Praeguses proovikoodis kasutati vaikimisi 2^15.

## 3. Scrypt ja bcrypt võrdlus

| Algoritm | Töömahutegur | Aeg |
| scrypt | 2^14 | 34 ms |
| scrypt | 2^15 | 70 ms |
| scrypt | 2^16 | 148 ms |
| scrypt | 2^17 | 277 ms |
| bcryptjs | 10 | 53 ms |
| bcryptjs | 12 | 208 ms |

Töömahuteguri suurendamisel kasvab arvutamiseks vajalik aeg.
Tabel näitab konkreetsete teostuste kiirust minu arvutis. Ainult nende aegade põhjal ei saa otsustada, kumb algoritm on turvalisem.

## 4. Ajalekke kontroll
| Meetd | Olemasolev kasutaja | Puuduv kasutaja |
| signIn | 62.97 ms | 62.93 ms |
| signInNaive | 62.61 ms | 0.0013 ms |

Õige lahenduse ajasuhe oli 1.00.
Naiivne lahendus vastas puuduva kasutaja korral peaaegu kohe. Selle põhjal oleks võimalik tuvastada, kas kasutaja on süsteemis olemas.
Õige lahendus kontrollib räsi ka siis, kui kasutajat ei ole olemas. Selleks kasutatakse FAKE_HASH väärtust.
Mõlemad lahendused annavad sama veateate: Vale e-post või parool.
Ainult ühesugusest veateatest ei piisa, kui vastamise ajad on erinevad.

## 5. Paroolinõuded
- Minimaalne pikkus on 15 märki.
- Maksimaalne pikkus on 128 märki.
- Suurtähed ja erimärgid ei ole kohustuslikud.
- Teadaolevalt lekkinud paroole ei lubata.
- Unicode tekst normaliseeritakse.

## 6. Räsi kontrollimine ja uuendamine
Räside võrdlemiseks kasutatakse timingSafeEqual funktsiooni.
Tavaline sõnevõrdlus võib tekitada ajalekke. Funktsionaalne test ei pruugi seda erinevust tuvastada, mistõttu tuleb kontrollida ka lähtekoodi.
Vana töömahuteguriga räsi töötab edasi, kuid needsRehash näitab, et seda tuleb uuendada.
Räsi saab uuendada pärast edukat sisselogimist.

## 7. Kokkuvõte
Selles ülesandes õppisin paroolide räsimist, töömahuteguri kalibreerimist, soola kasutamist ja ajalekke vältimist.
Katse näitas, et korrektse sisselogimise korral oli olemasoleva ja puuduva kasutaja vastamise aeg peaaegu identne.
Kontrollkäsk: node materials/check-password.js
Tulemus: 27 kontrolli OK.
