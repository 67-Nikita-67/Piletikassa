# Ülesanne 3 – Firestore ja turvareeglid
## Tehtud töö
Realiseerisin Firestore turvareeglid kasutajate profiilide, sündmuste, istekohtade ja ostude jaoks. Kontrollisin ligipääsuõigusi ning reaalaja kuulaja töötamist.

## Valede turvareeglite kontroll
| Kontroll | Tulemus |
| Avalik lugemine | ALLOWED |
| Avalik kirjutamine | ALLOWED |
| Anonüümse kasutaja kirjutamine võõrasse profiili | ALLOWED |
Kontroll näitas, et liiga üldised turvareeglid võimaldavad kasutajatele lubamatuid tegevusi.

## Parandatud turvareeglid
| Tegevus | Tulemus |
| Oma profiili muutmine | ALLOWED |
| Võõra profiili muutmine | DENIED |
| Anonüümse kasutaja ligipääs võõrale profiilile | DENIED |
| Oma sündmuse loomine | ALLOWED |
| Sündmuse loomine vale korraldajaga | DENIED |
| Võõra sündmuse muutmine | DENIED |
| Avaliku sündmuse lugemine | ALLOWED |
| Süsteemihalduri muudatus | ALLOWED |
| Oma sündmuse istekoha muutmine | ALLOWED |
| Võõra istekoha muutmine | DENIED |
| Oma ostu loomine | ALLOWED |
| Olemasoleva ostu muutmine | DENIED |
| Võõra ostu lugemine | DENIED |
Kõik 13 turvareeglite katset vastasid oodatud tulemustele.

## Päringute kontroll
| Päring | Tulemus |
| Kõik ostud ilma filtrita | DENIED |
| Kasutaja enda ostud filtriga | ALLOWED |
| Tagastatud dokumentide arv | 1 |

Firestore turvareegel ei filtreeri päringu tulemusi. Kui päring võib sisaldada keelatud dokumente, lükatakse kogu päring tagasi.

## Testijuhtude genereerimine ja katvus
Genereerisin viis testijuhtu, millest kaks olid lubatud ja kolm keelatud.
Kontrollisin ka turvareeglite plokkide katvust. Ainult kasutajaprofiili kontrollimisel jäi katmata kolm plokki: ostud, sündmused ja istekohad.
Alamkollektsioon vajab eraldi turvareegleid, sest ülemise kollektsiooni õigused ei laiene sellele automaatselt.

## Reaalaja kuulaja
| Näitaja | Tulemus 
| Dokumendid esimeses teates | 1 |
| Muutused esimeses teates | 1 |
| Dokumendid pärast uut ostu | 2 |
| Muutused pärast ostu | 1 |
| Uued teated pärast kuulaja lõpetamist | 0 |

Võõraste ostude kuulamisel tagastati permission-denied viga.
Kuulaja lõpetamine on oluline, sest see aitab vältida mälulekkeid ja tarbetuid andmebaasi lugemisi.

## Tstimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-rules.js`
Tulemus: 31 kontrolli OK.

## Kokkuvõte
Sain aru, kuidas Firestore turvareeglid kaitsevad andmeid, miks päring peab sisaldama vajalikku filtrit ning kuidas kasutada ja lõpetada reaalaja kuulajaid.