# Ülesanne 2 – Meetodid ja olekukoodid
## HTTP meetodid

| Meetod | Ohutu | Idempotentne | Kasutamine |
| GET | Jah | Jah | Sündmuste vaatamine |
| HEAD | Jah | Jah | Päiste küsimine |
| OPTIONS | Jah | Jah | CORS-i eelkontroll |
| POST | Ei | Ei | Uue ostu loomine |
| PUT | Ei | Jah | Sündmuse hinna muutmine |
| PATCH | Ei | Ei ole garanteeritud | Sündmuse osaline muutmine |
| DELETE | Ei | Jah | Ostu tühistamine |

Ohutu meetod ei ole mõeldud serveri oleku muutmiseks.
Idempotentse meetodi kordamisel jääb lõppseis samaks.

## POST katse

| Parameeter | Tulemus |
| Ostude arv enne | 0 |
| Esimene POST | 201 |
| Teine POST | 201 |
| Ostude arv pärast | 2 |
| Loodud ostude arv | 2 |

Saatsin sama POST päringu kaks korda.
Mõlemad päringud lõid uue ostu.
POST ei olnud idempotentne.

## PUT katse

| Parameeter | Tulemus |
| Algne hind | 8 eurot |
| Esimene PUT | 200 |
| Teine PUT | 412 |
| Lõplik hind | 9 eurot |

Esimene PUT muutis sündmuse hinda.
Teine PUT kasutas vana ETagi ja server tagastas 412.
Lõppseis ei muutunud.
GET meetodiga ostu tühistamine on ohtlik,
sest brauser võib GET päringu automaatselt teha.

## Olekukoodid

| Olukord | Kood |
| Meetod ei ole lubatud | 405 |
| Kasutaja ei ole sisse logitud | 401 |
| Kasutaja märgis on aegunud | 401 |
| Kasutajal puuduvad õigused | 403 |
| Teise korraldaja sündmuse muutmine | 403 |
| Viimane koht müüdi ära | 409 |
| Liiga palju päringuid | 429 |
| Andmebaas ei vasta | 503 |

## Mõõdetud olekukoodid ja lisapäised

| Kood | Nimetus | Lisapäis |
| 301 | Moved Permanently | Location: /api/events |
| 401 | Unauthorized | WWW-Authenticate: Bearer realm="piletikassa" |
| 405 | Method Not Allowed | Allow: GET, HEAD, OPTIONS |
| 429 | Too Many Requests | Retry-After: 5 |

301 suunas brauseri aadressile /api/events.
401 näitas, et autentimine on vajalik.
405 näitas lubatud HTTP meetodeid.
429 näitas, et enne uut päringut tuleb oodata 5 sekundit.
301 on püsiv ümbersuunamine.
302 on ajutine ümbersuunamine.
301 võib jääda brauseri vahemällu.

## Päringute kordamine

| Olukord | Kas võib korrata? | Põhjendus |
| 503 + GET | Jah | GET on ohutu |
| 503 + POST | Mitte automaatselt | Võib tekkida topeltost |
| 429 + PUT | Jah | Oodata Retry-After aega ja kontrollida ETagi |
| 400 + GET | Ei | Päring tuleb enne parandada |
