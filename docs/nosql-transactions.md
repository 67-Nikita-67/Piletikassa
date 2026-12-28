# C10 Ex5 – Tehingud ja pakktoimingud
## 1. Samaaegsed ostud
Katse tehti 100 samaaegse ostjaga, kes proovisid osta sama kohta.
| Meetod | Müüdud kohti | Loendur | Õnnestunud ostud |
| buyWRONG | 1 | 100 | 100 |
| buySeat | 1 | 1 | 1 |

Vale lahenduse korral sai 100 ostjat eduka vastuse, kuigi tegelikult oli müüdud ainult üks koht.
Õige lahenduse tulemused:
- Õnnestunud ostud: 1.
- Tagasi lükatud ostud: 99.
- Erindid: 0.
- Müüdud kohtade loendur: 1.

Õiges lahenduses kontrollitakse koha saadavust updateOne filtri sees. Koha müümine ja loenduri suurendamine toimuvad atomaarselt.

## 2. Tehingud ja rollback

| Katse | Tulemus |
| Esimene tehing | Õnnestus |
| Teine tehing | Ebaõnnestus: koht on müüdud |
| Müüdud kohad pärast rollback | 2 |
| Loendur pärast rollback | 2 |

Esimese tehinguga osteti kaks kohta ja loodi ostudokument.
Teises tehingus oli üks soovitud koht juba müüdud. Seetõttu tühistati kogu tehing ja andmed jäid õigeks.

## 3. MongoDB ilma Replica Setita
Katse tehti eraldi MongoDB konteineris pordil 27020.

| Seadistus | Tulemus |
| Default | Viga |
| retryWrites=false URL | Viga |
| retryWrites=false options | Viga |

Kõik kolm katset andsid järgmise veateate:
This MongoDB deployment does not support retryable writes. Please add retryWrites=false to your connection string.
retryWrites=false ei lahendanud probleemi.
Tehingute kasutamiseks on selles katses vajalik Replica Set. Põhiandmebaas kasutab rs0 replikatsioonikomplekti.
Pärast katset peatati standalone konteiner.

## 4. Pakktoiming

| Näitaja | Tulemus |
| Soovitud muudatused | 3 |
| Leitud dokumendid | 2 |
| Muudetud dokumendid | 2 |
| Vead | 0 |
Kolmandat dokumenti ei olnud olemas. See ei põhjustanud viga ning esimesed kaks muudatust jäid alles.

## 5. Pakktoiming ja tehing

| Omadus | bulkWrite | Transaction |
| Atomaarsus | Üks dokument korraga | Kõik või mitte midagi |
| Rollback | Puudub | Olemas |
| Osaline õnnestumine | Võimalik | Ei |
| Võrgupäringud | Vähem päringuid | Suurem üldkulu |
| Vea korral | Osa muudatusi võib alles jääda | Tehing tühistatakse |
| Kasutus | Paljude dokumentide töötlemine | Seotud muudatuste tegemine |

## 6. CAP ja lõppkooskõla

CAP-teoreem käsitleb kolme omadust:
- C – kooskõla.
- A – kättesaadavus.
- P – võrgupartitsioonide taluvus.

Võrgukatkestuse korral tuleb arvestada kooskõla ja kättesaadavuse vahelise kompromissiga.
| Andmed | Lõppkooskõla lubatud | Põhjendus |
| Vabad kohad ostuotsuses | Ei | Andmete põhjal tehakse otsus |
| Vaatamiste loendur | Jah | Väike viivitus on lubatud |
Piletite müümisel on oluline kasutada korrektseid andmeid, et sama kohta ei müüdaks mitmele inimesele.

## 7. Kokkuvõte

Selles ülesandes õppisin kasutama MongoDB atomaarseid operatsioone, tehinguid, rollback toimingut ja pakktoiminguid.
Katse näitas, et vale lahenduse korral said kõik 100 ostjat eduka vastuse. Atomaarse operatsiooni kasutamisel õnnestus ainult üks ost ja ülejäänud 99 ostu lükati korrektselt tagasi.
Kontrollkäsk: node materials/check-transactions.js
Tulemus: 23 kontrolli OK.
