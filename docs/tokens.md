# C11 Ex3 – JWT ja väline autentimine
## 1. JWT struktuur
JWT koosneb kolmest osast:
- Header – päis ja algoritm.
- Payload – märgi sisu.
- Signature – digitaalne allkiri.

Katses kasutati HS256 algoritmi.
JWT päis ja sisu on base64url kujul ning neid saab lugeda ilma salajase võtmeta. JWT allkirjastamine ei tähenda andmete krüpteerimist.

## 2. Rünnakute kontroll

| Katse | Tulemus | Veateade |
| Algoritm none | false | algorithm |
| Muudetud sisu | false | signature |
| Vale salajane võti | false | signature |

Kõik kolm rünnakukatset lükati tagasi.
Server lubab ainult eelnevalt määratud algoritmi. Märgi sisu muutmisel ei vasta allkiri enam sisule.

## 3. JWT tühistamine

| Kontroll | Tulemus |
| Allkiri kehtib | true |
| Märk on tühistatud | true |
| Kontroll koos tühistamisnimekirjaga | false |

Tühistatud JWT allkiri võib endiselt kehtida.
Seetõttu kasutatakse tühistamisnimekirja, kus hoitakse märgi jti väärtust.
Aegunud märgid eemaldatakse nimekirjast.
Lühike kehtivusaeg vähendab riski, kuid ei võimalda märki kohe tühistada.

## 4. Värskendusmärgi korduskasutamine

| Katse | Tulemus |
| Esimene kasutamine | true |
| Korduv kasutamine | false |
| Uue märgi kasutamine pärast tühistamist | false |

Korduskasutuse põhjus: ahel tühistatud: korduskasutus.
Värskendusmärki saab kasutada ainult ühe korra. Edukal kasutamisel väljastatakse uus märk.
Vana märgi korduskasutamisel tühistatakse kogu ahel.

## 5. Sessiooni ja JWT võrdlus

| Omadus | Sessioon | JWT |
| Andmete hoidmine | Serveris | Märgi sees |
| Serveripoolne olek | Vajalik | Tavaliselt ei ole vajalik |
| Tühistamine | Sessiooni kustutamine | Tühistamisnimekiri |
| Kehtivus | Server kontrollib | exp väli |
| Skaleerimine | Jagatud sessioonihoidla | Allkirja kontrollimise võti |
| Sisu muutmine | Serveris | Uue märgi väljastamine |

## 6. OAuth ja OpenID Connect
OAuth 2.0 on mõeldud autoriseerimiseks.
OpenID Connect lisab autentimise võimaluse.
Välise autentimise korral ei pea meie server kasutaja parooli töötlema.
State aitab kaitsta autentimispäringu võltsimise ja login CSRF-rünnakute eest.
Pärast edukat autentimist luuakse rakenduse enda sessioon.

## 7. PKCE kontroll
| Katse | Tulemus |
| Õige verifier | true |
| Vale verifier | false |

Katses kasutati S256 meetodit.
PKCE seob autoriseerimiskoodi algse päringuga. Kui puudub õige verifier, ei saa autoriseerimiskoodi edukalt kasutada.
PKCE sobib nii mobiili- kui ka veebirakendustele.

## 8. Kokkuvõte
Selles ülesandes õppisin JWT loomist, allkirja kontrollimist, märkide tühistamist, värskendusmärkide kasutamist ning OAuth 2.0, OpenID Connect ja PKCE põhimõtteid.
Kõik kolm rünnakukatset lükati tagasi ning värskendusmärgi korduv kasutamine tühistas kogu ahela.
Kontrollkäsk: node materials/check-tokens.js
Tulemus: 36 kontrolli OK.
