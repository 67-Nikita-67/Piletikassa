# C08 – Taustatööd, cron ja idempotentsus
## Idempotentsus

Idempotentsusvõti aitab vältida sama tegevuse korduvat täitmist.
| Olukord | Tulemus |
| Uus võti | next |
| Sama võti ja keha, töö pooleli | running |
| Sama võti ja keha, töö valmis | repeat |
| Sama võti, erinev keha | conflict |

Korduva päringu korral tagastatakse salvestatud vastus ja uut ostu ei looda.
Ebaõnnestunud töö korral vabastatakse võti, et klient saaks uuesti proovida. Vanad võtmed aeguvad pärast määratud aega.

## Taustatööde järjekord
Taustatöid saab täita eraldi HTTP päringust.
Piletikassas saab järjekorda panna e-kirjade saatmise ja PDF-failide loomise.
Ebaõnnestunud tööd proovitakse uuesti. Pärast kolme ebaõnnestunud katset lisatakse töö surnukirjade nimekirja.
Katses tekkis viga SMTP maas. Pärast kolme katset töö peatati ning vea kirjeldus ja katsete arv salvestati.
See võimaldab ebaõnnestunud töid hiljem uurida.

## E-kirja saatmine

Katses loodi järgmine e-kirja töö:
- Saaja: mari@example.ee
- Pealkiri: Pilet: Sügiskontsert
- Korduvusvõti: email:order:7001

Korduvusvõti takistab sama ostu e-kirja korduvat lisamist järjekorda.
Pileti ostmine ei pea ootama e-kirja saatmist ega ebaõnnestuma SMTP vea tõttu.

## Cron ja ajaaknad
Ajaakna võti on sama tunni jooksul ühesugune.
Järgmises tunnis genereeritakse uus võti.
See aitab koos idempotentsuskontrolliga vältida sama ajastatud töö korduvat täitmist.

## Aegunud broneeringud
| ID | Lõplik olek | Tulemus |
| 1 | expired | Vabastati |
| 2 | pending | Ei ole veel aegunud |
| 3 | purchased | Ostetud pilet jäi alles |
| 4 | expired | Oli juba aegunud |

Esimesel käivitamisel vabastati broneering ID-ga 1.
Teisel käivitamisel ei vabastatud ühtegi broneeringut. Tulemus oli tühi massiiv.
See näitab, et broneeringute vabastamine on idempotentne.

## Katse tulemus
Käivitasin käsu `node materials/check-background-jobs.js`.
Kõik 31 kontrolli läbiti edukalt.
Katses kasutati mälupõhist järjekorda ja simuleeritud SMTP viga.