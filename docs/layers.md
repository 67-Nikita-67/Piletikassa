# C07 – Kihiline arhitektuur
## Kihtide jaotus

- Repository – materials/memory-store.js. Vastutab andmete lugemise ja salvestamise eest.
- Service – server/layers.js. Sisaldab äriloogikat, ostude kontrolli ja õiguste kontrolli.
- Controller – server/layers.js. Võtab vastu HTTP päringu, kutsub service'i ja tagastab vastuse.

## Sõltuvused

Service saab andmehoidla ja aja funktsiooni väljastpoolt. Seetõttu ei sõltu äriloogika Expressist ega SQL-ist ning seda saab eraldi testida.

## Andmehoidla kasutamine

| Meetod | Kutsete arv |
| findById | 1 |
| addOrder | 1 |
| findAll | 0 |

Pileti ostmisel ei ole vaja lugeda kõiki sündmusi.

## Vigade käsitlemine

| Vea liik | HTTP staatus |
| not_found | 404 |
| conflict | 409 |
| invalid | 422 |
| unauthenticated | 401 |
| forbidden | 403 |

Sündmusi saab muuta ainult korraldaja. Tundmatu viga TypeError antakse järgmisele veakäsitlejale edasi.
Controller ei sisalda äriloogikat, vaid ühendab HTTP päringu service'iga.

## Katse tulemus

Käivitasin käsu `node materials/check-layers.js`.
Kõik 26 kontrolli läbiti edukalt.