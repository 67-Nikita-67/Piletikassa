# Ülesanne 6 – Sisu läbirääkimine ja osaline sisu
## Funktsioonid

Failis representation.js on viis funktsiooni:
- parseAccept
- pickRepresentation
- representationHeaders
- rangeHeaders
- rangeBody

Kasutasin ka mime-match.js ja range.js funktsioone.

## Testid

Käivitasin node materials/check-representation.js.
Tulemus: 25 kontrolli OK.
Kõik 25 kontrolli õnnestusid.

## Accept

Testisin JSON, CSV ja HTML vorminguid.
| Accept | Kood | Formaat |
| application/json | 200 | JSON |
| text/csv | 200 | CSV |
| text/html | 406 | Tekst |

CSV vastuse päised:
Content-Type: text/csv; charset=utf-8
Content-Length: 129
Vary: Accept

Accept näitab, milliseid esitusi klient soovib.
q näitab formaadi eelistust.
Kui q puudub, on selle väärtus 1.
q=0 tähendab, et formaat ei ole lubatud.
Suurema q väärtusega formaat on eelistatud.

## Range funktsioon

Faili suurus oli 15499 baiti.
| Sisend | Start | End | Pikkus |
| bytes=0-499 | 0 | 499 | 500 |
| bytes=500- | 500 | 15498 | 14999 |
| bytes=-500 | 14999 | 15498 | 500 |

Kõik kolm päringut tagastasid kind: partial.

## Mõõdetud Range päringud

| Range | Kood | Content-Range | Content-Length |
| bytes=0-49 | 206 | bytes 0-49/15499 | 50 |
| bytes=100- | 206 | bytes 100-15498/15499 | 15399 |
| bytes=-60 | 206 | bytes 15439-15498/15499 | 60 |
| bytes=99999- | 416 | bytes */15499 | 12 |

206 tähendab osalist sisu.
416 tähendab, et soovitud vahemik ei ole saadaval.
416 vastuse 12 baiti sisaldasid veateadet,
mitte faili osalist sisu.
Liiga suur lõpp kärbitakse.
Liiga suur algus annab vea.

## Vary

Vary: Accept näitab, et vastus sõltub Accept päisest.
Kui kasutaja A küsib CSV ja kasutaja B küsib JSON,
peab vahemälu neid vastuseid eristama.
Ilma Vary päiseta võib kasutaja B saada vale formaadi.

## Baitide arv

Sõne ab—cd sisaldab 5 märki ja 7 baiti.
Mõttekriips võtab UTF-8 kodeeringus 3 baiti.
Range töötab baitidega, seetõttu kasutasin Bufferit,
mitte tavalise sõne lõikamist.
