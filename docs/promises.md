# C05 – Ülesanne 2. Lubadused ja async/await
## 1. Promise chain ja async/await

Mõlemad variandid tagastasid sama tulemuse:
- ID: 1
- Nimi: Sügiskontsert
- Hind: 24
Mõlema variandi tegevuste järjekord oli:
1. sain sündmuse
2. lisasin hinna
3. finally
Async/await on minu jaoks lihtsam lugeda, sest kood sarnaneb sünkroonsele koodile.

## 2. Järjestikune ja paralleelne täitmine

| Täitmise viis | Mõõdetud aeg |
| Järjestikune | 268 ms |
| Paralleelne | 90 ms |
| Kiirendus | 2,98 korda |

Promise.all võimaldab sõltumatuid ülesandeid paralleelselt täita. Seetõttu oli paralleelne täitmine peaaegu kolm korda kiirem.
Kui ühe päringu tulemus sõltub teise päringu tulemusest, tuleb kasutada järjestikust täitmist.

## 3. Promise.allSettled

Õnnestunud ülesanded:
- seatmap
- prices
Ebaõnnestunud ülesanne:
- soodustused kukkusid
Promise.allSettled tagastab kõikide lubaduste tulemused ka siis, kui mõni lubadus ebaõnnestub.
Piletikassas saab näiteks kuvada istekohtade infot ja hindu isegi siis, kui soodustuste laadimine ebaõnnestub.

## 4. Promise.race ja ajalõpp

- Ajalõpp: 62 ms
- Algse töö lõpetamise aeg: 202 ms
Promise.race tagastas ajalõpu enne algse töö lõpetamist.
See ei katkestanud algset tööd, mis jätkus kuni lõpetamiseni.

## 5. Async-funktsiooni tagastusväärtus

Arvu tagastav async-funktsioon tagastas Promise-objekti.
Kontrolli tulemus: true.
Async-funktsioon tagastab alati Promise'i, isegi kui funktsioonis tagastatakse tavaline arv.

## 6. Kontrollide tulemused

17 kontrolli 17-st läbisid edukalt.