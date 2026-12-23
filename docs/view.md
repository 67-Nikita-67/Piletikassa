# Ülesanne 3 - DOM: olek ja vaade
## Olek ja vaade

Rakenduse olek on ühes objektis.
Olek sisaldab sündmusi, otsingut, sortimist,
sortimise suunda ja laadimise seisundit.
ForView filtreerib sündmusi nime ja toimumiskoha järgi.
Seejärel järjestab sündmused.
SetState muudab olekut ja uuendab vaadet.
ReadState tagastab oleku koopia.
Koopia muutmine ei muutnud rakenduse algset olekut.

## Kolm seisundit

| Seisund | Teade |
| Laadimine | Laadin sündmusi… |
| Tühi tulemus | Ükski sündmus ei vasta otsingule. |
| Valmis | 3 sündmust |

## Nimekirja renderdamine - 2000 rida

| Meetod | Aeg |
| appendChild | 63,5 ms |
| replaceChildren | 65,1 ms |
| DocumentFragment | 52,6 ms |

Mõõtsin aega performance.now() abil.
Minu mõõtmisel oli kõige kiirem DocumentFragment.
See oli appendChild meetodist umbes 17,2% kiirem.
Kõige aeglasem oli replaceChildren.

## Elav ja staatiline kollektsioon

| Kollektsioon | Eemaldas | Jäi alles |
| getElementsByClassName | 5 | 5 |
| querySelectorAll | 10 | 0 |

Elav kollektsioon muutub eemaldamise ajal.
Seetõttu jääb iga teine element alles.
Staatiline kollektsioon ei muutu tsükli ajal.
Kõik kümme elementi eemaldati.

## Järeldus

Olek ja vaade peavad olema eraldi.
Vaade uueneb oleku põhjal.
Minu testis oli DocumentFragment kõige kiirem.
Elava kollektsiooni muutmisel tuleb arvestada,
et selle pikkus muutub tsükli ajal.