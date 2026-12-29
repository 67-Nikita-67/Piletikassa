# C14 Ex5 – Serverita ja servaarvutus
## 1. Eesmärk
Ülesande eesmärk oli uurida serverita funktsioone, sisend- ja väljundsidumisi, funktsioonide käitamise kulusid, külmkäivitust ning servaarvutust.

## 2. Sidumise liigid
Azure Functions kasutab funktsioonide käivitamiseks ja andmete töötlemiseks sidumisi.
| Sidumise liik | Tähendus |
| Trigger | Käivitab funktsiooni |
| Input | Annab funktsioonile sisendandmed |
| Output | Salvestab funktsiooni tagastatud väärtuse |

Funktsioonil peab olema üks päästik, kuid sisendeid ja väljundeid võib olla mitu.

## 3. Käsitsi töötlemine ja sidumised
Võrdlesin käsitsi andmete töötlemist ja sidumiste kasutamist kohalikus mudelis.
| Meetod | Sammude arv |
| Käsitsi | 5 |
| Sidumistega | 2 |

Sidumiste kasutamisel vähenes kirjeldatud sammude arv kolmelt eemaldatud sammult ehk 60%.
Lõin funktsiooni, millel oli neli sidumist:
- HTTP-päästik
- Sündmuse sisend
- Tellimuse väljund
- Sõnumi väljund

Funktsioon tagastas järgmised väärtused:
   {
      order: {
            seatCount: 2,
            state: 'pending'
        },
        message: 'pilet ostetud'
    }

Ühe funktsiooni tagastusega saab kirjeldada mitu väljundit.
Sidumine ei taga automaatselt idempotentsust. Korduvate sündmuste kontrollimine jääb endiselt rakenduse vastutusele.

## 4. Mälu mõju funktsiooni maksumusele
Funktsiooni ressursikasutuse arvutamisel kasutatakse GB-sekundeid.
GB-sekundid = kutsete arv × mälu gigabaitides × täitmisaeg sekundites.
Võrdlesin kahte sama kaua töötavat funktsiooni.
| Mälu | Kutsete arv | Täitmisaeg | GB-sekundid |
| 128 MB | 1 000 000 | 200 ms | 25 000 |
| 512 MB | 1 000 000 | 200 ms | 100 000 |

512 MB mäluga funktsioon kasutas neli korda rohkem GB-sekundeid kui 128 MB mäluga funktsioon.
See näitab, et suurem mälumaht võib suurendada funktsiooni käitamise kulusid.

## 5. Ressursikasutuse ümardamine
Ülesandes kasutatud arvutusmudelis ümardatakse täitmisaeg ülespoole 100 millisekundi ja mälu 128 MB kaupa.
| Katse | GB-sekundid |
| 10 ms, 128 MB | 0,0125 |
| 100 ms, 128 MB | 0,0125 |
| 100 ms, 130 MB | 0,025 |
| 100 ms, 256 MB | 0,025 |

10 ms ja 100 ms täitmine andsid mudelis sama tulemuse.
130 MB mälukasutus ümardati 256 MB-ni.
Seetõttu tuleb kulude arvutamisel arvestada ka ressursikasutuse ümardamisega.

## 6. Funktsioonide kuu maksumus
Kasutasin ülesandes määratud näidiskvoote:
- 1 000 000 tasuta kutset kuus.
- 400 000 tasuta GB-sekundit kuus.

Võrdlesin väikest ja suurt kasutuskoormust.
| Näitaja | Väike koormus | Suur koormus |
| Kutsete arv | 200 000 | 5 000 000 |
| GB-sekundid | 5 000 | 750 000 |
| Tasuta kvooti ületavad kutsed | 0 | 4 000 000 |
| Tasuta kvooti ületavad GB-sekundid | 0 | 350 000 |
| Mahub tasuta kvooti | Jah | Ei |
| Arvutuslik kuukulu | 0 USD | 6,40 USD |

Suure koormuse maksumus koosnes järgmistest osadest:
- Kutsete maksumus: 0,80 USD.
- Täitmise maksumus: 5,60 USD.
- Kokku: 6,40 USD.

Arvutused põhinevad õppemudeli hindadel ja kvootidel, mitte tegelikul Azure'i arvel.

## 7. Külmkäivituse mõõtmine
Mõõtsin kohaliku Node.js protsessi käivitusaega viis korda.
| Mõõtmine järjestatud tulemuste järgi | Käivitusaeg |
| 1 | 28,54 ms |
| 2 | 28,78 ms |
| 3 | 29,01 ms |
| 4 | 31,19 ms |
| 5 | 31,96 ms |
Mediaan: **29,01 ms**.
Kohaliku Node.js protsessi käivitusaeg näitab protsessi käivitamise põhikulu. Tegelik pilvefunktsiooni külmkäivitus võib olla pikem, sest lisanduvad platvormi ettevalmistamine, sõltuvuste laadimine ja rakenduse käivitamine.

## 8. Külmkäivituse vähendamine
| Lahendus | Mõju |
| Always Ready | Hoiab eksemplari valmis |
| Premium | Võimaldab kasutada eelsoojendatud eksemplare |
| Dedicated | Kasutab püsivalt töötavat keskkonda |
| Smaller Bundle | Vähendab sõltuvusi ja laadimisaega |

Püsivalt valmis hoitud ressursid võivad tekitada lisakulusid.
Väiksemate pakettide ja sõltuvuste kasutamine aitab vähendada käivitusaega ilma eraldi püsivat eksemplari loomata.

## 9. Node.js ja servaarvutuse võrdlus
| Omadus | Node.js | Edge |
| Käituskeskkond | Node.js protsess | V8 isolate |
| Käivitamine | Protsessi käivitamine | Kerge isolaadi käivitamine |
| Failisüsteem | Toetatud | Piiratud või puudub |
| Võrguühendused | Paindlikud | Platvormi piirangutega |
| Protsessoriaeg | Sõltub serverist ja plaanist | Tavaliselt rangemalt piiratud |
| Asukoht | Valitud server või piirkond | Kasutajale lähemal olev servapunkt |

Servaarvutus sobib väikeste ja kiirete päringute töötlemiseks kasutajale lähedal.

## 10. Edge hoidlad
| Hoidla | Tüüp |
| R2 | Objektihoidla |
| D1 | SQLite-põhine andmebaas |
| KV | Võtme ja väärtuse hoidla |

Erinevad hoidlad sobivad erinevate andmete ja kasutusjuhtude jaoks.

## 11. Sobiva käituskeskkonna valimine
| Vajadus | Valitud käituskeskkond |
| Failisüsteemi kasutamine | Node – App Service või Functions |
| Suurem protsessoritöö, 400 ms | App Service |
| Kasutajad üle maailma | Edge – V8 isolate |
| Harv kasutamine | Functions on consumption plan |

Need valikud põhinevad ülesandes loodud lihtsustatud otsustusreeglitel.
Piletikassa põhirakendusele sobib Node.js server. Eraldi sündmuste või teavituste töötlemiseks saab kasutada serverita funktsioone ning kiirete avalike päringute jaoks servaarvutust.

## 12. Latentsuse võrdlus
Kasutasin Ex1 ülesandes loodud RTT arvutusmudelit.
Võrdlesin kolme edasi-tagasi võrgukäiku Dublini piirkonna ja 30 km kaugusel oleva servapunkti kaudu.
| Asukoht | Kolme võrgukäigu minimaalne aeg |
| Dublin | 60 ms |
| Edge | 0,9 ms |
| Ajavahe | 59,1 ms |

Servaarvutuse kasutamisel oli arvutuslik võrgukäikude aeg 59,1 ms väiksem.
Need tulemused on arvutatud minimaalsed väärtused, mitte tegelikult mõõdetud võrguühenduse ajad.
Servaarvutus toob rakenduse koodi kasutajale lähemale, kuid andmebaasi asukoht ei muutu automaatselt.

## 13. Testimine
Käivitasin kontrollskripti:
`node materials/check-serverless.js`
Tulemused:
- Käsitsi töötlemine: 5 sammu.
- Sidumistega töötlemine: 2 sammu.
- 128 MB mälu: 25 000 GB-sekundit.
- 512 MB mälu: 100 000 GB-sekundit.
- Väikese koormuse maksumus: 0 USD.
- Suure koormuse maksumus: 6,40 USD.
- Node.js käivitamise mediaan: 29,01 ms.
- Arvutuslik latentsuse erinevus: 59,1 ms.

**28 kontrolli OK.**

## 14. Kokkuvõte
Ülesande käigus õppisin serverita funktsioonide sidumisi, GB-sekundite arvutamist, külmkäivituse mõju ja servaarvutuse võimalusi.
Katsetes kasutasin kohalikku JavaScripti mudelit ning mõõtsin tegelikku Node.js protsessi käivitusaega oma arvutis. Azure Functions ega Edge-funktsioone pilve ei avaldanud.
Kõik 28 automaatset kontrolli läbiti edukalt.