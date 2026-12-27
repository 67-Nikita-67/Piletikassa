# C07 – Valideerimine ja ühtne veakuju
## Sisendi valideerimine

Sisendi kontrollimiseks kasutasin Zod teeki.
Ostu andmete kontrollimise reeglid:
- event peab olema positiivne täisarv.
- qty peab olema täisarv vahemikus 1–10.
- buyer peab sisaldama 2–100 tähemärki.
- email peab olema korrektne e-posti aadress.
- note on valikuline ja võib sisaldada kuni 500 tähemärki.

## Kõik vead korraga

Vigaste andmete korral sain korraga nelja välja vead: event, qty, buyer ja email.
See võimaldab kasutajal kõik vead korraga parandada.

## Andmete puhastamine

Enne puhastamist: "  Mari  "
Pärast puhastamist: "Mari"
HTML-märgendeid sisendist ei eemaldata. Katses säilis tekst <b>Sügis</b>.
Samuti säilis mitmerealine tekst. Brauseris tuleb kasutaja sisendit kuvada textContent abil, et HTML-i ei käivitataks.

## Ühtne veakuju

Veavastus võib sisaldada järgmisi välju:
- err – veateade.
- code – kindel veakood.
- fields – vigaste väljade kirjeldused.
- detail – täiendav informatsioon.

Katses sain veakoodi NOT_FOUND ja detaili id: 9.
Veateadet saab tõlkida, kuid veakood peab jääma samaks. Vajadusel saab lisada uusi veavälju.

## Valideerimine ja äriloogika

Valideerimine kontrollib sisendi tüüpe, formaati ja väärtuste piiranguid.
Äriloogika kontrollib sündmuse olemasolu, vabade kohtade arvu ja kasutaja õigusi.
Middleware kontrollib andmeid enne controllerit ning annab edasi valideeritud andmed.
URL-i päringuparameetrid teisendatakse vajalikesse andmetüüpidesse.

## Katse tulemus

Käivitasin käsu `node materials/check-validate.js`.
Kõik 43 kontrolli läbiti edukalt.
Zod paigaldamisel ei leitud ühtegi turvanõrkust.