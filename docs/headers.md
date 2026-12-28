# Ülesanne 4 – Päised, sagedus ja saladused
## Tehtud töö
Realiseerisin HTTP-turvapäised, päringute sageduspiirangud, konto lukustamise loogika ja saladuste kontrollimise.

## Turvapäised
Võrdlesin haavatava ja parandatud testserveri HTTP-päiseid.
| Turvapäis | Haavatav | Parandatud |
| Content-Security-Policy | Puudub | Olemas |
| Strict-Transport-Security | Puudub | Olemas |
| X-Content-Type-Options | Puudub | Olemas |
| Referrer-Policy | Puudub | Olemas |
| Permissions-Policy | Puudub | Olemas |
| X-Frame-Options | Puudub | Olemas |

Parandatud server ei väljasta ka X-Powered-By päist.

## Sageduspiirangud
| Tegevus | Päringute arv | Ajavahemik |
| Sirvimine | 300 | 1 minut |
| Sisselogimine | 5 | 15 minutit |
| Ostmine | 10 | 1 minut |

Haavatav server tagastas kuuendal ebaõnnestunud sisselogimiskatsel staatuse 401. Parandatud server tagastas staatuse 429 ja Retry-After väärtuse 900 sekundit.
Libiseva akna testis olid esimesed kolm päringut lubatud ja neljas blokeeritud 60 sekundiks.

## Konto lkustamine
| Ebaõnnestunud katsed | Lukustamise aeg |
| 4 | 0 minutit |
| 5 | 1 minut |
| 6 | 2 minutit |
| 7 | 4 minutit |
| 50 | 60 minutit |

Maksimaalne lukustamise aeg on 60 minutit.

## Saladuste kaitsmine
Kontrollisin, et .env fail ei ole Git-repositooriumis jälgitav.
Genereeritud .env.example failis jäid andmebaasi parool ja API-võti tühjaks. Mittesalajased seadistused säilisid.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-headers.js`
Tulemus: 34 kontrolli OK.

## Kokkuvõte
Sain aru, kuidas turvapäised aitavad rakendust kaitsta, kuidas sageduspiirangud vähendavad liigseid päringuid ja miks salajasi andmeid ei tohi Git-repositooriumisse lisada.