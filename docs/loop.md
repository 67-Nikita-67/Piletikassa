# Ülesanne 1 – Sündmuste tsükkel mõõdetuna
## Minu ennustus enne käivitamist

threeQueues():
1. sünkroonne algus
2. sünkroonne lõpp
3. mikroülesanne
4. queueMicrotask
5. setTimeout 0

microBeforeMacro():
mikro 1, mikro 2, mikro 3, makro 1, makro 2
delay(100, 250):
Arvan, et tegelik aeg on umbes 250 ms.
pyramid():
Arvan, et tulemus on valmis.


## Tegelik tulemus

threeQueues:

1. sünkroonne algus
2. sünkroonne lõpp
3. mikroülesanne
4. queueMicrotask
5. setTimeout 0

microBeforeMacro:
mikro 1, mikro 2, mikro 3, makro 1, makro 2

Lubatud aeg: 100 ms.
Blokeerimise aeg: 250 ms.

## Selgitus

Kõigepealt täidetakse sünkroonne kood.
Seejärel täidetakse kõik mikroülesanded,
ka need, mis lisanduvad täitmise ajal.
Alles pärast seda täidetakse makroülesanne.
setTimeout viivitus ei näita täpset käivitamise aega.
Blokeeriv tsükkel takistas taimeri käivitamist.

## Tagasikutse ja Promise

| Omadus | Tagasikutse | Promise |
| Pesastamine | Võib tekkida sügav pesastamine | Võimalik kasutada ahelat |
| Vead | Edastatakse callback-i kaudu | catch või try/catch |
| Tulemus | Callback-i argument | Promise täidetud väärtus |

## Piletikassa näited

1. Sündmuste nimekirja laadimine.
2. Saaliplaani laadimine ja kohtade valimine.
3. Pileti ostmine ja vastuse ootamine.

Pikk sünkroonne arvutus võib muuta kasutajaliidese aeglaseks.
