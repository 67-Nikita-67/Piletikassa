# Ülesanne 4 – Küpsised, päritolu ja CORS
## Küpsised

| Küpsis | Väärtus | Atribuut |
| simple | 1 | Path=/ |
| httponly | 2 | HttpOnly |
| short | 3 | Max-Age=10 |
| same_site | 4 | SameSite=Strict |
| cross_site | 5 | SameSite=None; Secure |
Kõik viis küpsist salvestati brauseris.

## HttpOnly

document.cookie:
simple=1; same_site=4; cross_site=5; short=3
Server näeb:
simple=1; httponly=2; same_site=4; cross_site=5; short=3
JavaScript nägi nelja küpsist.
Server nägi kõiki viit küpsist.
HttpOnly küpsis oli serverile nähtav,
kuid puudus document.cookie tulemusest.

## Max-Age

Pärast kümne sekundi möödumist kontrollisin
uuesti document.cookie väärtust.
Tulemus:
simple=1; same_site=4; cross_site=5
Short küpsis kadus pärast kümne sekundi möödumist.
Istungimärgist ei ole hea hoida localStorage'is,
sest XSS ründe korral võib JavaScript seda lugeda.

## Päritolu ja sait

http://localhost:3004 ja http://localhost:3005
on erineva päritoluga, sest pordid on erinevad.
Host ja skeem on samad, seega on tegemist sama saidiga.

## CORS katse

Ilma CORS päisteta blokeeris brauser vastuse lugemise.
Network näitas CORS error.
Lubatud PUT päringu korral tegi brauser kaks päringut.
| Meetod | Olekukood |
| OPTIONS | 204 |
| PUT | 200 |
OPTIONS oli automaatne eelkontroll.
Pärast edukat eelkontrolli saadeti PUT päring.

## Credentials
Ilma credentials-ita:
Brauser ei saatnud ühtki küpsist.
Credentials include:
simple=1; httponly=2; same_site=4; cross_site=5; short=3
Credentials include korral sai server kõik viis küpsist.
SameSite=Strict küpsis saadeti samuti,
sest mõlemad pordid kuuluvad samale saidile.
SameSite kontrollib saidi piiri.
CORS kontrollib päritolu piiri.

## HTTPS

HTTPS kasutab TLS-i turvalise ühenduse loomiseks.
Sertifikaat aitab kontrollida serveri identiteeti,
kuid ei tõesta veebilehe sisu usaldusväärsust.
Turvalist konteksti vajavad näiteks:

- Geolocation API
- Service Worker
- MediaDevices getUserMedia

Localhost võib olla arenduses erand.
