# Ülesanne 3 – CSRF ja sisendi valideerimine
## Tehtud töö
Realiseerisin CSRF-märkide kontrolli, saladuste vahetamise, sisendandmete valideerimise ja SSRF-aadresside kontrollimise.
## CSRF-i kontroll
| Kontroll | HTTP staatus |
| Haavatav server ilma märgita | 201 |
| Parandatud server ilma märgita | 403 |
| Päring korrektse märgiga | 201 |
| Anonüümne kasutaja | 401 |

Testimise käigus loodi kokku kaks ostu. Parandatud server keeldus ilma CSRF-märgita ostupäringust.

## SameSite ja saladuste vahetamine
Kontrollisin Strict, Lax ja None seadistusi GET- ja POST-päringutega.
| Saladuse vahetamise kontroll | Tulemus |
| Esimene märk pärast ühte vahetust | true |
| Esimene märk pärast kahte vahetust | false |
| Teine märk pärast kahte vahetust | true |
Vana saladus kehtib veel ühe perioodi jooksul.

## Sisendandmete valideerimine
Kontrollisin keeluloendi puudusi. Kõik neli möödahiilimise näidet läbisid tahtlikult puuduliku keeluloendi.
Valideerimise tulemus:
- name: Sügiskontsert
- seatCount: 12
- sort: price
- errors: []

Tundmatud väljad eemaldati sisendist.

## SSRF-i kontroll
Kontrollisin 21 IPv4- ja IPv6-aadressi.
- 16 sisevõrgu või piiratud aadressi tuvastati.
- 5 avalikku aadressi läbisid aadressikontrolli.
- Kõik 10 keelatud URL-i lükati tagasi.
Kontrollimisel kasutati ka erinevaid IP-aadresside esitusviise ja simuleeritud DNS-vastuseid.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-csrf.js`
Tulemus: 70 kontrolli OK.
## SSRF-i täiendav kontroll
Käivitasin kohaliku testserveri ja võrdlesin tulemusi enne ning pärast URL-i valideerimist.
| Kontroll | HTTP staatus | Lubatud |
| Enne valideerimist | 200 | true |
| Pärast valideerimist | – | false |

Ka aadressid 0.0.0.0 ja ::ffff:127.0.0.1 lükati tagasi.
Tulemus vastas ootustele.

## Kokkuvõte
Sain aru, kuidas CSRF-märgid aitavad kaitsta kasutaja päringuid, miks keeluloendist ei piisa ning kuidas sisendandmete ja võrguaadresside valideerimine aitab vähendada turvariske.