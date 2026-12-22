# Ülesanne 4 - Paigutus, ühikud ja responsiivsus
## CSS-i ühikud

| Ühik | Kasutus |
| px | Äärised |
| rem | Paigutus ja teksti suurus |
| em | Nupu sisemised vahed |
| vw | Pealkirjade sujuv suurus |
| ch | Tekstirea maksimaalne pikkus |
Kasutasin box-sizing: border-box.
Kasutasin ka loogilisi omadusi inline-size ja margin-inline.

## Clamp väärtused

| Ekraani laius | h1 | h2 |
| 320 px | 28,0 px | 21,6 px |
| 375 px | 28,0 px | 21,6 px |
| 480 px | 28,0 px | 21,8 px |
| 768 px | 35,2 px | 25,2 px |
| 1024 px | 41,6 px | 28,3 px |
| 1280 px | 48,0 px | 31,4 px |
| 1440 px | 48,0 px | 32,0 px |
| 1920 px | 48,0 px | 32,0 px |

H1 minimaalne suurus on 28 px kuni 480 px ekraanilaiuseni.
Maksimaalne suurus on 48 px alates 1280 px ekraanilaiusest.
H2 minimaalne suurus on 21,6 px kuni umbes 467 px laiuseni.
Maksimaalne suurus on 32 px alates umbes 1333 px laiusest.

## Responsiivsus

Kasutasin auto-fit ja minmax omadusi.
Kaartide arv ühes reas sõltub vabast ruumist.
Subgrid aitab kaartide erinevaid ridu joondada.
Container query muudab kaardi stiili konteineri laiuse põhjal.
Paigutuse jaoks ei olnud vaja kasutada meediapäringuid.