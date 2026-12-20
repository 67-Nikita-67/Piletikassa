# Ülesanne 5 - Päringu jälgimine DevToolsiga

Uuritud leht: Tartu Ülikooli veebileht (ut.ee)

## Päringud ja vahemälu

| Näitaja | Ilma vahemäluta | Vahemäluga |
| Päringute arv | 31 | 31 |
| Ülekantud andmed | 741 kB | 72,4 kB |
| Ressursside maht | 2,4 MB | 2,4 MB |
| Laadimise aeg (Finish) | 415 ms | 302 ms |
| DOMContentLoaded | 295 ms | 219 ms |

Vahemäluga laadis brauser vähem andmeid ja leht laadis kiiremini.

## Staatuskoodid

| Kood | Tähendus |
| 200 | Päring õnnestus. |
| 302 | Ajutine ümbersuunamine. |
| 304 | Ressurss ei ole muutunud. |
| 404 | Ressurssi ei leitud. |
| blocked:csp | Päring blokeeriti turvareeglite tõttu. |

Minu katses olid näha koodid 200, 302 ja 404 ning üks CSP blokeering. Koodi 304 ma ei näinud. Paljud ressursid laaditi vahemälust.

## Sisutüübid

Filtritega sain järgmised tulemused:
| Sisutüüp | Päringuid |
| Document | 2 |
| CSS | 3 |
| JavaScript | 18 |
| Images | 2 |
| Font | 3 |
| Fetch/XHR | 2 |
| Other | 2 |
| Media | 0 |
| Manifest | 0 |
| Socket | 0 |
| Wasm | 0 |

Päringute arv suurenes lehe uurimise ajal.
Ilma vahemäluta oli JavaScripti maht vähemalt 343,6 kB, fontide maht 211,2 kB ja CSS-failide maht 98,3 kB.
Kõige suurema mahuga sisutüüp oli JavaScript.

## Suurim üksikpäring

Ressurss: gtm.js?id=GTM-PB3MGGM
Tüüp: JavaScript
Maht: 180 kB
Aeg: 32 ms

## curl ja brauser

Kopeerisin Google Fontsi CSS-päringu cURL käsuna ja käivitasin selle terminalis.
Terminalis sain Rubik fondi CSS-koodi. Vastus sisaldas erinevaid fondi stiile ja suurusi.
Brauser ja curl saavad mõlemad teha HTTP-päringuid. Vastuse sisu võib erineda, sest kliendid võivad saata erinevaid HTTP päiseid.

## Kolm järeldust

1. Ühe veebilehe avamisel tehakse palju HTTP-päringuid.
2. Vaheälu kasutamine vähendab ülekantud andmete mahtu ja aitab lehte kiiremini laadida.
3. HTTP-päringuid saab teha ka terminalist curl käsuga.