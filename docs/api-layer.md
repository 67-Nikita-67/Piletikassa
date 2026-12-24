# C05 – Ülesanne 5. API-kiht kliendis
## 1. Renderdusviiside võrdlus

| Renderdusviis | JSON API päringud | Round trips |
| Server | 0 | 1 |
| Client | 0 | 2 |
| API SPA | 1 | 3 |

Serveripoolse renderdamise korral on sisu kohe HTML-is nähtav.
Kliendipoolne renderdamine vajab JavaScripti käivitamist.
API SPA vajab JavaScripti käivitamist ja eraldi API päringut.
Tabelis olevad väärtused põhinevad ülesandes kasutatud mudelil.

## 2. Andmete teisendamine

API-kiht teisendab serverilt saadud andmed kasutajaliidese jaoks sobivale kujule.
Kuupäev teisendatakse Date-objektiks.
Vabade kohtade arv arvutatakse valemiga:
free = seats - sold
Kontrolli tulemus:

| Sündmus | Kohti | Müüdud | Vabu kohti | Sold out |
| Sügiskontsert | 420 | 118 | 302 | false |
| Talveball | 900 | 900 | 0 | true |
| Improteater | 120 | 37 | 83 | false |
| Lastehommik | 200 | 0 | 200 | false |

Date-objekti kontroll: true.

## 3. Vigade klassifitseerimine

Kõik vead teisendatakse ApiError-objektiks.
| Vea liik | Kordamine võimalik |
| server | Jah |
| client | Ei |
| format | Ei |
| network | Jah |
| timeout | Jah |
| abort | Ei |

Serveri-, võrgu- ja ajalõpuvead võivad olla ajutised.
Kliendi- ja formaadivigade kordamine ei pruugi probleemi lahendada.
Katkestatud päringu korral kasutajale veateadet ei kuvata. Selle forUser väärtus on null.

## 4. API-kihi eelised

- Andmete laadimise loogika asub ühes kohas.
- Kasutajaliides ei pea ise HTTP vigu töötlema.
- Andmed teisendatakse enne kuvamist.
- Kasutajale kuvatakse arusaadavad veateated.
- Koodi saab lihtsamalt testida ja uuesti kasutada.

## 5. Kontrollide tulemused

30 kontrolli 30-st läbisid edukalt.