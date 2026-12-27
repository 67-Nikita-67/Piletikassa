# C07 – OpenAPI leping ja lepingutestid
## API leping

API leping kirjeldab päringute ja vastuste struktuuri, andmetüüpe, kohustuslikke välju, HTTP staatuskoode ja päiseid.
Kasutasin lihtsustatud OpenAPI lepingut, mille abil saab kontrollida serveri vastuseid.

## Lepingu kontrollimine

Katses tuvastati kolm probleemi:

- Vastuses puudus kohustuslik väli price.
- Vastuses oli lepingus kirjeldamata väli passwordHash.
- HTTP 201 vastuses puudus kohustuslik Location päis.

Kontrollitakse nii puuduvate kui ka üleliigsete väljade olemasolu.

## Mock-server

Mock võimaldab luua lepingu põhjal näidisvastuseid. Klientrakendust saab seetõttu arendada enne päris serveri valmimist.

## Lepingu muudatused

| Skeem | Muudatus | Tulemus |
| Event | price muutmine | BREAKING |
| Event | image lisamine | safe |
| List | pages eemaldamine | BREAKING |
| NewOrder | note eemaldamine | BREAKING |
| NewOrder | kohustusliku coupon välja lisamine | BREAKING |
| Order | receipt lisamine vastusesse | safe |

Välja andmetüübi muutmine või olemasoleva vastusevälja eemaldamine võib rikkuda kliendi töö.
Uue kohustusliku sisendvälja lisamine muudab vanad päringud vigaseks.
Range sisendi valideerimise korral võib ka sisendvälja eemaldamine rikkuda olemasolevate klientide töö.
Uue välja lisamine vastusesse on üldjuhul ohutu, kui klient oskab tundmatuid välju ignoreerida.

## Reaalse API kontrollimine

| Katse | HTTP staatus | Leping |
| Edukas ost | 201 | OK |
| Vigased ostuandmed | 422 | OK |
| Vabu kohti ei jätku | 409 | OK |

Eduka ostu korral loodi ost ID-ga 7001 ja tagastati Location päis /api/v1/orders/7001.
Vigaste andmete korral tagastati INVALID_INPUT koos nelja välja vigadega.
Vaade kohtade puudumisel tagastati CONFLICT.

## Katse tulemus

Käivitasin käsud:

- node materials/check-contract.js
- node materials/c07-live-check.js

Kõik 32 automaatset kontrolli läbiti edukalt.
Kõik kolm reaalse API vastust vastasid lepingule.