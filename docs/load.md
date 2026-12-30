# C16 – Andmebaas koormuse all
## 1. Indeksi katse
Lõin MySQL-is ajutise andmebaasi ja lisasin tabelisse 50 000 rida. Mõõtsin sama SQL-päringu kiirust ilma indeksita ja indeksiga.
| Omadus | Ilma indeksita | Indeksiga |
| Ridade arv tabelis | 50 000 | 50 000 |
| Päringu aeg | 5,93 ms | 0,45 ms |
| EXPLAIN type | ALL | ref |
| EXPLAIN rows | 50 000 | 1 |
| Kasutatud indeks | Puudub | idx_customer_email |
| Otsingu viis | Täisskaneering | Indeksiotsing |

Indeksiga oli päring 13,18 korda kiirem.
EXPLAIN on oluline, sest päringu aeg võib erinevatel arvutitel muutuda, aga päringuplaan näitab, kuidas andmebaas andmeid otsib.

## 2. Indeksi valik
| Olukord | Indeks vajalik |
| Väike tabel ja vähe päringuid | Ei |
| Suur tabel ja sagedased päringud | Jah |
| Veeru järgi ei filtreerita | Ei |

Indeks kiirendab otsingut, kuid vajab kettaruumi ning võib aeglustada INSERT, UPDATE ja DELETE operatsioone.

## 3. Ühenduste kogum
Käivitasin kuus päringut, millest igaüks kestis umbes 200 ms.
| Ühenduste arv | Päringute arv | Koguaeg |
| 2 | 6 | 604 ms |
| 6 | 6 | 201 ms |

Kahe ühendusega jagunesid päringud kolme gruppi. Arvutusmudeli järgi oli koguaeg 600 ms, tegelik mõõtmine andis 604 ms.
Kuue ühendusega said kõik kuus päringut töötada korraga.
Suurem ühenduste kogum ei muuda üksikut aeglast SQL-päringut kiiremaks ja võib suurendada andmebaasi koormust.

## 4. Probleemi diagnoosimine
| Ooteaeg | SQL-päringu aeg | CPU | Kitsaskoht |
| 400 ms | 20 ms | 30% | Ühenduste kogum |
| 5 ms | 300 ms | 30% | SQL-päring |
| 5 ms | 20 ms | 95% | Rakendus |

Enne optimeerimist tuleb leida tegelik kitsaskoht.

## 5. N+1 probleem
| Meetod | Päringute arv |
| JOIN | 1 |
| Tsüklis eraldi päringud | 101 |

Saja sündmuse korral võib tsüklis päringute tegemine põhjustada 101 SQL-päringut. JOIN abil saab sobival juhul andmed ühe päringuga.

## 6. Koormuskõver
Kasutasin koormuskõvera arvutusmudelit.
| Kasutajate arv | p95 |
| 10 | 45 ms |
| 25 | 52 ms |
| 50 | 61 ms |
| 100 | 190 ms |
| 200 | 940 ms |

Mudeli murdepunkt oli 100 kasutaja juures. 200 kasutaja korral oli p95 juba 940 ms.
Need väärtused pärinevad mudelist, mitte päris 200 kasutajaga koormustestist.

## 7. Koormustesti tulemuste hindamine
| p95 | Veamäär | Tulemus |
| 940 ms | 0% | SLOW |
| 120 ms | 4% | FAILING |
| 120 ms | 0% | OK |

Koormustestis tuleb kasutada erinevaid andmeid. Sama rea korduv küsimine võib näidata peamiselt vahemälu jõudlust.

## 8. Kokkuvõte
Katsetasin päris MySQL-andmebaasis indeksite kasutamist ja ühenduste kogumi mõju päringute täitmise ajale.
Piletikassa projektis kasutaksin vajalikke indekseid, väldiksin N+1 päringuid ning jälgiksin andmebaasi ja ühenduste kogumi koormust.
Pärast katset kustutati ajutine andmebaas.
Kõik 19 kontrolli läbiti edukalt.