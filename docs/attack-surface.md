# Ülesanne 1 – Rünnakupind ja süstimine
## Tehtud töö
Kaardistasin rakenduse rünnakupinna ja uurisin erinevaid süstimisrünnakuid ning nende vältimise võimalusi.

## Rünnakupinna kontroll
Kontrollisin kuut sisendikohta.
| Marsruut | Allikas | Väärtus | Kontrollimata |
| GET /search | query | q | Jah |
| POST /comments | body | text | Jah |
| GET /comments | stored row | comments | Jah |
| POST /api/orders | cookie | session | Ei |
| POST /api/orders | body | seatId | Jah |
| POST /api/session | body | password | Ei |

Kuuest sisendikohast neljas jõudsid testandmed muutmata kujul väljundisse või andmehoidlasse. Kõik mõõdetud tulemused vastasid oodatud tulemustele.

## Süstimise tüübid ja kaitse
| Tüüp | Kaitsemeetod |
| SQL | Parameetriseeritud päringud |
| Shell | execFile ja argumentide massiiv |
| HTML | textContent innerHTML asemel |
| JSON | JSON.stringify |
| Logi | Struktureeritud logi ja reavahetuste kontroll |
| NoSQL | Andmetüüpide kontroll |

## OWASP Top 10
Uurisin OWASP Top 10:2025 nimekirja ja seostasin kõik kümme turvariski kursuse ülesannetega. Süstimine asub nimekirjas viiendal kohal.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-injection.js`
Tulemus: 37 kontrolli OK.

## Kokkuvõte
Sain aru, et kasutajalt ja andmebaasist tulevaid andmeid ei saa automaatselt usaldada. Erinevatel süstimisrünnakutel on sarnane põhimõte, kuid nende vältimiseks tuleb kasutada sobivaid kaitsemeetodeid.