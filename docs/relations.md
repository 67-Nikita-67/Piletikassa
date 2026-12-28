# C09 – Seotud andmed ja N+1
## Seotud andmete pärimine
Võrdlesin kolme strateegiat: N+1 päringut, JOIN-päringut ja kahte eraldi päringut.

## Mõõtmine 11 sündmusega

| Strateegia | Päringuid | Ridu | Aeg |
| N+1 | 12 | 11 | 6,40 ms |
| JOIN | 1 | 11 | 1,57 ms |
| Kaks päringut | 2 | 11 | 1,71 ms |

N+1 oli JOIN-ist 4,1 korda aeglasem.

## Mõõtmine 101 sündmusega

| Strateegia | Päringuid | Ridu | Aeg |
| N+1 | 102 | 101 | 46,13 ms |
| JOIN | 1 | 101 | 1,58 ms |
| Kaks päringut | 2 | 101 | 2,37 ms |

N+1 oli JOIN-ist 29,2 korda aeglasem.

## Mõõtmine 2001 sündmusega

| Strateegia | Päringuid | Ridu | Aeg |
| N+1 | 2002 | 2001 | 882,64 ms |
| JOIN | 1 | 2001 | 5,36 ms |
| Kaks päringut | 2 | 2001 | 7,41 ms |

N+1 oli JOIN-ist 164,6 korda aeglasem.

## Tulemuste võrdlus

| Sündmuste arv | Mitu korda N+1 aeglasem kui JOIN |
| 11 | 4,1 |
| 101 | 29,2 |
| 2001 | 164,6 |

Kõik kolm strateegiat tagastasid samad andmed.
Sündmuste arvu suurenemisel kasvab N+1 meetodi päringute arv. JOIN ja kahe päringu meetodi päringute arv jääb samaks.

## LEFT JOIN ja INNER JOIN

| Sündmuste arv | LEFT JOIN | INNER JOIN |
| 11 | 11 | 1 |
| 101 | 101 | 1 |
| 2001 | 2001 | 1 |

LEFT JOIN säilitab ka sündmused, millel ei ole seotud istekohti.
INNER JOIN tagastab ainult sündmused, millel on seotud kirjed.
Piletikassas tuleb kasutada LEFT JOIN-i, kui soovitakse säilitada kõik sündmused.

## Andmete paisumine

Kasutajal oli kolm tellimust ja kaks sündmust.
| Näitaja | Tulemus |
| COUNT(*) | 6 |
| COUNT(DISTINCT orders) | 3 |
| COUNT(DISTINCT events) | 2 |

Seotud tabelite ühendamisel tekkis 3 x 2 = 6 rida.
COUNT(DISTINCT) võimaldab lugeda unikaalseid kirjeid ja vältida korduvat loendamist.
Pärast sündmuste kustutamist oli tulemus:
- counted: 3
- orders: 3
- events: 0

LEFT JOIN säilitas kolm tellimust ka sündmuste puudumisel.

## Strateegia valik

JOIN sobib üks-ühele seoste ja koondandmete pärimiseks.
Kaks eraldi päringut sobivad olukorras, kus ühe kirjega on seotud palju alamkirjeid ja JOIN tekitaks palju korduvaid andmeid.
N+1 strateegiat tuleks nimekirjade pärimisel vältida, sest päringute arv kasvab koos andmete arvuga.

## Katse tulemus

Tegin kolm mõõtmist 10, 100 ja 2000 ajutise sündmusega. Koos olemasoleva sündmusega oli ridade arv 11, 101 ja 2001.
Kõigis kolmes katses läbiti edukalt kõik 16 kontrolli.
Kõige kiirem strateegia oli JOIN. Ajutised katseandmed eemaldati pärast kontrollimist.