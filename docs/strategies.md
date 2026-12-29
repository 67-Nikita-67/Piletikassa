# C15 – Juurutamise strateegiad
## 1. Juurutamise strateegiate võrdlus
Katses oli kokku 10 000 kasutajat.
| Strateegia | Mõjutatud kasutajad | Osakaal |
| Big bang | 10 000 | 100% |
| Blue-green | 1000 | 10% |
| Canary | 500 | 5% |

Canary strateegia puhul mõjutab vigane versioon väiksemat osa kasutajatest.
Mudelis oli kiirema vea avastamise korral mõjutatud ainult 100 kasutajat ehk 1%.

## 2. Git-põhine juurutamine
Tegin kohaliku Git-repositooriumiga juurutamise katse.
| Tegevus | Tulemus |
| Esimene versioon | v1 |
| Sama commit | true |
| Uus versioon | v2 |
| Tagasipööramine | v1 |
| Eraldi haru loomine | v2 |
| Harude ühendamine | v3 |
| Main-haru uus versioon | v4 |
| Tag'i versioon | v3 |

Eraldi harus tehtud muudatused ei mõjutanud kohe main-haru. Pärast merge'i muutus versioon v3-ks. Tag jäi versiooni v3 juurde ka pärast uue versiooni loomist.

## 3. Juurutamise takistused
Katse näitas kolme probleemi:
- Kommitimata muudatused.
- package-lock.json fail puudub.
- Testid ei ole edukad.

Sellises olukorras ei tohiks uut versiooni juurutada.

## 4. Juurutamise viiside võrdlus
| Viis | Korratav | Tagasipööramine | Risk |
| Käsitsi | Ei | Vana versiooni kopeerimine | Suur |
| Git | Jah | Eelmine commit | Keskmine |
| Konteiner | Jah | Eelmine kujutis | Väiksem |
| Big bang | Jah | Vana versiooni taastamine | Suur |
| Blue-green | Jah | Vana keskkonna kasutamine | Väiksem |
| Canary | Jah | Liikluse suunamine vanale versioonile | Väiksem |

## 5. Piletikassa projekti valik
Piletikassa jaoks valiksin canary strateegia, sest vigase uuenduse korral mõjutab see vähem kasutajaid. Piletite ostmisel on oluline, et süsteem töötaks ka uuendamise ajal.

## 6. Kokkuvõte
Katsetasin erinevaid juurutamise strateegiaid, Git-versioone, harusid ja tagasipööramist. Git-katse toimus kohalikus keskkonnas, ilma päris serverisse juurutamiseta.
Kõik 15 kontrolli läbiti edukalt.