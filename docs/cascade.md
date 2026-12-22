# Ülesanne 3 - Kaskaad, kihid ja disainižetoonid
## Kaskaadikihid

Kasutasin viit kihti:
base, framework, components, ours, exception.

Kihtide järjekord on määratud faili alguses.
Tavaliste CSS-reeglite puhul võidab hilisem kiht.

## Spetsiifilisus

| Valija | Spetsiifilisus |
| .field (framework) | 0-1-0 |
| .field (ours) | 0-1-0 |
| .page .field | 0-2-0 |
| :where(h1, h2, h3) | 0-0-0 |
| :is(h2, h3) | 0-0-1 |
| .cards > li :is(h2, h3) | 0-1-2 |
| .cards > li:not(.featured) | 0-2-1 |
| .error:not(:empty) | 0-2-0 |
| :root:not([data-theme="light"]) | 0-2-0 |
| #purchase .field | 1-1-0 |

## Kihtide võrdlus

Framework ja ours kihtides on sama .field valija.
Mõlema spetsiifilisus on 0-1-0.
Ours kiht on hilisem ja seetõttu on selle reegel tugevam.
Framework määrab gap väärtuseks 0.75rem.
Ours määrab gap väärtuseks 0.25rem.
Kaskaadikihtidega ei ole vaja kasutada !important-i
ega lisada valijale rohkem klasse.

## Teemad

Kasutasin CSS-i muutujaid värvide, vahede ja raadiuse jaoks.
Süsteemi teemat kontrollib prefers-color-scheme.
Kasutaja valikut määrab data-theme.
Kasutaja valik on süsteemi eelistusest tähtsam.

Color-scheme muudab ka brauseri enda vormielementide välimust.