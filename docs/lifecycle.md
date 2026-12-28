# C11 Ex6 – Konto elutsükkel
## 1. Parooli vahetamine
| Katse | Tulemus |
| Vale vana parool | false, 403 |
| Õige vana parool | true |
| Kustutatud sessioonid | 3 |
| Uus sessioon | uus-sessioon |

Vale vana parooli korral ei muudetud kasutaja andmeid.
Õige vana parooli korral salvestati uus parooliräsi, kustutati kolm vana sessiooni ja loodi uus sessioon.
Vana parooli kontrollimine on vajalik, sest ainult aktiivne sessioon ei tõesta, et kasutaja on konto tegelik omanik.

## 2. Parooli taastamine
| Näitaja | Tulemus |
| Taastamislingi kehtivus | 10 minutit |
| Aegunud märk | expired |
| Tühistatud vanad märgid | 2 |

Parooli taastamiseks kasutatakse eelmises ülesandes loodud märgihoidlat.
Taastamismärk on ühekordne ja aegub 10 minutiga.
Uue taastamislingi väljastamisel tuleb vanad lingid tühistada.
Kasutajale antakse ühesugune vastus sõltumata konto olemasolust.

## 3. TOTP kontroll
| Katse | Tulemus |
| Praeguse ajaakna kood | true |
| Eelmise ajaakna kood | true |
| Kahe ajaakna tagune kood | false |
| Juba kasutatud kood | true |

TOTP genereerib jagatud saladuse ja kellaaja põhjal kuuekohalise koodi.
Ühe ajaakna pikkus on 30 sekundit.
Eelmise ajaakna koodi lubamine aitab arvestada seadmete kellade erinevusega.
Samas suurendab pikem lubatud ajavahemik rünnaku võimalust.
Juba kasutatud kood tuvastatakse, et vältida selle korduvkasutamist.

## 4. Turvaline suunamine
| Sihtkoht | Ohutu |
| /orders/42 | true |
| https://kuri.ee | false |
| //kuri.ee | false |
| /\kuri.ee | false |

Kõik kolm ohtlikku suunamist lükati tagasi.
Lubatakse ainult rakendusesiseseid ohutuid teid.
Ohtliku sihtkoha korral kasutatakse vaikimisi avalehte.
Kasutaja autentimise olekut küsitakse serverilt GET /api/me päringuga, sest JavaScript ei saa HttpOnly küpsist lugeda.

## 5. Konto kustutamine
| Andmed | Tegevus |
| Sessioonid | Kustutatakse esimesena |
| Isikuandmed ja e-post | Kustutatakse |
| Parool ja autentimisvõtmed | Kustutatakse |
| Ostude seos isikuga | Anonümiseeritakse |
| Vajalik isikuta tehinguinfo | Säilitatakse |

### Ostudega konto
Katse tulemus: canFullyDelete = false.
Koostatud plaani järgi eemaldatakse isikuandmed ja säilitatakse vajalik isikuta tehinguinfo.

### Ostudeta konto
Katse tulemus: canFullyDelete = true.
Koostatud plaani järgi kustutatakse sessioonid, isikuandmed, autentimisandmed ja konto.
Sessioonid kustutatakse esimesena, et kasutaja ei saaks kustutamise ajal enam aktiivse sessiooniga süsteemi kasutada.

## 6. Kokkuvõte
Selles ülesandes õppisin parooli vahetamist, konto taastamist, TOTP kasutamist, turvalist suunamist ja konto kustutamise planeerimist.
Kõik kontrollitud mehhanismid töötasid edukalt.
Kontrollkäsk: node materials/check-lifecycle.js
Tulemus: 41 kontrolli OK.
