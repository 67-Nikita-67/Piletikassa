# C14 Ex6 – Seire, skaleerimine ja kulud
## 1. Eesmärk
Ülesande eesmärk oli uurida rakenduse seiret, proovivõttu, automaatskaleerimist, skaleerimise takistusi ning pilveteenuste kulude arvutamist.
## 2. Proovivõtt
Proovivõtt ehk sampling võimaldab salvestada ainult osa rakenduse sündmustest. See aitab vähendada seireandmete mahtu.
Katsetasin olukorda, kus rakendusel oli 100 000 päringut ja proovivõtu määr oli 5%.
| Näitaja | Tulemus |
| Tegelik sündmuste arv | 100 000 |
| Proovivõtu määr | 5% |
| Salvestatud sündmused | 5 000 |
| itemCount | 20 |
| Naiivne loend | 5 000 |
| Korrigeeritud loend | 100 000 |
Arvutused:
- 100 000 × 0,05 = 5 000.
- 100 / 5 = 20.
- 5 000 × 20 = 100 000.

Ilma itemCount väärtuseta näitaks seiresüsteem tegelikust sündmuste arvust palju väiksemat tulemust.

## 3. Loendamise viga
Võrdlesin loendamise viga proovivõtuga ja ilma proovivõtuta.
| Proovivõtu määr | Naiivse loendamise viga |
| 5% | 95% |
| 100% | 0% |

Proovivõtu korral tuleb arvestada, mitu tegelikku sündmust iga salvestatud kirje esindab.
Olulised vead ja hoiatused on mõistlik säilitada täies mahus, et probleemide uurimiseks vajalik informatsioon ei läheks kaduma.

## 4. Automaatskaleerimine

Automaatskaleerimine võimaldab muuta rakenduse eksemplaride arvu vastavalt koormusele.
Kasutasin järgmisi lähteandmeid:
| Parameeter | Väärtus |
| Eksemplari käivitusaeg | 3 minutit |
| Andmebaasiühendusi eksemplari kohta | 10 |
| Lubatud andmebaasiühendusi | 50 |

Kontrollisin kolme automaatskaleerimise reeglit.
| Reegel | Min | Max | Skaleerimise jahtumisajad | Vigu |
| Careless | 1 | Puudub | 0 ja 0 min | 4 |
| Careful | 2 | 4 | 5 ja 10 min | 0 |
| Wide | 2 | 6 | 5 ja 10 min | 1 |
Ainult Careful reegel läbis kõik kontrollid.

## 5. Halva skaleerimisreegli probleemid
Esimese reegli puhul tuvastasin neli probleemi:
1. Jahtumisaeg oli lühem kui eksemplari käivitusaeg.
2. Eksemplaride eemaldamine ei olnud piisavalt aeglane.
3. Üks eksemplar tähendab võimalikku seisakut.
4. Maksimaalne eksemplaride arv puudus, mistõttu võivad kulud kasvada.
Jahtumisaeg ehk cooldown on vajalik selleks, et süsteem jõuaks pärast skaleerimist stabiliseeruda.
Ilma piisava jahtumisajata võib süsteem luua või eemaldada eksemplare liiga kiiresti.

## 6. Andmebaasiühenduste piirang
Kolmandas skaleerimisreeglis oli maksimaalne eksemplaride arv kuus.
Igal eksemplaril oli kümme andmebaasiühendust.
Arvutus:
6 × 10 = 60 ühendust.
Andmebaas võimaldas maksimaalselt 50 ühendust.
60 ühendust ületas lubatud piiri kümne võrra. Seetõttu ei läbinud see reegel kontrolli.
Skaleerimisel tuleb arvestada lisaks serverite võimsusele ka andmebaasi võimalustega.

## 7. Maksimaalne kuukulu
Arvutasin nelja pidevalt töötava eksemplari maksimaalse kuukulu.
Lähteandmed:
- Maksimaalselt 4 eksemplari.
- Ühe eksemplari päevahind 0,40 eurot.
- Arvestusperiood 30 päeva.
Arvutus:
4 × 0,40 × 30 = 48 eurot.
**Maksimaalne arvutuslik eksemplaride kuukulu: 48 eurot.**
See piir kirjeldab ainult mudelis arvestatud eksemplaride kulu, mitte kogu Azure'i arvet.

## 8. Vertikaalne ja horisontaalne skaleerimine
| Omadus | Vertikaalne | Horisontaalne |
| Põhimõte | Võimsam server | Rohkem servereid |
| Protsessor | Suurendatakse võimsust | Töö jagatakse eksemplaride vahel |
| Mälu | Suurendatakse mälu | Igal eksemplaril on oma mälu |
| Kasutus | Ressursimahukam üksikpäring | Rohkem samaaegseid päringuid |
| Piirang | Serveri maksimaalne suurus | Rakenduse jagatud oleku haldamine |
| Käideldavus | Üks server võib rikkuda | Võimalik kasutada reservi |

Piletikassa rakenduse puhul sobib horisontaalne skaleerimine suure samaaegsete kasutajate arvu korral, kui rakenduse olek on eksemplaridest eraldatud.

## 9. Skaleerimise takistused
Võrdlesin olekuga ja olekuta rakenduse mudelit.
| Rakenduse tüüp | Skaleerub | Takistusi |
| Stateful | Ei | 2 |
| Stateless | Jah | 0 |

Olekuga rakenduse puhul tuvastasin kaks takistust:
- Kasutaja seanss asub ühe eksemplari mälus.
- Failid asuvad ühe eksemplari kohalikul kettal.
Horisontaalse skaleerimise jaoks on mõistlik hoida seansse ühises hoidlas ja faile objektihoidlas.

## 10. Kleepuv seanss
Kleepuv seanss ehk sticky session suunab kasutaja päringud samale serveri eksemplarile.
Tuvastasin neli probleemi:
1. Kasutajad ei pruugi jaguneda eksemplaride vahel võrdselt.
2. Eksemplari taaskäivitamisel võivad selle kasutajad välja logida.
3. Automaatskaleerimine ei lahenda kohalikus mälus asuvate seansside probleemi.
4. Eksemplari eemaldamisel võivad kasutajate seansid katkeda.
Kleepuv seanss võib probleemi ajutiselt peita, kuid ei muuda kohalikus mälus hoitavaid seansse automaatselt skaleeruvaks.

## 11. Vajalike eksemplaride arv
Kasutasin mudelit, kus üks eksemplar suudab teenindada 100 päringut sekundis ning lisaks kasutatakse ühte reservis olevat eksemplari.
| Päringuid sekundis | Ühe eksemplari võimsus | Vajalikke eksemplare |
| 1 | 100 | 2 |
| 500 | 100 | 6 |

500 päringu korral on vaja viit töötavat eksemplari ja ühte reserveksemplari.
Reserv on vajalik teenuse töö jätkamiseks serveri rikke, rakenduse uuendamise või planeeritud hoolduse korral.

## 12. Eelarve kontroll
Eelarvehoiatus aitab jälgida pilveteenuste kulusid.
Hoiatus ei peata teenust automaatselt.
Teenuse automaatseks peatamiseks tuleb kasutada eraldi lahendust.
Tudengikonto puhul võib krediidi lõppemine teenused peatada, kui tellimusel kehtib kululimiit.
Katsetuse lõpus tuleb mittevajalikud ressursid eemaldada. Selleks on kasulik kustutada terve katsetuse ressursirühm.

## 13. Kuu kulude arvutamine
Kasutasin järgmisi näidisandmeid:
- App Service: 0,40 eurot päevas.
- Andmebaas: 0,50 eurot päevas.
- Salvestusmaht: 50 GB.
- Salvestuse hind: 0,018 eurot GB kohta kuus.
- Väljuv liiklus: 300 GB.
- Mudelis tasuta väljuv liiklus: 100 GB.
- Tasulise väljuva liikluse hind: 0,081 eurot GB kohta.

Teenuste maksumus:
(0,40 + 0,50) × 30 = 27 eurot.
Salvestuse maksumus:
50 × 0,018 = 0,90 eurot.
Väljuva liikluse maksumus:
(300 − 100) × 0,081 = 16,20 eurot.
| Kulu | Väljuva liiklusega | Ilma väljuva liikluseta |
| Teenused | 27,00 € | 27,00 € |
| Salvestus | 0,90 € | 0,90 € |
| Väljuv liiklus | 16,20 € | 0,00 € |
| Kokku | 44,10 € | 27,90 € |

Väljuv liiklus moodustas ligikaudu 36,7% kogu arvutuslikust kuukulust.
Kõik kulud arvutati õppemudeli näidishindade põhjal. Tegelikku Azure'i kasutusarvet ega pilveressursside koormust ei mõõdetud.

## 14. Testimine
Käivitasin kontrollskripti:
`node materials/check-monitoring.js`
Tulemused:
- Proovivõtuga salvestati 5 000 sündmust.
- Korrigeeritud loend oli 100 000 sündmust.
- Naiivse loendamise viga oli 95%.
- Halvas skaleerimisreeglis tuvastati 4 probleemi.
- Sobivas skaleerimisreeglis probleeme ei olnud.
- Liiga suure maksimumiga reeglis oli 1 probleem.
- Maksimaalne eksemplaride kuukulu oli 48 eurot.
- Arvutuslik kuukulu koos väljuva liiklusega oli 44,10 eurot.
- Ilma väljuva liikluseta oli kuukulu 27,90 eurot.
**31 kontrolli OK.**

## 15. Kokkuvõte
Ülesande käigus õppisin proovivõtuga seireandmete korrektset loendamist, automaatskaleerimise reeglite hindamist ning pilveteenuste kulude arvutamist.
Piletikassa rakenduse skaleerimisel tuleb arvestada kasutajaseansside, failide hoidmise, andmebaasiühenduste ja väljuva võrguliikluse kuludega.
Katsetused ja arvutused viisin läbi kohalikus JavaScripti mudelis. Kõik 31 automaatset kontrolli läbiti edukalt.