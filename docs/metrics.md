# C16 – Vearaportid ja mõõdikud
## 1. Päris serveri mõõtmine
Tegin kohaliku serveri vastu 100 HTTP-päringut.
| Mõõdik | Tulemus |
| Päringute arv | 100 |
| Vigade arv | 4 |
| Veamäär | 4% |
| Keskmine | 6 ms |
| p50 | 0 ms |
| p95 | 2 ms |
| p99 | 133 ms |
| Maksimaalne aeg | 133 ms |

p50 oli pärast ümardamist 0 ms. p99 näitas aeglasi päringuid paremini kui keskmine vastuseaeg.

## 2. Protsentiilide võrdlus
Katsetasin kahte erinevat päringute mudelit.
| Mõõdik | 9 kiiret ja 1 aeglane | 19 kiiret ja 1 aeglane |
| Päringute arv | 10 | 20 |
| Keskmine | 209 ms | 110 ms |
| p50 | 10 ms | 10 ms |
| p95 | 2000 ms | 10 ms |
| p99 | 2000 ms | 2000 ms |
| Maksimaalne aeg | 2000 ms | 2000 ms |

Keskmine vastuseaeg ei näita alati aeglaste päringute probleemi. Kui aeglasi päringuid oli 5%, näitas p95 ainult 10 ms, aga p99 näitas 2000 ms.

## 3. Automaatsed hoiatused
| Päringuid | Veamäär | p95 | Hoiatus |
| 500 | 1% | 180 ms | Ei |
| 500 | 12% | 180 ms | Jah |
| 500 | 1% | 900 ms | Jah |
| 3 | 33% | 900 ms | Ei |

Kolmest päringust ei piisa olukorra hindamiseks. Väikese päringute arvu korral võib üks viga anda väga suure veaprotsendi.

## 4. Vearaportite grupeerimine
| Omadus | Tulemus |
| Veateateid kokku | 101 |
| Erinevaid gruppe | 2 |
| Saadetud testteateid | 4 |
| Esimese grupi vead | 100 |

Erinevate ostu ID-dega vead grupeeriti kokku. Sõrmejälg ei sisaldanud muutuvat ID-d ega räsi.
Nii ei ole vaja iga korduva vea kohta eraldi teadet saata.

## 5. Logi ja vearaporti võrdlus
| Omadus | Logi | Vearaport |
| Sisu | Rakenduse sündmused | Vead |
| Kasutus | Päringu uurimine | Probleemide leidmine |
| Grupeerimine | Tavaliselt puudub | Sarnased vead koos |
| RequestId | Jah | Jah |
| Hoiatused | Vajab eraldi reegleid | Võimalik automaatselt |
| Andmete kaitse | Tundlikud väljad eemaldatakse | Tundlikud väljad eemaldatakse |

## 6. Vearaporti kontekst
Vearaportisse jäid järgmised andmed:
- requestId: r-1
- route: /api/orders
- userId: 42

E-post ja parool eemaldati.

## 7. Neli kuldset signaali
| Signaal | Tähendus |
| Latency | Vastuseaeg |
| Traffic | Päringute arv või sagedus |
| Errors | Vigade arv või määr |
| Saturation | Ressursside koormus |

Piletikassa projektis jälgiksin kõiki nelja signaali, et märgata probleeme enne kasutajate kaebusi.

## 8. Kokkuvõte
Mõõtsin päris HTTP-päringuid ning katsetasin protsentiile, automaatseid hoiatusi ja vearaportite grupeerimist. Vearaportite teated koguti kohalikus katses, päris e-kirju ei saadetud.
Kõik 20 kontrolli läbiti edukalt.