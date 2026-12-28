# C10 Ex3 – Koondamiskonveier
## 1. Linnade koond
Katse tehti 2000 sündmusega.

| Linn | Sündmuste arv | Kohtade arv | Keskmine hind |
| Pärnu | 500 | 6000 | 53.66 |
| Tallinn | 500 | 6000 | 54.64 |
| Tartu | 500 | 6000 | 53.64 |
| Viljandi | 500 | 6000 | 54.66 |
| Kokku | 2000 | 24000 | |

Koondamiskonveieris kasutatakse etappe $match, $group, $sort ja $project.

## 2. Konveieri etappide järjekord
| Konveier | Aeg (ms) | Vaadatud dokumente | Indeksivõtmeid |
| $group enne $match | 3 | 2000 | 0 |
| $match enne $group | 2 | 0 | 500 |

Mõlemad variandid tagastasid sama tulemuse.
Kui $match on esimene, saab MongoDB kasutada indeksit enne andmete rühmitamist.
Halb variant vaatas läbi kõik 2000 dokumenti. Hea variant kasutas 500 indeksivõtit ega pidanud dokumente eraldi lugema.

## 3. $lookup

Katse tehti 2000 sündmuse ja 200 piletiga.
| Meetod | Strateegia | Sündmusi | Müüdud pileteid | Aeg (ms) |
| Ilma indeksita | HashJoin | 2000 | 200 | 29 |
| Indeksiga | IndexedLoopJoin | 2000 | 200 | 32 |

Mõlemad meetodid tagastasid sama tulemuse.
Ilma indeksita kasutas MongoDB HashJoin strateegiat. Indeksi lisamisel kasutas MongoDB IndexedLoopJoin strateegiat.
Selles katses oli indeksita päring 3 ms kiirem. Indeksi olemasolu ei tähenda alati kiiremat päringut, sest tulemus sõltub andmehulgast ja päringuplaanist.
$lookup ei tekita N+1 probleemi rakenduse tasemel, sest ühendamine toimub andmebaasis ühe koondamispäringu kaudu.


## 4. Konveier või loendur

| Olukord | Lahendus |
| Igapäevane aruanne | pipeline |
| Linnade keskmine piletihind | pipeline |
| Harva vajalik müügistatistika | pipeline |
| Sagedasti loetav müüdud kohtade arv | counter in document |
| Reaalajas vajalik vabade kohtade arv | counter in document |

Loendurit tuleb uuendada koos seotud andmetega, et tulemus oleks korrektne.

## 5. Kursor ja piirangud
| Näitaja | Tulemus |
| Dokumendi suuruse piir | 16777216 B ehk 16 MiB |
| Etapi mälupiir | 104857600 B ehk 100 MiB |
| Tulemuse lugemine | cursor |
| Voona loetud dokumente | 2000 |

Kursor võimaldab dokumente lugeda ükshaaval, ilma et kogu tulemus peaks korraga mälus olema.
toArray() laadib kogu tulemuse mällu. Suure andmehulga korral võib see tekitada mäluprobleeme.

## 6. Kokkuvõte
Selles ülesandes õppisin kasutama MongoDB koondamiskonveierit, ühendama kollektsioone $lookup abil ning lugema andmeid kursori kaudu.
Katse näitas, et konveieri etappide järjekord mõjutab päringu efektiivsust.
Kontrollkäsk: node materials/check-pipeline.js
Tulemus: 21 kontrolli OK.
