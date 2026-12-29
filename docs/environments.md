# C15 – Keskkonnad ja majutuse valik
## 1. Keskkonnad
| Keskkond | Kasutus |
| Development | Rakenduse arendamine |
| Test | Rakenduse testimine |
| Production | Rakenduse kasutamine klientide poolt |
Testisin Expressi käitumist development ja production keskkonnas.
| Keskkond | HTTP staatus | Vastuse suurus | Veainfo (stack trace) |
| Development | 500 | 1117 B | Jah |
| Production | 500 | 148 B | Ei |

Mõlemas keskkonnas tekkis sama viga, aga production keskkonnas ei saadetud kasutajale stack trace'i.

## 2. Keskkonnamuutujad
Production keskkonnas kasutati porti 8080, logimise taset info ja vahemälu.
Kui SESSION_SECRET puudus, tekkis viga.
| Muutuja | Vaikeväärtus lubatud |
| PORT | Jah |
| LOG_LEVEL | Jah |
| NODE_ENV | Jah |
| SESSION_SECRET | Ei |
| DB_PASSWORD | Ei |
| API_KEY | Ei |

Paroole ja salajasi võtmeid ei tohi panna otse lähtekoodi.

## 3. Majutuse võrdlus
| Omadus | PaaS | VPS | Edge |
| Minu ülesanded | 2 | 9 | 1 |
| Teenusepakkuja ülesanded | 7 | 0 | 8 |
| Serveri haldamine | Teenusepakkuja | Mina | Teenusepakkuja |
| Uuendused | Teenusepakkuja | Mina | Teenusepakkuja |
| Hind | Sõltub paketist | Serveri hind | Sõltub kasutusest |
| Kasutusnäide | Veebirakendus | Serveri õppimine | Väike API |

Ülesannete arv põhineb katses kasutatud mudelil.

## 4. Majutuse valik
| Olukord | Majutus |
| Serveri haldamise õppimine | VPS |
| Üks arendaja ja lihtne rakendus | Edge |
| Failisüsteemi kasutamine | PaaS |
| Meeskonnaga arendamine | PaaS |

Piletikassa projekti jaoks valiksin PaaS-i, sest siis ei pea ise serverit ja operatsioonisüsteemi haldama. Saan rohkem aega kasutada rakenduse arendamiseks.

## 5. Kokkuvõte
Katse tegin kohalikus keskkonnas. Võrdlesin Expressi veavastuseid, kontrollisin keskkonnamuutujaid ja erinevaid majutuse võimalusi.
Kõik 24 kontrolli läbiti edukalt.