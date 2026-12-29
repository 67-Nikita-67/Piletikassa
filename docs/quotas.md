# C13 Ex6 – Kvoodid, hind ja platvormi valik
## 1. Eesmärk
Ülesande eesmärk oli uurida Firebase'i hinnastamist, kasutuskvoote, andmemudeli mõju kuludele, tarnijalukku ning võrrelda Firebase'i ja Supabase'i platvorme.
## 2. Firebase'i hinnastamine
| Teenus | Mille eest makstakse |
| Firestore lugemine | Dokumentide lugemine |
| Firestore kirjutamine | Iga dokumendi kirjutamine eraldi |
| Firestore kustutamine | Dokumentide kustutamine |
| Listener | Dokumentide esmane lugemine ja muudatused |
| Storage | Failide maht ja allalaadimine |
| Functions | Funktsiooni kutsed, arvutusaeg ja võrguliiklus |
| Hosting | Salvestatud maht ja allalaadimine |

Firestore'i puhul mõjutab dokumentide lugemiste arv otseselt rakenduse kasutuskulu.

## 3. Lugemiskulude arvutamine
Kontrollisin olukorda, kus üks päring tagastab 50 dokumenti ja päevas tehakse 1000 päringut.
| Näitaja | Tulemus |
| Dokumente päringu kohta | 50 |
| Päringuid päevas | 1000 |
| Lugemisi päevas | 50 000 |
| Lugemisi kuus | 1 500 000 |
| Miljoni lugemise näidishind | 0,36 € |
| Arvutuslik kuukulu | 0,54 € |
Arvutused:
- 50 × 1000 = 50 000 lugemist päevas.
- 50 000 × 30 = 1 500 000 lugemist kuus.
- 1 500 000 / 1 000 000 × 0,36 = 0,54 €.
Kasutasin ülesandes antud näidishinda. Tegemist ei ole tegeliku Firebase'i arvega. Arvutuses ei arvestatud tasuta kvoote ega teiste teenuste kulusid.

## 4. Tühi päring
Ka tühi Firestore'i päring arvestatakse vähemalt ühe lugemisena.
| Näitaja | Tulemus |
| Lugemisi päringu kohta | 1 |
| Lugemisi päevas | 1000 |
| Lugemisi kuus | 30 000 |
| Arvutuslik kuukulu | 0,01 € |
See näitab, et ka päringud, mis ei tagasta dokumente, võivad tekitada kulusid.

## 5. Andmemudelite võrdlus
Võrdlesin dokumentide korduvat lugemist ja loenduri hoidmist ühes dokumendis.
| Näitaja | Dokumentide lugemine | Loendur dokumendis |
| Lugemisi kuus | 3 000 000 | 30 000 |
| Arvutuslik lugemiskulu | 1,08 € | 0,01 € |

Lugemiste erinevus on 2 970 000. Loenduri kasutamisel vähenes lugemiste arv 100 korda ehk 99%.
Piletikassa rakenduses on mõistlik hoida vabade kohtade arvu sündmuse dokumendis. Sellisel juhul ei pea iga kord kõiki kohtade dokumente lugema.
Loenduri muutmisel tuleb tagada andmete korrektsus. Samuti tuleb arvestada loenduri uuendamise lisakuluga.

## 6. Eelarve ja hinnaplaanid
| Hinnaplaan | Eelarve jälgimise vajadus | Põhjus |
| Spark | Ei | Kasutus on piiratud tasuta plaani kvootidega |
| Blaze | Jah | Tasutakse tegeliku kasutuse põhjal |
Eelarvehoiatus saadab teavituse, kui kulud jõuavad määratud piirini.
Hoiatus ei peata teenust automaatselt. Teenuse automaatseks peatamiseks või arvelduse väljalülitamiseks on vaja eraldi lahendust.

## 7. Tarnijalukk
Tarijalukk ehk vendor lock-in tähendab rakenduse sõltuvust konkreetse teenusepakkuja tehnoloogiast.
Kasutasin järgmist hindamisskaalat:
| Punktid | Sõltuvuse tase |
| 0 | Madal |
| 1 | Keskmine |
| 2 | Kõrge |
| 3 | Väga kõrge |

Firebase'i puhul võib sõltuvus tekkida Firestore'i andmemudelist, Firebase Authenticationist, Security Rules reeglitest ja reaalaja kuulajatest.
Mida rohkem rakendus kasutab platvormile omaseid funktsioone, seda keerulisem on hiljem teisele platvormile üle minna.

## 8. Millal Firebase sobib?
Firebase sobib, kui:
- Väike meeskond soovib kiiresti rakendust luua.
- Rakendus vajab reaalajas andmeid.
- Rakendus vajab autentimist ja failide hoidlat.
- Andmed sobivad dokumendimudelisse.
- Rakendus ei vaja keerulist relatsioonilist aruandlust.

Firebase võib olla vähem sobiv, kui:
- Süsteem vajab keerulisi JOIN-päringuid ja aruandeid.
- Süsteem peab olema täielikult ise majutatud.
- Vajatakse kindlat kuukulu ilma kasutuspõhise riskita.
- Rakendus teeb väga palju dokumentide lugemisi.
- Vajatakse lihtsat üleminekut teisele platvormile.

## 9. Firebase'i ja Supabase'i võrdlus
| Omadus | Firebase | Supabase |
| Andmemudel | Dokumendipõhine NoSQL | PostgreSQL |
| Päringud | Firestore päringud, JOIN puudub | SQL, JOIN ja GROUP BY |
| Turvalisus | Security Rules | Row Level Security |
| Autentimine | Firebase Authentication | Supabase Auth |
| Reaalaja andmed | onSnapshot kuulajad | Realtime |
| Majutus | Hallatud platvorm | Hallatud või ise majutatud platvorm |

## 10. Platvormi valik
Kontrollskript andis järgmised soovitused:
| Vajadus | Soovitatud platvorm |
| Ise majutamine | Supabase |
| Keeruline aruandlus | Supabase |
| Reaalajas andmed | Firebase |
| Erilised nõuded puuduvad | Mõlemad sobivad |
Mõlemad platvormid toetavad reaalaja andmeid. Tegelik valik sõltub rakenduse vajadustest.
Piletikassa projektis sobib Firebase hästi vabade kohtade reaalajas kuvamiseks. Samas sobib SQL-andmebaas hästi ostude, maksete ja keerulisemate aruannete jaoks.

## 11. Väljumisplaan
Teisele platvormile üleminekuks on vaja:
1. Eksportida ja teisendada andmed.
2. Migreerida kasutajad ning autentimisandmed.
3. Kirjutada turvareeglid ümber.
4. Asendada reaalaja kuulajad.
5. Kohandada rakenduse koodi.

Tarnijaluku vähendamiseks on kasulik eraldada andmebaasiga suhtlemine rakenduse ülejäänud loogikast.

## 12. Testimine
Käivitasin kontrollskripti:
`node materials/check-cloud-choice.js`
Tulemus: **33 kontrolli OK.**
Kõik automaatsed kontrollid läbiti edukalt.

## 13. Kokkuvõte
Ülesande käigus õppisin arvutama Firestore'i lugemiskulusid, võrdlema andmemudeleid, hindama tarnijalukku ja valima rakenduse vajadustele sobivat platvormi.
Katse näitas, et andmemudeli valik võib vähendada lugemiste arvu 100 korda. Samuti sain teada, et eelarvehoiatus ei piira automaatselt teenuse kasutamist ning platvormi valimisel tuleb arvestada nii funktsionaalsuse, kulude kui ka tulevase migratsiooniga.