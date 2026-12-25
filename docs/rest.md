# C07 – REST-i kuju
## PUT ja PATCH

PUT asendab kogu ressursi sisu, kuid ID jääb samaks.
PATCH muudab ainult määratud välju.
Katses muutis PUT sündmuse nime, toimumiskohta ja hinda ning eemaldas note-välja. PATCH muutis ainult hinna 15 eurolt 20 eurole.

## HTTP staatuskoodid

| Kood | Põhjus |
| 400 | Vigane JSON |
| 422 | Negatiivne piletite arv |
| 422 | Ostus määratud sündmust ei ole olemas |
| 404 | Sündmust ei leitud |
| 409 | Koht on juba hõivatud |
| 409 | Vabu kohti ei jätku |
| 409 | Ost on juba tühistatud |
| 401 | Kasutaja ei ole sisse loginud |
| 403 | Kasutajal puuduvad korraldaja õigused |

Lubamatu HTTP meetodi korral tagastatakse 405 ja Allow päis näitab lubatud meetodeid: GET, HEAD, OPTIONS.

## Idempotentsus

PUT on idempotentne, sest sama päringu kordamine ei muuda lõpptulemust.
POST ei ole tavaliselt idempotentne, sest korduv päring võib luua uue ostu.
Idempotency-Key aitab vältida topeltoste. Server seob võtme päringu tulemusega ja tagastab korduva päringu korral sama tulemuse.

## API versioonid

Praegune API kasutab aadressi /api/v1/events.
Kui price asendatakse väljaga priceCents, saab luua uue versiooni /api/v2/events. Vana versioon jääb olemasolevate klientide jaoks tööle.

## Katse tulemus

Käivitasin käsu `node materials/check-rest.js`.
Kõik 37 kontrolli läbiti edukalt.