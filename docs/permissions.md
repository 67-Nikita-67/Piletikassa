# C11 Ex5 – Vahevara, rollid ja objektitasemel õigused
## 1. Autentimine ja autoriseerimine
Autentimine kontrollib, kes kasutaja on.
Autoriseerimine kontrollib, milliseid tegevusi kasutaja võib teha.
Vahevara loeb sessiooni küpsisest ning lisab päringule kasutaja andmed. Kui kasutaja ei ole sisse logitud, on req.user väärtus null.

## 2. Rollid ja õigused

| Roll | Õigused |
| guest | Puuduvad kaitstud tegevuste õigused |
| user | Sündmuste vaatamine ja piletite ostmine |
| organizer | Sündmuste loomine ja enda sündmuste muutmine |
| admin | Kõigi sündmuste muutmine ja kasutajate haldamine |

Roll määrab kasutaja õiguste kogumi. Konkreetse tegevuse lubamiseks tuleb kontrollida vastavat õigust.

## 3. HTTP vastusekoodid

| Olukord | Vastus |
| Anonüümne kasutaja proovib kaitstud tegevust | 401 |
| Sisse logitud kasutajal puudub õigus | 403 |
| Korraldaja muudab enda sündmust | Lubatud |
| Korraldaja muudab võõrast sündmust | 404 |
| Administraator muudab võõrast sündmust | Lubatud |
| Olematu objekt | 404 |

Võõra objekti korral kasutatakse 404 vastust, et mitte avaldada objekti olemasolu.

## 4. IDOR kontroll
| Katse | Lubatud | Tulemus |
| Mari muudab enda sündmust | true | owner |
| Mari muudab Jaani sündmust | false | 404 |
| Administraator muudab Jaani sündmust | true | all |

Ainult rollikontroll andis tulemuseks true.
See näitab, et korraldaja rolli kontrollimisest üksi ei piisa. Kontrollida tuleb ka konkreetse objekti omanikku.
Objekti omanik määratakse serveris usaldusväärsete andmete põhjal.

## 5. Vaikimisi keelatud marsruudid

| Meetod | Marsruut | Avalik |
| GET | /api/events/42 | true |
| DELETE | /api/events/42 | false |
| GET | /api/reports | false |

Avalike marsruutide nimekirjas on viis marsruuti.
Avalikkuse määramisel kontrollitakse nii HTTP meetodit kui ka marsruuti.
Uus marsruut, mida avalikus nimekirjas ei ole, nõuab vaikimisi autentimist.
Vajaduse korral tuleb lisaks kontrollida kasutaja õigusi.

## 6 Kasutajaliides ja turvalisus
Nuppude peitmine kasutajaliideses parandab kasutajakogemust, kuid ei taga turvalisust.
Kasutaja võib saata HTTP päringu ka ilma nähtava nuputa.
Seetõttu tuleb kõik ligipääsuotsused teha serveris.

## 7. Kokkuvõte
Selles ülesandes õppisin autentimise vahevara, rollide, õiguste ja objektitasemel ligipääsu kontrollimist.
Katse näitas, et ainult rollikontroll ei kaitse IDOR-rünnakute eest. Vajalik on kontrollida ka objekti omanikku ning kasutada vaikimisi keelatud marsruute.
Kontrollkäsk: node materials/check-permissions.js
Tulemus: 36 kontrolli OK.
