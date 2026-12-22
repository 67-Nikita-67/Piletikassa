# Ülesanne 2 - Ostuvorm ja valideerimine
## Leitud juhtumid

| Juhtum | ValidityState | Veateade |
| Tühi kohustuslik väli | valueMissing | See väli on kohustuslik. |
| Vale e-posti aadress | typeMismatch | Kontrolli kuju. |
| Vale telefoninumber | patternMismatch | Kuju ei sobi. |
| Nimi on liiga lühike | tooShort | Vähemalt 2 tähemärki. |
| Piletite arv on 0 | rangeUnderflow | Vähim väärtus on 1. |
| Piletite arv on 7 | rangeOverflow | Suurim väärtus on 6. |
| Piletite arv on 2.5 | stepMismatch | Peab olema täisarv. |
| E-posti aadressid erinevad | customError | Aadressid ei klapi. |

Kui väli on tühi, kontrollitakse kõigepealt kohustuslikkust.
Sõnumite järjekorras on valueMissing enne typeMismatch.

## Valideerimise käitumine

Veateade ilmub pärast väljalt lahkumist ehk blur-sündmuse ajal.
Kui parandan väärtuse, kaob veateade input-sündmuse ajal.
Kaks e-posti aadressi peavad olema samad.
Vigase vormi saatmisel liigub fookus esimesele vigasele väljale.

## CSS-i valijad

| Valija | Millal kehtib |
| :invalid | Kohe, kui välja väärtus ei vasta tingimustele. |
| :user-invalid | Pärast kasutaja tegevust või vormi saatmise katset. |

Novalidate eemaldab brauseri automaatsed hüpikteated.
Valideerimise reeglid jäävad alles.
Kliendipoolne valideerimine ei asenda serveripoolset kontrolli.