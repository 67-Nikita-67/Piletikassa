# C09 – Ühendus, kogum ja parameetrid
## Andmebaasi ühenduste kogum

Kasutasin mysql2 ühenduste kogumit, mis võimaldab olemasolevaid andmebaasi ühendusi uuesti kasutada.
| Parameeter | Tulemus |
| Ühenduste arv | 4 |
| Päringute arv | 8 |
| Täitmise aeg | 304 ms |
| MySQL max_connections | 151 |

Iga päring kestis umbes 150 ms.
Kuna korraga oli kasutada neli ühendust, täideti kaheksa päringut kahes voorus. Seetõttu oli koguaeg umbes 300 ms.
Nelja samaaegse rakenduse eksemplari korral kasutaks iga eksemplari nelja ühendusega kogum kokku kuni 16 ühendust.

## SQL-i süstimine

SQL-i süstimise katse korral tagastati 0 rida.
Parameetriseeritud päringus käsitletakse kasutaja sisendit väärtusena, mitte SQL-käsuna.

## SQL-i parameetrid

| SQL-i osa | Kas saab kasutada parameetrit? | Tulemus |
| Väärtus | Jah | Päring õnnestus |
| LIMIT | Jah | Päring õnnestus |
| Veeru nimi | Ei | Tagastati tekstiväärtus name |
| Tabeli nimi | Ei | ER_PARSE_ERROR |
| ORDER BY veerg | Ei | Parameetrit käsitleti väärtusena |
| Sorteerimise suund | Ei | ER_PARSE_ERROR |

Veergude nimed ja sorteerimise suund tuleb valida lubatud väärtuste nimekirjast.
Tühi IN-tingimus asendatakse tingimusega 1 = 0, et vältida SQL-i süntaksiviga.

## Päringu tulemus

Execute tagastab kahe elemendiga massiivi: päringu tulemused ja veergude metaandmed.
Katses oli massiivi pikkus 2.

## AffectedRows ja changedRows

| Leitud read | Muudetud read | Rida eksisteerib |
| 1 | 1 | Jah |
| 1 | 0 | Jah |
| 0 | 0 | Ei |

Kui olemasolevale reale määratakse sama väärtus, ei muutu ükski rida, kuid rida eksisteerib endiselt.
Seetõttu tuleb 404 vastuse määramisel kontrollida affectedRows väärtust, mitte ainult changedRows väärtust.

## Katse tulemus

Käivitasin käsu `node materials/check-conn.js`.
Kõik 25 kontrolli läbiti edukalt.
Ühenduste kogum töötas õigesti ning parameetriseeritud päring takistas SQL-i süstimist.