# Ülesanne 5 - Bootstrap ja CSS-i jõudlus
## Bootstrap

Kasutasin Bootstrapi koos Sassiga.
Muutsin primary värvi, border-radius väärtust ja nuppude sisemisi vahesid.
Muutujad määrasin enne Bootstrapi importimist.
Projektis kasutasin Bootstrapi nuppe.

## Välja jäetud moodulid

| Moodul | Põhjus |
| Modal | Hüpikaknaid ei ole vaja. |
| Dropdown | Kasutan tavalist navigeerimist. |
| Carousel | Sündmused on ruudustikus. |
| Offcanvas | Külgmenüüd ei ole. |
| Accordion | Kokkuvolditavaid sektsioone ei ole. |
| Toast | Hüpikteateid ei kasutata. |
| Tooltip | Täiendavaid vihjeaknaid ei ole vaja. |
| Popover | Hüpikpaneele ei ole. |
| Spinner | Laadimisanimatsiooni ei kasutata. |
| Progress | Edenemisriba ei ole vaja. |

## Raamistiku piir

Piletikassa istekohtade valimise süsteemi peab ise ehitama.
Bootstrapil ei ole valmis komponenti, mis haldab vabu,
broneeritud ja müüdud istekohti.

## Paigutuse jõudlus

Testisin Chrome DevToolsi Performance-paneelis
lehte 5000 kaardiga.

| Paigutus | Aeg |
| Ilma optimeerimiseta | 47,3 ms |
| Content-visibility: auto | 30,0 ms |

Optimeerimisega vähenes paigutuse aeg 17,3 ms võrra
ehk umbes 36,6%.

## CSS-i valijate jõudlus

| Valija | Tüüp | Aeg |
| .card | Klass | 0,125 ms |
| div | Element | 0,132 ms |
| * p | Universaalne | 0,155 ms |
| #nest .card p | Sügav | 0,148 ms |

Kõige kiirem oli klassivalija .card.
Kõige aeglasem oli universaalne valija * p.

Kõigi nelja valija aeg oli alla ühe millisekundi.

## Järeldus

Content-visibility: auto aitas vähendada paigutuse aega.
Contain-intrinsic-size annab elemendile eeldatava suuruse.
Minu mõõtmisel oli paigutuse aeg palju suurem
kui üksikute CSS-i valijate töötlemise aeg.
Seetõttu on paigutuse optimeerimine selles projektis
olulisem kui lihtsate CSS-i valijate muutmine.