# C09 – Jõudlus, indeksid ja EXPLAIN
## 1. Lehekülgede kaupa pärimine

Katse tehti 2001 sündmusega.
| Meetod | Aeg (ms) |
| Andmete filtreerimine rakenduse mälus | 3.44 |
| Filtreerimine andmebaasis | 3.77 |
Väikese andmehulga korral oli rakenduse mälus filtreerimine natuke kiirem. Suurema andmehulga puhul on SQL-päring parem lahendus, sest kõiki andmeid ei ole vaja serverisse laadida.
Andmebaasis kasutatakse WHERE, ORDER BY, LIMIT ja OFFSET.

## 2. Kursoriga lehekülgjaotus

Kursoriga läbiti kokku 2001 rida.
Kursor koosneb kahest väärtusest: starts_at ja id.
ID kasutamine on vajalik selleks, et sama algusajaga sündmused ei jääks vahele ega korduks.
Kursoriga lehekülgjaotus sobib hästi suurte andmehulkade korral.

## 3. Indeksi kasutamine

| Tingimus | Efektiivne indeksikasutus | Type | Key | Rows |
| MONTH(starts_at) = 3 | Ei | index | ix_event_starts_at | 2001 |
| Märtsi vahemik | Jah | range | ix_event_starts_at | 167 |
| YEAR(starts_at) = 2026 | Ei | index | ix_event_starts_at | 2001 |
| starts_at > juuni | Jah | range | ix_event_starts_at | 1166 |
| starts_at = kuupäev | Jah | ref | ix_event_starts_at | 167 |

MONTH ja YEAR funktsioonid ei võimalda selles katses indeksist efektiivselt sobivat vahemikku otsida.
Märtsi kuupäevavahemiku korral vähenes hinnanguline kontrollitavate ridade arv 2001-lt 167-le ehk umbes 12 korda.
Seetõttu on parem kasutada kuupäevade vahemikku.

## 4. EXPLAIN

| Päring | Type | Key | Rows | Extra | Tulemus |
| LIKE | index | uq_event | 2001 | Using where; Using index | Ei |
| starts_at | range | ix_event_starts_at | 1166 | Using where; Using index | Jah |
| price | ALL | puudub | 2001 | Using filesort | Ei |
| YEAR | index | ix_event_starts_at | 2001 | Using where; Using index | Ei |

EXPLAIN näitab, kuidas MySQL plaanib päringut täita.
- ALL tähendab kogu tabeli läbivaatamist.
- index tähendab kogu indeksi läbivaatamist.
- range tähendab indeksist kindla vahemiku otsimist.
- ref tähendab indeksist kindla väärtuse otsimist.
- Using filesort tähendab täiendavat sorteerimist.

Rows näitab MySQL-i hinnangut kontrollitavate ridade arvule.
Indeksi olemasolu ei tähenda alati, et päring on kiire.

## 5. Koondpäring

| Näitaja | Tulemus |
| Sündmuste arv | 2001 |
| Tulevased sündmused | 0 |
| Möödunud sündmused | 2001 |
| Kohtade arv | 401012 |
| Keskmine hind | 54.134933 |

Kõik katses kasutatud sündmused olid päringu tegemise ajal minevikus.

## 6. Päringute kiiruse võrdlus

| Meetod | Aeg (ms) |
| Üks koondpäring | 1.15 |
| Kolm eraldi päringut | 1.97 |

Üks koondpäring oli katses umbes 1.7 korda kiirem, kuigi see arvutas rohkem näitajaid.
Koondpäring vähendab andmebaasi poole tehtavate päringute arvu.

## 7. Kokkuvõte

Selles ülesandes õppisin kasutama SQL-põhist lehekülgjaotust, kursorit, indekseid, EXPLAIN käsku ja koondpäringuid.
Sobivad indeksid ja õigesti kirjutatud SQL-päringud aitavad vähendada andmebaasi koormust.
Kontrollkäsk: node materials/check-performance.js
Tulemus: 29 kontrolli OK.
