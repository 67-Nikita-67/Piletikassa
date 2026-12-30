# C16 – Avalik rakendus ja logi
## 1. Tervisekontroll
Kontrollisin rakenduse käitumist kolme erineva andmebaasi olekuga. Katse toimus kohalike TCP-ühendustega.
| Andmebaas | Ajapiir | Alive | Ready | Aeg |
| Terve | Puudub | alive | 200 | 1 ms |
| Terve | 400 ms | alive | 200 | 1 ms |
| Keeldub | Puudub | alive | 503 | 0 ms |
| Keeldub | 400 ms | alive | 503 | 0 ms |
| Vaikib | Puudub | alive | timeout | 1511 ms |
| Vaikib | 400 ms | alive | 503 | 412 ms |

Kui andmebaas ei vastanud, ei saanud rakendus ilma ajapiirita tulemust. Ajapiiriga tagastas rakendus 503 vastuse 412 ms jooksul.
Koormusjaotur saab 503 vastuse korral rakenduse liiklusest eemaldada. Alive kontroll näitas, et protsess oli endiselt elus.

## 2. Taastumine
Pärast andmebaasi taastumist töötasid mõlemad sõltuvused uuesti.
| Sõltuvus | Tulemus |
| db | ok |
| queue | ok |

Igal sõltuvusel peab olema eraldi ajapiir, sest siis saab teada, milline teenus ei vasta.

## 3. Turvaline logimine
Kontrollisin tundlike andmete eemaldamist logidest.
| Väli | Tulemus |
| Email | Eemaldatud |
| Password | Eemaldatud |
| Authorization | Eemaldatud |
| Card | Eemaldatud |
| UserId | Alles |
| RequestId | Alles |

Tundlikud andmed eemaldati ka pesastatud objektidest. Logi salvestati JSON-vormingus.
RequestId aitab leida ühe päringuga seotud logiridu. UserId aitab tuvastada kasutajaga seotud probleeme ilma tema e-posti või parooli logimata.

## 4. Logimise tasemed
| Keskkond | Logimise tase |
| Development | debug |
| Production | info |
Info tasemega ei salvestatud debug-rida. Logisse jäi ainult üks rida.
Production keskkonnas ei ole vaja salvestada kõiki debug-teateid, sest need võtavad ruumi ja raskendavad vigade leidmist.

## 5. Kokkuvõte
Katsetasin tervisekontrolli, ajapiiri, sõltuvuste taastumist ja turvalist logimist.
Kõik 21 kontrolli läbiti edukalt.