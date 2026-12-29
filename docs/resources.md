# C14 Ex2 – Konto, ressursirühmad ja CLI
## 1. Eesmärk
Ülesande eesmärk oli uurida Azure'i tudengikontot, ressursirühmi, ressursside nimereegleid ja Azure CLI kasutamist.
## 2. Azure for Students
Azure for Students võimaldab tudengitel kasutada pilveteenuseid õppimiseks.
Tudengikonto omadused:
- Pangakaarti ei ole vaja.
- Teenuste kasutamiseks antakse krediiti.
- Krediidi lõppedes teenused peatatakse, kui kululimiit kehtib.
- Tasuta kasutusvõimalused sõltuvad teenusest ja hinnaplaanist.
Ülesandes käsitletud teenused:
- App Service
- Azure Functions
- Storage
- Azure SQL

## 3. Ressursirühmad
Ressursirühm võimaldab hallata omavahel seotud Azure'i ressursse ühes kohas.

Kohalikus mudelis kasutasin viit ressurssi:
1. app-piletikassa-prod-neu
2. stpiletikassaprodneu
3. kv-piletikassa-prod-neu
4. mysql-piletikassa-prod
5. appi-piletikassa-prod
Võrdlesin kahte kustutamisviisi.
| Kustutamisviis | Alles jäänud ressursse |
| Nelja ressursi käsitsi kustutamine | 1 |
| Kogu ressursirühma kustutamine | 0 |
Käsitsi kustutamisel jäi alles `appi-piletikassa-prod`.
Ressursirühma kustutamisel ei jäänud ühtegi ressurssi alles.
See näitab, miks on kasulik luua iga katsetuse jaoks eraldi ressursirühm. Unustatud ressurss võib pilves jätkuvalt kulusid tekitada.
Katse viidi läbi kohalikus JavaScripti mudelis, mitte päris Azure'i ressursirühmas.

## 4. Ressursside nimereeglid
Erinevatel Azure'i ressursitüüpidel on erinevad nimereeglid.
| Ressursitüüp | Nime pikkus | Lubatud märgid | Nime unikaalsus |
| Resource Group | 1–90 | Tähed, numbrid ja lubatud erimärgid | Tellimuse piires |
| Storage Account | 3–24 | Väiketähed ja numbrid | Globaalne |
| Web App | 2–60 | Tähed, numbrid ja sidekriips | Globaalne |
| Key Vault | 3–24 | Tähed, numbrid ja sidekriips | Globaalne |
| Blob Container | 3–63 | Väiketähed, numbrid ja sidekriips | Salvestuskonto piires |
| Storage Table | 3–63 | Tähed ja numbrid | Salvestuskonto piires |

Salvestuskonto nimereeglid on eriti ranged, sest konto nimi on osa domeeninimest.

## 5. Nimekontroll
Kontrollisin üheksat erinevat nime.
| Nimi | Tulemus |
| stpiletikassaprodneu | Lubatud |
| st-piletikassa-prod | Keelatud |
| STPiletikassa | Keelatud |
| st | Keelatud |
| 32 märgi pikkune salvestuskonto nimi | Keelatud |
| rg-piletikassa-prod-neu | Lubatud |
| app-piletikassa-prod-neu | Lubatud |
| app-piletikassa- | Keelatud |
| kv-piletikassa-prod-neu | Lubatud |

Tulemused:
- Kontrollitud nimesid: 9.
- Sobivaid nimesid: 4.
- Sobimatuid nimesid: 5.

Kõik tulemused vastasid oodatud tulemustele.

## 6. Nimegeneraator
Lõin nimegeneraatori, mis moodustab ressursi nime projekti, keskkonna ja piirkonna põhjal.
| Ressurss | Genereeritud nimi |
| Storage Account | stpiletikassaprodneu |
| Web App | app-piletikassa-prod-neu |

Nimetamisel kasutasin järgmisi tähiseid:
- st – Storage Account
- app – Web App
- prod – tootmiskeskkond
- neu – North Europe

Sama nimetamise kokkulepe annab erinevatele ressursitüüpidele sobiva nimekuju.

## 7. Globaalne unikaalsus

Lõin kohaliku nimeregistri, mis kontrollib, kas nimi on juba kasutusel.
| Katse | Tulemus |
| Kasutusel olev nimi | false |
| Vaba nimi | true |
| Sama nime korduv kasutamine | false |

See mudel näitab globaalse unikaalsuse põhimõtet. Tegelikku nime saadavust Azure'is selle katsega ei kontrollitud.

## 8. Azure CLI paigaldamine

Paigaldasin Azure CLI Windowsi käsuga:
`winget install --exact --id Microsoft.AzureCLI`
Pärast paigaldamist taaskäivitasin Visual Studio Code'i ja kontrollisin versiooni:
`az --version`
Tulemus:
| Komponent | Versioon |
| Azure CLI | 2.94.1 |
| Azure CLI Core | 2.94.1 |
| Telemetry | 1.1.0 |
| Python | 3.14.10 |

Azure CLI käivitus edukalt.

## 9. Azure CLI käsud
Kontrollskript genereeris viis Azure CLI käsku.
Ressursirühma loomine:
`az group create --name rg-piletikassa-test --location northeurope`
Salvestuskonto loomine:
`az storage account create --name stpiletikassatestneu --resource-group rg-piletikassa-test --location northeurope --sku Standard_LRS`
Veebirakenduse loomine:
`az webapp create --name app-piletikassa-test --resource-group rg-piletikassa-test --plan plan-piletikassa-test`
Rakenduse seadete määramine:
`az webapp config appsettings set --name app-piletikassa-test --resource-group rg-piletikassa-test --settings @secret-settings.json`
Ressursirühma kustutamine:
`az group delete --name rg-piletikassa-test --yes --no-wait`
Käsud genereeriti kontrollimiseks. Neid ei käivitatud päris Azure'i keskkonnas.

## 10. Saladuste kaitsmine
Paroolid ja API-võtmed ei tohi sattuda käsureale, sest need võivad jääda käsuajaloosse või logidesse.
Seadete faili kasutamisel tuleb vältida ka selle faili sattumist Git-repositooriumisse.
Tootmiskeskkonnas on parem kasutada Azure Key Vaulti ja hallatud identiteeti.

## 11. Testimine
Käivitasin kontrollskripti:
`node materials/check-resources.js`
Tulemused:
- Ressursside kustutamise mudel töötas õigesti.
- Kõik üheksa nimekatset andsid oodatud tulemuse.
- Nimegeneraator töötas.
- Nimeregister töötas.
- Viis Azure CLI käsku genereeriti edukalt.
- Azure CLI versiooni kontroll õnnestus.

**25 kontrolli OK.**

## 12. Kokkuvõte
Ülesande käigus õppisin Azure'i ressursse rühmitama, kontrollima nimereegleid, genereerima ressursinimesid ning koostama Azure CLI käske.
Katsenäitas, et käsitsi kustutamisel võib mõni ressurss alles jääda. Ressursirühma kustutamine võimaldab kohalikus mudelis eemaldada kõik seotud ressursid korraga.
Paigaldasin Azure CLI versiooni 2.94.1. Azure'i konto aktiveerimist ja päris pilveressursside loomist selles katses ei kontrollitud.
Kõik 25 kohaliku kontrollskripti kontrolli läbiti edukalt.