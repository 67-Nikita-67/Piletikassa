# Ülesanne 6 – Testimine ja koodikvaliteet
## Tehtud töö
Uurisin erinevaid testimise liike, genereerisin testijuhte, kontrollisin testide võimet leida defekte ning lisasin JavaScripti tüübikontrolli.

## Testimise kihid
| Testimise liik | Eesmärk | Maksumus |
| Unit | Üksikute funktsioonide kontrollimine | Väike |
| Integration | Rakenduse osade koostöö kontrollimine | Keskmine |
| Manual | Kasutaja tegeliku kogemuse kontrollimine | Suur |

Sain aru, et koodi läbimine testi ajal ei tähenda automaatselt selle korrektsuse kontrollimist.

## Testijuhtude genereerimine
Kontrollisin funktsiooni checkSeats kuue testijuhuga.
- Tavaline väärtus.
- Vale andmetüüp.
- Minimaalne lubatud väärtus.
- Minimaalsest väiksem väärtus.
- Maksimaalne lubatud väärtus.
- Maksimaalsest suurem väärtus.
Kõik testijuhud andsid oodatud tulemused.

## Defekti süstimine
| Test | Tulemus |
| Hea test | true |
| Nõrk test | false |
| Enne defekti süstimist vigane test | false |
Hea test tuvastas lisatud defekti, kuid nõrk test ei tuvastanud seda.

## Koodikvaliteedi tööriistad
- ormatter – koodi välimus ja vormistus.
- Linter – võimalike vigade ja halbade mustrite tuvastamine.
- TypeScript – andmetüüpide kontrollimine.

## Isikuandmete vajadus
Kontrollisin, kas andmete kogumine on määratud eesmärgi jaoks vajalik. Isikukoodi kogumine statistika või võimaliku tulevase vajaduse jaoks ei olnud testis põhjendatud.

## äilitustähtajad
Õppeülesandes määrasin järgmised säilitustähtajad.
| Andmed | Säilitustähtaeg |
| Ostu kirje | 7 aastat |
| Sessioonilogi | 90 päeva |
| Veebiserveri logi | 30 päeva |
| Turvaintsidendi logi | 1 aasta |
| Parooli taastamise märk | 10 minutit |

Aegunud kirjete kontrollimisel tuvastati kaks aegunud kirjet: a ja c.

## TypeScripti kontroll
Paigaldasin TypeScripti ja Node.js-i tüübid. Lisasin jsconfig.json konfiguratsioonifaili.
Esimesel kontrollimisel leiti 64 viga. Parandasin muutuja tüübi failis csrf.js ning muutsin konfiguratsiooni nii, et kontroll hõlmaks C12 mooduleid ilma kolmandate osapoolte JavaScripti failide kontrollimiseta.
Käivitasin käsu `npx.cmd tsc -p jsconfig.json`.
Tulemus: 0 viga. Exit code: 0.

## Testimise tulemus
Funktsionaalne testimine: 33 kontrolli OK.
Tüübikontroll: 0 viga.

## Kokkuvõte
Sain aru, miks on oluline kontrollida piirväärtusi, vigaseid sisendandmeid ja testide tegelikku võimet leida vigu. TypeScript aitas tuvastada andmetüüpidega seotud probleeme.