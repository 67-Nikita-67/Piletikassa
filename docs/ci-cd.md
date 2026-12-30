# C15 – CI/CD ja saladused
## 1. CI/CD töövoog
Katsetasin CI/CD töövoogu eduka ja ebaõnnestunud testiga.
| Etapp | Edukas töövoog | Ebaõnnestunud töövoog |
| npm ci | OK | OK |
| Lint | OK | OK |
| Testid | OK | Viga |
| Audit | OK | Ei käivitatud |
| Build | OK | Ei käivitatud |
| Deploy | OK | Ei käivitatud |

Kui testid ebaõnnestusid, jäid kolm järgmist etappi käivitamata.

## 2. Juurutamise tingimused
| Haru | Testid | Kinnitus | Juurutamine |
| feature | OK | – | Ei |
| main | Viga | – | Ei |
| main | OK | Ei | Ei |
| main | OK | Jah | Jah |
| main (staging) | OK | Pole vajalik | Jah |

Production keskkonda juurutamiseks peavad testid olema edukad ja kinnitus olemas.

## 3. Töövoo kontroll
Esimesel katsel ei töötanud töövoo kontroll õigesti. Parandasin kontrollimise funktsiooni failis deploy/ci.js.
Pärast parandamist kontrollisin kahte töövoogu.
| Töövoog | Tulemus | Vigade arv |
| Korrektne | true | 0 |
| Puudulik | false | 2 |

Puudulikus töövoos puudusid needs ja environment.

## 4. Funktsioonilipud
Katsetasin uue funktsiooni lubamist 10% kasutajatele.
| Omadus | Tulemus |
| Kasutajate arv | 1000 |
| Määratud protsent | 10% |
| Funktsiooni saanud kasutajad | 93 |
| Tegelik osakaal | 9,3% |
| Aegunud funktsioonilipud | 2 |

Korduva kontrolli korral sai sama kasutaja sama tulemuse.
Aegunud funktsioonilipud olid new_checkout ja dark_theme. Vanad lipud tuleb üle vaadata ja vajadusel eemaldada.

## 5. Saladuste hoidmine
| Asukoht | Kes võib saladust näha | Sobivus |
| Lähtekood | Koodile ligipääsuga kasutajad | Ei sobi |
| Git-ajalugu | Repositooriumile ligipääsuga kasutajad | Ei sobi |
| Docker ENV | Kujutisele ligipääsuga kasutajad | Ei sobi |
| Docker ARG | Ehituse andmetele ligipääsuga kasutajad | Ei sobi |
| GitHub Secrets | Lubatud töövood | Sobib |
| Azure Key Vault | Lubatud kasutajad ja rakendused | Sobib |

Dockerfile'i kontroll leidis kaks võimalikku saladust: SESSION_SECRET ja NPM_TOKEN.

## 6. Docker-kujutise kontroll
| Kontroll | Tulemus |
| Saladus halva kujutise ajaloos | true |
| Saladus halva kujutise konfiguratsioonis | true |
| Saladus puhta kujutise ajaloos | false |
| Saladus puhta kujutise konfiguratsioonis | false |
| Saladuse kasutamine käivitamisel | true |

Katse jaoks kasutasin testväärtust, mitte päris salasõna.
Parem lahendus on anda saladus rakendusele konteineri käivitamisel, mitte kirjutada seda Dockerfile'i.

## 7. Saladuse lekkimine
Kui saladus lekib, tuleb:
- Vahetada saladus uue vastu.
- Tühistada vana saladus.
- Kontrollida logisid ja ligipääsu.
- Eemaldada saladus lähtekoodist.

Ainult saladuse kustutamisest ei piisa, sest see võib jääda Git-ajalukku või Docker-kujutisse.

## 8. Kokkuvõte
Piletikassa projektis kasutaksin automaatseid teste enne juurutamist, production keskkonna kinnitamist ja eraldi saladuste hoidmist.
CI/CD töövoogu kontrollisin kohalikus keskkonnas. Docker-kujutiste kontroll toimus päriselt Dockeris, kuid GitHub Actionsis juurutamist ei käivitanud.
Pärast vea parandamist läbiti kõik 20 kontrolli edukalt.