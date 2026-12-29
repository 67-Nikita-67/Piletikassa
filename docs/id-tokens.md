# Ülesanne 2 – Autentimine ja ID-märgid
## Tehtud töö
Realiseerisin Firebase autentimise vahevara, ID-märkide kontrollimise, kasutaja rollide muutmise ja ligipääsuõiguste kontrollimise.

## ID-märgi kontroll
| Näitaja | Tulemus |
| Märgi osade arv | 3 |
| UID vastavus | true |
| E-post | mari@example.com |
| Autentimise pakkuja | password |

Dekodeerisin ID-märgi sisu ja kontrollisin märki Firebase Admin SDK abil kohalikus emulaatoris.

## Autentimise vahevara
| Kontroll | Staatus |
| Korrektne märk | 200 |
| Märk puudub | 401 |
| Vigane märk | 401 |
| Administraatori õigus puudub | 403 |

Märgi puudumisel või vea korral määratakse kasutaja väärtuseks null.

## Rollide muutmine..
Enne ID-märgi värskendamist puudus vanas märgis administraatori roll. Pärast värskendamist ilmus uude märki roll admin.
Kontrollisin ka teiste kohandatud nõuete säilimist.
| Väli | Väärtus pärast muudatust |
| role | admin |
| favouriteColour | sinine |

Funktsioon setRole säilitas olemasolevad nõuded ja muutis ainult rolli.

## Anonüümne kasutaja
| Kontroll | Tulemus |
| UID olemas | true |
| Pakkuja | anonymous |
| Autenditud | true |
| Piisavalt tugev autentimine | false |
| Ligipääsu staatus | 403 |

Anonüümsel kasutajal on oma UID ja ID-märk, mistõttu tingimus request.auth != null on tema jaoks tõene. Täiendav ligipääsukontroll võimaldab anonüümseid kasutajaid eristada.

## Autentimise pakkujad
| Pakkuja | Sidumine | Risk |
| Password | E-post | Nõrk või korduv parool |
| Google | Google konto | Sõltuvus välisest pakkujast |
| Phone | Telefoninumber | SIM-kaardi ülevõtmine |
| Anonymous | Seade | Konto kaotamise võimalus |
| Custom | Oma autentimissüsteem | Identiteedi kontrollimise vead |

## Märgi tühistamise kontroll
checkRevoked võimaldab lisaks märgi tavapärasele kontrollimisele kontrollida selle tühistamist. See on oluline näiteks konto sulgemisel või kasutaja ligipääsu eemaldamisel.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-auth.js`
Tulemus: 28 kontrolli OK.

## Kokkuvõte

Sain aru, kuidas Firebase ID-märgid töötavad, miks rolli muutmiseks tuleb märki värskendada ning kuidas kontrollida kasutaja identiteeti ja ligipääsuõigusi.