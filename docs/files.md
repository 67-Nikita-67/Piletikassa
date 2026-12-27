# C08 – Failide üleslaadimine ja turve
## Failitüübi kontrollimine
Faili tüübi kontrollimiseks kasutatakse Content-Type päist, failinime laiendit ja faili esimesi baite.
Content-Type päist ja failinime laiendit saab kasutaja muuta. Seetõttu tuleb kontrollida ka faili tegelikku sisu.

## Failide allkirjad
| Fail | Tuvastatud tüüp |
| JPEG | image/jpeg |
| PNG | image/png |
| PDF | application/pdf |
| WEBP | image/webp |
| JUNK | null |

WEBP tuvastamiseks ei piisa ainult RIFF allkirjast, sest ka WAV-fail võib alata samade baitidega.
Faili allkirja kontroll ei garanteeri, et kogu fail on ohutu.

## Turvalised failinimed

Server genereerib salvestusnime UUID abil ja lisab tegelikule failitüübile vastava laiendi.
Katses eemaldati failinimest kaustatee. Faili pilt.jpg.php salvestusnimi sai laiendi .jpg.
Algne kuvanimi säilitatakse eraldi väljana, kuid seda ei kasutata salvestusteena.
Samuti kontrollitakse faili suurust ja seda, kas fail on tühi.

## Ligipääsu kontroll
| Kasutaja | HTTP staatus |
| Avaliku faili kasutaja | 200 |
| Autentimata kasutaja | 401 |
| Võõras kasutaja | 403 |
| Faili omanik | 200 |

Kaitstud faili saavad lugeda omanik ja korraldaja.
Kaitstud failide puhul kasutatakse Cache-Control: private, no-store, et fail ei jääks jagatud vahemällu.

## Failihoidlate võrdlus

| Hoidla | Skaleerumine | Varundamine | Allalaadimine |
| Failisüsteem | Piiratud | Failide varukoopia | Serveri kaudu |
| Andmebaas | Jah | Andmebaasi varukoopia | Serveri kaudu |
| Objektihoidla | Jah | Versioonid ja varukoopiad | Otse hoidlast |

## Hoidla valik
Katses sain järgmised tulemused:
- Üks server ja väike fail – filesystem.
- Mitu serverit – object_store.
- Suur fail – object_store.
- Väike fail koos andmebaasitehinguga – database.
Piletikassa jaoks sobib suuremate failide hoidmiseks objektihoidla, sest kõik serveri eksemplarid pääsevad samadele failidele ligi ja allalaadimine ei koorma rakenduse serverit.

## Katse tulemus

Käivitasin käsu `node materials/check-files.js`.
Kõik 34 kontrolli läbiti edukalt.