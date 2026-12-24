# Ülesanne 5 – Vahemälu ja tingimuslikud päringud
## Funktsioonid

Faili cache.js on kuus funktsiooni:
- stteTag
- tagsEqual
- answerRead
- answerWrite
- cacheHeader
- httpDate

stateTag annab sama sisu korral sama ETagi,
ka siis, kui objekti võtmete järjekord muutub.

## Testid

Käivitasin node materials/check-cache.js.
Tulemus: 30 kontrolli OK.
Kõik 30 kontrolli õnnestusid.

## Mõõdetud vastused

| Kood | Keha suurus | Edastatud andmed |
| 200 | 634 B | umbes 0.9 kB |
| 304 | 0 B | umbes 0.2 kB |

ETag: "abc9bb249f678f41"
304 vastuses puudus keha.
Network-paneeli ümardatud väärtuste põhjal
vähenes edastatud andmete maht umbes 77,8%.

## Tingimuslikud päringud

If-None-Match kontrollib ressursi ETagi.
Kui silt sobib, tagastab server 304.
If-Modified-Since kontrollib muutmise aega.
Kui mõlemad päised on olemas, on ETag tähtsam.
Nõrk ETag sobib lugemisel, kuid mitte kirjutamisel.

## Kaks korraldajat

| Parameeter | Tulemus |
| tagA | "f9adeea088e0d8fb" |
| tagB | "f9adeea088e0d8fb" |
| statusA | 200 |
| newTag | "a28b1e3effeabe43" |
| statusB | 412 |
| withoutIfMatch | 428 |
| finalPrice | 26 eurot |

Korraldajad A ja B lugesid sama sündmust
ning said sama ETagi.
A muutis hinna 26 euro peale.
Server vastas 200 ja tagastas uue ETagi.
B proovis muuta hinna 30 euro peale vana ETagiga.
Server vastas 412.
Ilma If-Match päiseta vastas server 428.
Lõplik hind jäi 26 eurot.
If-Match aitab vältida teise kasutaja muudatuste kaotamist.

## Cache-Control

| Laad | Päis |
| immutable | public, max-age=31536000, immutable |
| short | public, max-age=60 |
| revalidate | no-cache |
| secret | no-store, private |

no-cache lubab vahemällu salvestamist,
kuid nõuab enne kasutamist kontrollimist.
no-sore keelab vastuse vahemällu salvestamise.
