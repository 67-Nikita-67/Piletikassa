# C08 – Olekuta server
## Olekuta server
Olekuta server ei hoia vajalikku jagatud olekut ainult enda mälus.
Kui rakendusel on mitu serveri eksemplari, peavad kõik eksemplarid pääsema samadele andmetele ligi.

## Mälus oleva oleku probleemid

| Olek | Probleem kahe serveriga | Lahendus |
| Session | Juhuslik väljalogimine | Redis või andmebaas |
| Cache | Vastus sõltub serverist | Jagatud Redis |
| WebSocket | Üks server ei näe teise serveri teateid | Redis Pub/Sub |
| Counter | Loendurid erinevad ja statistika on vale | Redis INCR või andmebaas |
| Scheduled job | Kaks kirja ühe ostu kohta | Jagatud tööjärjekord ja andmebaasi lukk |
| Uploaded file | Teine server tagastab 404 | Objektihoidla |

Ühe serveriga ei pruugi need probleemid ilmneda. Mitme serveri korral hakkavad andmed erinema.

## Rakenduses leitud probleemid

Funktsioon findProblems leidis katses kolm probleemi:
- session;
- websocket;
- scheduled_job.
Kõigi kolme puhul hoiti olekut serveri mälus. Funktsioon tagastas iga probleemi kirjelduse koos lahendusega.

## Hoidlate võrdlus

| Hoidla | Eelised | Puudused |
| Redis | Kiire, TTL ja Pub/Sub | Täiendav teenus, mis võib olla maas |
| Andmebaas | Püsivad andmed ja tehingud | Koormus iga päringuga |
| Objektihoidla | Kõik serverid näevad sama faili | Kirjutamisel saadetakse terve objekt |

Redis sobib kasutaja sessioonide, vahemälu ja WebSocketi teadete jagamiseks.
Andmebaas sobib püsivate andmete, ostude ja tehingute jaoks.
Objektihoidla sobib PDF-piletite, piltide ja suuremate failide hoidmiseks.
Sessioone ei ole mõistlik objektihoidlas hoida, sest need on väikesed ja sageli muutuvad andmed.

## Katse tulemus

Käivitasin kontrollid failis materials/check-scaling.js.
Kõik 11 kontrolli läbiti edukalt.
Funktsioon findProblems tuvastas kõik kolm testis määratud probleemi.
Katses analüüsiti serveri konfiguratsiooni. Eraldi Redis-serverit ega objektihoidlat ei paigaldatud.