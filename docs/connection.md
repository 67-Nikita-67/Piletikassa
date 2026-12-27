# C07 – Ümberühendamine ja API-stiilid
## Klientrakenduse ühendamine

Klientrakendus kasutab uut API versiooni /api/v1.
API baasaadress määratakse konfiguratsioonis. Aadressi muutmiseks ei ole vaja muuta kõiki kliendi päringuid.
Suhtelise aadressi kasutamisel samal päritolul ei ole CORS-i seadistamist vaja.
Varasem C05 klientrakendus jäi alles. C07 jaoks loodi eraldi API-kiht.

## CORS

Lubatud päritolud määratakse keskkonnamuutujaga CORS_ORIGINS.

| Katse | Lubatud |
| Lubatud päritolu | Jah |
| Tundmatu päritolu | Ei |
| Origin päis puudub | Jah |
| Seadistamata päritolu | Ei |

Curl abil kontrollisin kahte päritolu:
- http://localhost:5173 – vastuses oli Access-Control-Allow-Origin päis.
- https://kuri.ee – vastuses puudus Access-Control-Allow-Origin päis.

Mõlemal juhul tagastas server HTTP 200, kuid brauser ei luba tundmatul päritolul vastust lugeda.

## API-stiilide võrdlus

| Tegevus | REST | GraphQL | gRPC |
| Sündmuste nimekiri | 1 | 1 | 1 |
| Sündmus ja saaliplaan | 2 | 1 | 2 |
| Pileti ostmine | 1 | 1 | 1 |

Tabel näitab päringute arvu kasutatud katsemudelis.
REST võimaldab GET-päringute puhul kasutada HTTP vahemälu. Pileti ost muudab serveri andmeid ja seda ei salvestata vahemällu.
GraphQL võimaldab küsida seotud andmeid ühe päringuga.
gRPC sobib kiireks suhtluseks serverite vahel.

## API-stiili valimine

- Brauserirakendus – REST, sest seda on lihtne kasutada HTTP ja fetch abil.
- Serveritevaheline suhtlus – gRPC, sest see sobib väikese viivitusega suhtluseks.
- Keeruliste seotud andmetega mobiilirakendus – GraphQL, sest andmed saab küsida ühe päringuga.
- Lihtne mobiilirakendus – REST, sest keerulisemat lahendust ei ole vaja.

## Brauseris tehtud katsed

| Tegevus | HTTP staatus |
| Sündmuste nimekiri | 200 |
| Hinna filtreerimine | 200 |
| Lehekülgedeks jagamine | 200 |
| Sündmuse andmed | 200 |
| Saaliplaan | 200 |
| Edukas ost | 201 |
| Vigased ostuandmed | 422 |
| Vabu kohti ei jätku | 409 |

Kõik päringud andsid oodatud tulemuse.

## Katse tulemus

Käivitasin käsu `node materials/check-connection.js`.
Kõik 34 kontrolli läbiti edukalt.
Kontrollisin API päringuid ka brauseri Network vahekaardil ja CORS-i käskude curl.exe abil.