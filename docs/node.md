# C06 – Ülesanne 1. Node ja brauser kõrvuti
## 1. Globaalsete objektide võrdlus

| Globaalne objekt | Brauser | Node.js |
| document | true | false |
| window | true | false |
| localStorage | true | false |
| process | false | true |
| Buffer | false | true |
| fetch | true | true |
| URL | true | true |
| JSON | true | true |

Brauser võimaldab töötada veebilehe ja DOM-iga.
Node.js võimaldab töötada failisüsteemi, protsesside ja serveriga.
Mõlemas keskkonnas saab kasutada fetch, URL ja JSON API-sid.

## 2. Failiteed ES-moodulites

ES-moodulis ei ole __dirname muutujat.
Selle asendamiseks kasutasin:
path.dirname(fileURLToPath(import.meta.url))
Kontrolli tulemus:
C:\Users\nikno\piletikassa\server
URL.pathname jätab failitees tühiku asemel %20.
fileURLToPath teisendab URL-i korrektseks Windowsi failiteeks, kus tühik säilib.

## 3. Semantilised versioonid

| Versiooninõue | Lubatud | Ei ole lubatud |
| ^5.1.0 | 5.2.0, 5.1.9 | 6.0.0 |
| ~5.1.0 | 5.1.9 | 5.2.0 |
| 5.1.0 | 5.1.0 | 5.1.1 |
| ^0.3.1 | 0.3.2 | 0.4.0 |
| ^0.0.4 | 0.0.4 | 0.0.5 |

package-lock.json salvestab sõltuvuste täpsed versioonid.
npm ci kasutab lukufaili, et paigaldada igas keskkonnas samad sõltuvused.

## 4. Failide lugemine ja kirjutamine

JSON-failist loeti edukalt neli sündmust.
CSV-faili kirjutamiseks kasutati node:fs/promises moodulit.
Fail kirjutatakse kõigepealt ajutisse faili ja seejärel nimetatakse ümber.
Selline atomaarne kirjutamine aitab vältida olukorda, kus katkestuse tõttu jääb lõplik fail poolikuks.
Kontroll kinnitas, et ajutist faili ei jäänud alles.

## 5. Protsessi informatsioon

| Parameeter | Tulemus |
| Node.js versioon | v26.15.1 |
| Loogiliste protsessorite arv | 12 |
| RSS mälu | 37 MB |

## 6. Kontrollide tulemused

29 kontrolli 29-st läbisid edukalt.