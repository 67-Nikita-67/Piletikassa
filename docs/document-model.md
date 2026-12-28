# C10 Ex1 – Dokumendimudel ja andmete kuju
## 1. NoSQL andmebaaside perekonnad
| Perekond | Näide | Kasutus |
| Document | MongoDB | Pesastatud dokumendid |
| Key-value | Redis | Vahemälu ja sessioonid |
| Column | Cassandra | Suured andmehulgad |
| Graph | Neo4j | Objektidevahelised seosed |

## 2. Andmete kuju

| Mudel | Kollektsioonide arv |
| Normaliseeritud | 2 |
| Denormaliseeritud | 1 |
Normaliseeritud mudelis asuvad sündmused ja kohad eraldi kollektsioonides.
Denormaliseeritud mudelis asuvad kohad sündmuse dokumendis. Seetõttu saab sündmuse koos kohtadega ühe päringuga kätte.

## 3. Dubleerimise hind

| Andmed | Kirjutamisi päevas | Säästetud lugemisi | Tasub ära |
| Saali nimi | 2000 | 50000 | Jah |
| Vabade kohtade arv | 5000 | 3000 | Ei |
Saali nime tasub dubleerida, sest seda muudetakse harva ja loetakse tihti.
Vabade kohtade arvu muudetakse sagedasti, mistõttu eraldi viide on parem lahendus.

## 4. Dokumendi suuruse piirang

MongoDB dokumendi maksimaalne suurus on 16 MiB ehk 16777216 baiti.
Katse tulemused:
- Ühe kommentaari JSON-kuju suurus: 114 B.
- Arvutuslik kommentaaride arv: 147168.
- Piiramatult kasvav massiiv võib ületada dokumendi suuruse piirangu.

Tegelik kommentaaride arv BSON-dokumendis võib olla väiksem, sest ka dokumendi struktuur võtab ruumi.

## 5. Andmemudeli valik

| Olukord | Lahendus |
| Fikseeritud arv kohti | nested |
| Kasvav kommentaaride arv | reference |
| Eraldi päringud | reference |
| Suur alamobjektide arv | reference |

Kohti võib hoida sündmuse dokumendis, sest nende arv on piiratud.
Komentaarid on parem hoida eraldi kollektsioonis, sest nende arv võib pidevalt kasvada.
Ühes dokumendis olevaid seotud andmeid saab muuta atomaarselt.

## 6. Kokkuvõte

Skeemita andmebaas ei tähenda, et andmetel puudub struktuur. Rakendus peab ikkagi teadma, milliseid välju ja andmetüüpe kasutatakse.
Selles ülesandes õppisin võrdlema normaliseeritud ja denormaliseeritud andmemudeleid ning valima sobiva dokumendi struktuuri.
Kontrollkäsk: node materials/check-document.js
Tulemus: 26 kontrolli OK.
