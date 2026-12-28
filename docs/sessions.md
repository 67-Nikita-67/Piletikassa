# C11 Ex2 – Sessioonid ja küpsiste turve
## 1. Sessiooni identifikaator
Katse käigus genereeriti 2000 sessiooni ID-d.
Kõik 2000 identifikaatorit olid erinevad.
Sessiooni ID genereeritakse crypto.randomBytes abil. Identifikaator on 256-bitine ja base64url kujul 43 märki pikk.

## 2. Küpsise turvalisus

Katses loodud küpsis:
__Host-session=abc; Path=/; Max-Age=43200; SameSite=Lax; HttpOnly; Secure
| Atribuut | Eesmärk |
| HttpOnly | Takistab JavaScriptil küpsise lugemist |
| Secure | Piirab küpsise saatmist turvalisele ühendusele |
| SameSite=Lax | Vähendab CSRF-rünnakute riski |
| Path=/ | Küpsis kehtib kogu saidil |
| Max-Age | Määrab küpsise kehtivusaja |
| __Host- | Nõuab Secure ja Path=/ ning keelab Domain atribuudi |

Domain atribuuti ei kasutata, et küpsis oleks seotud konkreetse hostiga.
__Host- eesliite nõudeid kontrollib brauser.
HttpOnly takistab küpsise lugemist JavaScriptiga, kuid ei kaitse kõigi XSS-rünnakute eest.

## 3. Küpsise kustutamine
Väljalogimisel kasutatakse järgmist küpsist:
__Host-session=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly; Secure
Max-Age=0 eemaldab küpsise brauserist.
Kustutamisel säilitatakse samad küpsise atribuudid. Eriti oluline on küpsise nime, domeeni ja tee vastavus.

## 4. SameSite kontroll
| Katse | Sama sait |
| localhost:3000 ja localhost:5173 | Jah |
| piletikassa.ee ja kuri.ee | Ei |
| HTTP ja HTTPS | Ei |
SameSite ei sõltu pordinumbrist, kuid arvestab saidi domeeni ja protokolli.

## 5. Sessiooni aegumine

| Aegumise liik | Piirang | Katse tulemus |
| Absoluutne | 12 tundi | false, absolute |
| Tegevusetus | 30 minutit | false, idle |

Absoluutse aegumise korral lõpetatakse sessioon sõltumata kasutaja aktiivsusest.
Tegevusetuse korral lõpetatakse sessioon, kui kasutaja ei ole 30 minuti jooksul aktiivne olnud.
Mõlemad aegumise kontrollid töötasid edukalt.

## 6. Sessioonide kustutamine ja fikseerimise kaitse
Kõikjalt väljalogimise katses kustutati kaks ühe kasutaja sessiooni.
Teise kasutaja sessioon jäi kehtima.
Sisselogimisel genereeritakse uus sessiooni ID ja vana sessioon kustutatakse. See aitab vältida sessiooni fikseerimise rünnakut.

## 7. Kokkuvõte
Selles ülesandes õppisin sessioonide loomist, aegumist, kustutamist ja turvaliste küpsiste kasutamist.
Kontrolliti 2000 juhuslikku identifikaatorit, küpsiste atribuute, SameSite käitumist ja sessioonide kehtivust.
Kontrollkäsk: node materials/check-session.js
Tulemus: 32 kontrolli OK.
