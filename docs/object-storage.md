# C14 Ex4 – Objektihoidla ja saladused
## 1. Eesmärk
Ülesande eesmärk oli uurida Azure Blob Storage'i ligipääsutasemeid, SAS-märke, salvestustasemeid ning turvalisi ühendusviise.
Katsete tegemiseks kasutasin kohalikku Azurite'i emulaatorit Dockeris.
## 2. Objektihoidla ligipääsutasemed
Azure Blob Storage'is saab määrata erinevaid ligipääsutasemeid.
| Tase | Faili anonüümne lugemine | Anonüümne failide loetelu |
| Private | Keelatud | Keelatud |
| Blob | Lubatud | Keelatud |
| Container | Lubatud | Lubatud |

Vaikimisi peab privaatsete andmete hoidla olema suletud anonüümsele ligipääsule.

## 3. Anonüümse ligipääsu kontroll
Azurite'i emulaatoris kontrollisin erinevaid ligipääsutasemeid HTTP-päringutega.
| Katse | HTTP vastus | Tulemus |
| Privaatse faili lugemine | 403 | Keelatud |
| Avaliku faili lugemine | 200 | Lubatud |
| Blob-tasemel failide loetelu | 403 | Keelatud |
| Container-tasemel failide loetelu | 200 | Lubatud |

Kõik tulemused vastasid ootustele.
Blob-tasemel saab kasutaja faili lugeda, kui ta teab selle aadressi. Container-tasemel saab kasutaja vaadata ka failide loetelu.
Avalikku ligipääsu ei tohi kasutada privaatsete piletite, arvete ega kasutajate isikuandmete jaoks.

## 4. SAS-märkide kontroll
SAS ehk Shared Access Signature võimaldab anda ajaliselt ja õigustega piiratud ligipääsu failidele.
Kontrollisin nelja olukorda.
| Katse | HTTP vastus | Tulemus |
| Kehtiv SAS-märk | 200 | Lugemine lubatud |
| Aegunud SAS-märk | 403 | Ligipääs keelatud |
| Lugemismärgiga kirjutamine | 403 | Kirjutamine keelatud |
| Kirjutamisõigusega märk | 201 | Fail edukalt loodud |

SAS-märk võimaldab anda ligipääsu privaatsele failile ilma konto põhivõtit kasutajale andmata.
Aegunud märk ei võimaldanud enam failile ligi pääseda.

## 5. SAS-poliitika
| Tegevus | Õigused | Kehtivusaeg |
| Allalaadimine | r | 5 minutit |
| Testitud üleslaadimine | cw | 20 minutit |

Õiguste tähendused:
- r – lugemine
- c – loomine
- w – kirjutamine

SAS-märgile tuleb anda ainult vajalikud õigused ja võimalikult lühike sobiv kehtivusaeg.
Piletikassa rakenduses saab näiteks kasutada viieminutilist lugemisõigusega SAS-märki pileti allalaadimiseks.

## 6. Ligipääsuviiside võrdlus
| Ligipääsuviis | Mida saab kasutaja teha |
| Private | Anonüümselt puudub ligipääs |
| Blob | Lugeda teadaoleva aadressiga faili |
| Container | Lugeda faile ja vaadata loetelu |
| SAS lugemisõigusega | Lugeda faili märgi kehtivusajal |
| SAS kirjutamisõigusega | Luua või kirjutada faili vastavalt antud õigustele |
| Aegunud SAS | Failile ligi ei pääse |

Võrreldes C13 ülesandes kasutatud Firebase'i allalaadimislingiga on SAS-i eelis määratud kehtivusaeg ja võimalus õigusi täpsemalt piirata.

## 7. Salvestustasemed
Azure Blob Storage võimaldab valida salvestustaseme vastavalt failide kasutussagedusele.
| Tase | Minimaalne arvestusperiood mudelis | Ligipääsu kiirus |
| Hot | 0 päeva | Kohe |
| Cool | 30 päeva | Kohe |
| Cold | 90 päeva | Kohe |
| Archive | 180 päeva | Taastamine võib võtta tunde |

Hot-tase sobib sageli kasutatavatele failidele.
Cool ja Cold sobivad harvem kasutatavatele failidele.
Archive sobib pikaajaliseks säilitamiseks, kui failidele ei ole vaja kohe ligi pääseda.

## 8. Enneaegse kustutamise kulu
Võrdlesin olukorda, kus faili hoitakse ainult kaks päeva.
| Salvestustase | Tegelik aeg | Arvestatav aeg | Enneaegse kustutamise lisakulu |
| Hot | 2 päeva | 2 päeva | Ei |
| Cool | 2 päeva | 30 päeva | Jah |

Cool-tasemel võib faili enneaegne kustutamine tekitada lisakulu ülejäänud minimaalse säilitusperioodi eest.
See näitab, et madalama salvestushinnaga tase ei ole alati lühiajaliseks kasutamiseks odavam.
Tegemist oli arvutusliku mudeliga, mitte tegeliku Azure'i arvega.

## 9. Ühenduse turvalisuse astmed
| Aste | Ühendusviis | Saladuste arv mudelis |
| 1 | Võti otse koodis | 1 |
| 2 | Keskkonnamuutuja | 1 |
| 3 | Key Vault | 1 |
| 4 | Hallatud identiteet | 0 |

Kõige ebaturvalisem lahendus on hoida võtit otse lähtekoodis.
Keskkonnamuutuja võimaldab saladuse lähtekoodist eemaldada.
Key Vault võimaldab saladusi eraldi ja turvalisemalt hallata.
Hallatud identiteedi kasutamisel ei pea rakenduse koodis hoidma püsivat kontovõtit ega parooli.

## 10. Ühendusviisi valik
| Keskkond | Valitud ühendusviis | Aste | Saladuste arv |
| Azure'i sees | Hallatud identiteet | 4 | 0 |
| Väljaspool Azure'i | Key Vault | 3 | 1 |

Hallatud identiteet vajab seda toetavat keskkonda. Tavalises kohalikus Node.js rakenduses ei ole Azure'i hallatud identiteet automaatselt saadaval.
Ühendusviisi valikut kontrollisin kohalikus mudelis. Tegelikku Key Vaulti ega hallatud identiteeti selles katses ei kasutatud.

## 11. Saladuste eemaldamine logist
Kontrollisin ühendussõne puhastamist enne logimist.
Tulemusena asendati konto võti järgmise väärtusega:
`AccountKey=***`
Konto nimi ja emulaatori aadress jäid nähtavaks, kuid võti eemaldati väljundist.
See aitab vältida saladuste sattumist logifailidesse.

## 12. Testimine
Käivitasin kontrollskripti:
`node materials/check-blob.js`

Tulemused:
- Kõik neli anonüümse ligipääsu katset õnnestusid.
- Kõik neli SAS-märgi katset õnnestusid.
- Aegunud SAS-märk ei võimaldanud ligipääsu.
- Lugemisõigusega märk ei võimaldanud kirjutamist.
- Salvestustasemete arvutused olid õiged.
- Konto võti eemaldati logist.
- Ajutised katsekonteinerid kustutati.
**24 kontrolli OK.**

## 13. Kokkuvõte
Ülesande käigus õppisin kasutama objektihoidla erinevaid ligipääsutasemeid, looma ajaliselt piiratud SAS-märke, valima sobivat salvestustaset ning vältima saladuste lekkimist.
Piletikassa rakenduses tuleks kasutada piletite ja arvete jaoks privaatset hoidlat ning anda kasutajale ajutine lugemisõigus SAS-märgi abil.
HTTP-katsed viisin läbi kohalikus Azurite'i emulaatoris. Kõik 24 automaatset kontrolli läbiti edukalt.