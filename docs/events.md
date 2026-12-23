# Ülesanne 4 - Sündmused ja delegeerimine
## Sündmuse faasid

| Faas | Element |
| capture | #events |
| capture | li |
| target | button |
| bubble | li |
| bubble | #events |

Sündmus liigub kõigepealt ülevalt alla.
Pärast sihtmärki liigub sündmus tagasi üles.

## Delegeerimine

| Viis | Kuulajaid | Uus nupp töötab |
| Igale nupule eraldi | 100 | Ei |
| Delegeeritud vanemal | 1 | Jah |

Kasutasin ühte tegevuse click-kuulajat elemendil #events.
Closest aitab leida nupu ka siis,
kui klõps toimub nupu sees oleval span-elemendil.
E.target on klõpsatud element.
E.currentTarget on kuulaja omanik.

## Vorm

Kasutasin submit-sündmust ja preventDefault meetodit.
Vormi andmed lugesin FormData abil.
CheckValidity kontrollib vormi.
ReportValidity näitab brauseri veateateid.
Märkimata checkbox ei kuulu FormData tulemusse.

## Otsingu viivitus

Otsing käivitub 250 ms pärast viimast sisestust.
ClearTimeout eemaldab eelmise taimeri.
See vähendab üleliigseid vaate uuendusi.