# Ülesanne 3 – Andmete edastamise viisid
## Mõõdetud päringud

| Viis | Content-Type | Keha baitides | Kood |
| Päringustring | Puudub | 0 | 415 |
| Vormiandmed | application/x-www-form-urlencoded | 24 | 201 |
| JSON | application/json | 34 | 201 |
| Multipart | multipart/form-data | 324 | 201 |
| Tundmatu | text/plain | 1 | 415 |

## Vormingute võrdlus

URL encoded kasutas 24 baiti.
JSON kasutas 34 baiti.
Multipart kasutas 324 baiti.
Multipart oli URL encoded vormingust
324 / 24 = 13,5 korda suurem.
URL encoded sobib väikeste tekstiväljade saatmiseks.
JSON võimaldab säilitada andmetüüpe ja andmete struktuuri.
Multipart kasutab osade eraldamiseks boundary väärtust
ning sobib failide saatmiseks.

## Andmetüübid

URL encoded andis qty väärtuseks sõne "2".
JSON andis qty väärtuseks arvu 2.
"2" + 1 andis tulemuseks "21".
2 + 1 andis tulemuseks 3.
Seetõttu tuleb vormiandmete tüüpe kontrollida.

## Loodud ostud

| Vorming | Location |
| URL encoded | /api/orders/1006 |
| JSON | /api/orders/1007 |
| Multipart | /api/orders/1008 |

## Olekukoodid

201 Created tähendab, et uus ost loodi.
Location päis näitab loodud ressursi aadressi.
415 Unsupported Media Type tähendab,
et server ei toeta saadetud Content-Type väärtust.
Päringustringi ja text/plain katsetes vastas server 415.

## Kodeering

UTF-8 kodeeringus on õ kaks baiti
ja mõttekriips kolm baiti.
Content-Length näitab keha pikkust baitides,
mitte märkides.
