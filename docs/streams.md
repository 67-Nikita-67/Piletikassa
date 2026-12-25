# C06 – Ülesanne 5. Vood ja tagasisurve
## 1. Suure faili loomine

Testimiseks loodi CSV-fail järgmiste omadustega:
- Faili nimi: piletikassa-log-120mb.csv
- Faili suurus: 120 MB
- Ridade arv: 5 991 864

Fail salvestati operatsioonisüsteemi ajutisse kausta.

## 2. Mälukasutuse võrdlus

| Meetod | RSS mälu kasv |
| allInMemory | 580 MB |
| streamRows | 20 MB |

Mälukasutust mõõdeti eraldi protsessides.
580 / 20 = 29

Voogude kasutamisel oli mõõdetud mälukasutus 29 korda väiksem.
Faili täielikult mällu lugemisel luuakse puhver, sõne ja ridade massiiv. Seetõttu kasutatakse rohkem mälu kui faili enda suurus.
Voogude kasutamisel töödeldakse andmeid väikeste osadena ja kogu faili ei pea korraga mällu laadima.

## 3. CSV-faili töötlemine

Andmtükid ei pruugi lõppeda rea lõpus.
Transform-voog salvestab pooliku rea ja ühendab selle järgmise andmetükiga.
Flush võimaldab töödelda viimast rida ka siis, kui faili lõpus puudub reavahetus.
Pipeline ühendab vood ning aitab vigade korral ressursse sulgeda.

## 4. Tagasisurve kontroll

| Parameeter | Tulemus |
| Andmetükkide arv | 200 |
| Peatamiste arv | 50 |
| Kirjutatud baidid | 51200 |

Iga andmetüki suurus oli 256 baiti.
200 × 256 = 51200 baiti.

Kui write() tagastas false, ootas programm drain sündmust.
Kirjutamine peatati kokku 50 korda.
Kõik andmed kirjutati edukalt.
Tagasisurve takistab andmete liigset kogunemist mällu, kui kirjutamine on aeglasem kui andmete saabumine.

## 5. Kasutamine Piletikassas

Voogusid saab kasutada suurte müügiaruannete, CSV-failide ja logifailide töötlemiseks.
See võimaldab töödelda suuri andmehulki ilma serveri mälu liigselt koormamata.

## 6. Kontrollide tulemused

11 kontrolli 11-st läbisid edukalt.