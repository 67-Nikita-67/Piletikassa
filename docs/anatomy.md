# Ülesanne 1 – Päringu ja vastuse anatoomia
## HTTP päringu osad

HTTP päring koosneb algusreast, päistest,
tühjast reast ja vajadusel kehast.
Algusrida sisaldab meetodit, teed ja protokolli versiooni.
Tühi rida eraldab päised kehast.

## Mõõdetud POST päring

- Meetod: POST
- Tee: /api/mirror?test=1
- Protokoll: HTTP/1.1
- Content-Type: application/json
- Keha suurus: 34 B

## Päringu päised

| Päis | Kes lisas |
| host | Brauser |
| connection | Brauser |
| content-length | Brauser arvutas kehast |
| pragma | Brauser |
| cache-control | Brauser |
| sec-ch-ua-platform | Brauser |
| user-agent | Brauser |
| sec-ch-ua | Brauser |
| content-type | Mina |
| sec-ch-ua-mobile | Brauser |
| accept | Brauser |
| origin | Brauser |
| sec-fetch-site | Brauser |
| sec-fetch-mode | Brauser |
| sec-fetch-dest | Brauser |
| referer | Brauser |
| accept-encoding | Brauser |
| accept-language | Brauser |

## Olekuta suhtlus

Saatsin sama POST päringu mitu korda.
Mirror tagastas päringuga saadetud andmed.
HTTP päringud on üksteisest sõltumatud.

## GET ja HEAD

| Meetod | Olekukood | Keha suurus | Content-Length |
| GET | 200 | 634 B | 634 B |
| HEAD | 200 | 0 B | 634 B |

Mõlemal vastusel oli sama Content-Length ja ETag.
GET tagastas sündmuste nimekirja.
HEAD tagastas päised ilma vastuse kehata.

## Baitide arv

POST päringu keha suurus oli 34 baiti.
UTF-8 kodeeringus on õ kaks baiti
ja mõttekriips kolm baiti.
Content-Length näitab baitide, mitte märkide arvu.

## Network Timing

| Etapp | Aeg |
| Queueing | 0.22 ms |
| Stalled | 0.38 ms |
| Request sent | 0.16 ms |
| Waiting | 0.35 ms |
| Content Download | 0.17 ms |
| Kokku | 1.29 ms |

Waiting näitab aega esimese vastusebaidini.
Content Download näitab vastuse sisu allalaadimise aega.
Kohalik server vastas väga kiiresti.

## Copy as cURL

Kopeerisin GET päringu DevToolsist ja kordasin
seda käsureal CMD keskkonnas.
