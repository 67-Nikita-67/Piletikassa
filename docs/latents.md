# Ülesanne 7 - Latents ja renderdustee
## Esimene mõõtmine

Kõik ajad on millisekundites.

| Samm | ut.ee | err.ee | 127.0.0.1 |
| DNS | 14.833 | 23.656 | 0.034 |
| TCP käepigistus | 6.630 | 6.072 | 0.469 |
| TLS käepigistus | 41.323 | 32.600 | 0 |
| Server + esimene bait | 45.644 | 15.727 | 1.447 |
| TTFB | 108.430 | 78.055 | 1.950 |

## Teine mõõtmine

| Samm | ut.ee | err.ee | 127.0.0.1 |
| DNS | 19.703 | 15.356 | 0.042 |
| TCP käepigistus | 6.740 | 6.029 | 0.472 |
| TLS käepigistus | 10.766 | 10.387 | 0 |
| Server + esimene bait | 48.911 | 11.229 | 1.091 |
| TTFB | 86.120 | 43.001 | 1.605 |

## Mõõtmiste võrdlus

Teisel mõõtmisel sain vastuse kõikidelt serveritelt kiiremini.
UT veebilehe TTFB vähenes 108.430 ms pealt 86.120 ms peale.
ERR veebilehe TTFB vähenes 78.055 ms pealt 43.001 ms peale.
Kohalik server oli mõlemal korral kõige kiirem, sest server töötab minu arvutis.
TLS võttis teisel mõõtmisel vähem aega. Kohalikul serveril TLS puudus, sest kasutasin HTTP ühendust.

## Järjest ja paralleelselt tehtud päringud

| Kolm päringut | ut.ee | 127.0.0.1 |
| Järjest | 250.23 ms | 19.64 ms |
| Paralleelselt | 130.67 ms | 14.91 ms |

Mõlemal juhul olid paralleelsed päringud kiiremad.
UT veebilehel oli erinevus 119.56 ms ja kohalikul serveril 4.73 ms.
Järjest tehtud päringute puhul peab järgmine päring ootama eelmise lõppu. Paralleelselt saavad päringud toimuda samal ajal.
Kohalikul serveril oli erinevus väiksem, sest server töötab minu arvutis ja ühendus on kiirem.

## Renderdustee

Tegin Chrome DevToolsi Performance-paneelis neli katset.
| Test | LCP | Tulemus |
| Baseline | 0.02 s | Lehe sisu kuvati kiiresti. |
| CSS | 1.53 s | CSS blokeeris renderdamist. |
| Script | 1.52 s | JavaScript blokeeris HTML-i parsimist. |
| Defer | 0.02 s | Lehe sisu kuvati enne JavaScripti laadimise lõppu. |

Kõikides katsetes oli CLS väärtus 0.

## Renderdamine ja parsimine

| Tegevus | Mis blokeerib |
| Renderdamine | CSS-faili laadimine. |
| HTML-i parsimine | Sünkroonne JavaScript. |

Brauser loob HTML-ist DOM-i ja CSS-ist CSSOM-i. Nende põhjal luuakse renderduspuu.
Tavalise JavaScripti puhul peab brauser ootama skripti laadimist ja täitmist.
Defer võimaldab brauseril HTML-i edasi parsida, kui JavaScript alles laadib. Minu katses kuvati lehe sisu 0.02 sekundiga, kuigi skripti laadimine võttis umbes 1.5 sekundit.
DOMContentLoaded ootas siiski skripti täitmist.
Defer ei lahenda CSS-i põhjustatud renderdamise blokeerimist.

## Hajussüsteemide eksiarvamused

1. Latents on null.
See ei ole õige, sest iga võrgupäring võtab aega. Minu katses vastas kohalik server palju kiiremini kui välised serverid.
2. Võrk on töökindel.
See ei ole alati õige. Võrgupäring võib ebaõnnestuda või võtta liiga kaua aega. Minu katses olid kõik vastused 200 OK, aga vastamise ajad olid erinevad.
3. Läbilaskevõime on lõputu.
See ei ole õige, sest võrgu kiirus on piiratud. Eelmises ülesandes nägin, et ilma vahemäluta tuli laadida rohkem andmeid.

## Kokkuvõte

Sain teada, millest koosneb HTTP-päringu latents ja kuidas CSS ning JavaScript mõjutavad lehe laadimist. Paralleelsed päringud olid minu katses kiiremad ja defer aitas lehe sisu kiiremini kuvada.