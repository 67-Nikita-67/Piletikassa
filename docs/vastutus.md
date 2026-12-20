# Ülesanne 3 - Vastutuse jaotus
## Klassifikatsioon
| # | Rakenduse osa | Klient | Server | Põhjendus |
| 1 | Sündmuste nimekirja kuvamine | Jah | Ei | Klient kuvab kasutajale serverist saadud andmed. |
| 2 | Kuupäevavälja vorming | Jah | Jah | Klient aitab kuupäeva sisestada ja server kontrollib selle õigsust. |
| 3 | Vabade kohtade filtri rakendamine | Jah | Jah | Klient saab filtreerida laaditud andmeid, aga serveril on kõige uuemad andmed. |
| 4 | Kontroll, kas väli on täitmata | Jah | Jah | Klient näitab veateadet ja server kontrollib, et vigaseid andmeid ei salvestata. |
| 5 | Kontroll, kas sündmus on välja müüdud | Jah | Jah | Klient näitab kohtade seisu, aga lõpliku kontrolli teeb server. |
| 6 | Kontroll, kas kasutaja on sisse logitud | Jah | Jah | Klient näitab kasutaja olekut, aga server kontrollib kasutaja sessiooni. |
| 7 | Kontroll, kas kasutaja on sündmuse korraldaja | Ei | Jah | Server peab kontrollima kasutaja õigusi. |
| 8 | Ootejärjekorra koha arvutamine | Ei | Jah | Server teab kõikide kasutajate järjekorda. |
| 9 | Saaliplaani kohtade genereerimine | Ei | Jah | Server loob õiged kohad ja salvestab need andmebaasi. |
| 10 | Müügiaruande arvutamine | Ei | Jah | Serveril on kõik müügiandmed. |
| 11 | Laaditud tabeli sortimine | Jah | Ei | Klient saab olemasolevaid andmeid ise sortida. |
| 12 | Andmebaasi parool | Ei | Jah | Andmebaasi parool peab olema ainult serveris. |

## Kolm asja, mis ei tohi kunagi kliendile jõuda
1. Andmebaasi parool - sellega saaks võõras inimene andmebaasile ligi.
2. Serveri salajased API võtmed - keegi teine saaks neid kasutada.
3. Teiste kasutajate privaatsed andmed - kasutaja ei tohi näha andmeid, millele tal pole õigust.

## Kolm rünnakut
| Rünnak | Kuidas | Miks serveripoolne kontroll aitab |
| Hinna muutmine | Kasutaja muudab kliendis pileti hinda. | Server võtab õige hinna andmebaasist. |
| Võõra sündmuse muutmine | Kasutaja proovib muuta sündmust, mille korraldaja ta ei ole. | Server kontrollib kasutaja õigusi. |
| Sama koha korduv ostmine | Kasutaja saadab mitu ostusoovi sama koha kohta. | Server kontrollib koha saadavust ja lubab ainult ühe eduka ostu. |