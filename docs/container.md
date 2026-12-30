# C15 – Konteiner ja korratav ehitus
## 1. Dockerfile ja kihtide järjekord
Võrdlesin tavalist Dockerfile'i ja multistage Dockerfile'i.
Tavalises Dockerfile'is kopeeritakse rakenduse kood enne sõltuvuste paigaldamist. Koodi muutmisel tuleb sõltuvused uuesti paigaldada.
Multistage Dockerfile'is paigaldatakse sõltuvused enne rakenduse koodi kopeerimist. Nii saab kasutada Docker vahemälu.
Arvutusmudelis võttis ehitus vahemäluga 2 sekundit ja ilma vahemäluta 42 sekundit.

## 2. Docker-kujutiste suurused
| Kujutis | Suurus |
| Tavaline | 1662,19 MB |
| Multistage | 240,68 MB |

Multistage kujutis oli umbes 6,91 korda väiksem. Lõplikus kujutises ei ole vaja kõiki ehitamiseks kasutatud faile.

## 3. Ehituse kiirus
| Ehitus | Aeg |
| Tavaline Dockerfile | 28,302 s |
| Esimene multistage ehitus | 8,776 s |
| Teine multistage ehitus | 1,455 s |

Teine multistage ehitus oli umbes 6 korda kiirem kui esimene.
npm ci kiht võeti vahemälust, sest sõltuvused ei muutunud.

## 4. Dockerignore
| Omadus | Ilma .dockerignore failita | .dockerignore failiga |
| Andmete maht | 3 868 008 B | 48 008 B |
| Failide arv | 7 | 4 |
| Välistatud failid | 0 | 3 |

Arvutusmudelis vähenes ehituse kontekst 3 820 000 baidi võrra.
Dockerignore aitab vältida mittevajalike failide saatmist Dockerile.

## 5. npm install ja npm ci
| Omadus | npm install | npm ci |
| Kasutus | Arendus | CI/CD |
| package-lock.json | Ei ole kohustuslik | Kohustuslik |
| Lock-faili muutmine | Võimalik | Ei |
| Sõltuvuste versioonid | Võivad muutuda | Lock-faili järgi |
| Olemasolev node_modules | Võib alles jääda | Eemaldatakse |
| Korratav ehitus | Vähem kindel | Kindlam |

Dockeris kasutasin npm ci käsku, et sõltuvuste versioonid oleksid igal ehitusel samad.

## 6. Tervisekontroll
Käivitasin Docker-konteineri ja kontrollisin /health aadressi.
| Omadus | Tulemus |
| State | ok |
| Version | v-container |
| Environment | production |

Rakendus töötas konteineris edukalt.

## 7. Kokkuvõte
Multistage Dockerfile vähendas kujutise suurust ja vahemälu kasutamine kiirendas korduvat ehitamist. Piletikassa projekti jaoks kasutaksin multistage Dockerfile'i, npm ci käsku ja .dockerignore faili.
Kõik 13 kontrolli läbiti edukalt.