# C07 – Filter, otsing, sort ja lehekülg
## Filtreerimine ja otsing

Sündmusi saab otsida nime ja toimumiskoha järgi.
Filtreerida saab toimumiskoha, minimaalse hinna, maksimaalse hinna ja vabade kohtade arvu järgi.
Lubatud sorteerimisväljad on start, name, price ja free.

## Lehekülgedeks jagamine

Katses sain järgmised tulemused:

| Parameeter | Tulemus |
| Sündmuste koguarv | 4 |
| Sündmusi leheküljel | 2 |
| Lehekülgede arv | 2 |
| Esimese lehekülje ID-d | 1, 3 |
| Teise lehekülje ID-d | 4, 2 |
Total näitab tulemuste koguarvu enne lehekülgedeks jagamist.

## Stabiilne sorteerimine

Kui sorteeritavate väljade väärtused on võrdsed, kasutatakse sorteerimiseks ID-d.
Katses sain tulemuseks [1, 2, 3].
Stabiilne sorteerimine aitab vältida sündmuste kordumist või vahelejäämist erinevatel lehekülgedel, kui andmed ei muutu.

## Vigased parameetrid

- Vigase page väärtuse korral kasutatakse väärtust 1.
- Kui per on 0, kasutatakse vaikimisi väärtust 20.
- Maksimaalne per väärtus on 100.
- Vigase filtri või sorteerimisvälja korral tagastatakse viga.

Page ja per puhul kasutatakse vaikimisi väärtusi, sest päringut saab ikkagi töödelda. Vigane filter võib aga muuta päringu tähendust.
Piirang 100 aitab vähendada serveri koormust.

## Päringuplaan

Päringuplaan ei sõltu SQL-ist ega konkreetsest andmebaasist. Sama plaani saab kasutada erinevate andmehoidlatega.

## Tühi tulemus

Tühja otsingutulemuse korral sain total = 0, pages = 1 ja tühja rows massiivi.
Sellisel juhul tagastatakse HTTP 200, mitte 404, sest päring õnnestus, kuid sobivaid sündmusi ei leitud.

## Katse tulemus

Käivitasin käsu `node materials/check-query.js`.
Kõik 34 kontrolli läbiti edukalt.