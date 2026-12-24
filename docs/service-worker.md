# C05 – Ülesanne 6. Teenustöötaja ja võrguta pilet
## 1. Service Workeri registreerimine

Service Worker registreeriti aadressil http://localhost:3055/.
Chrome DevTools näitas, et Service Worker on aktiveeritud ja töötab.

## 2. Vahemälu versioonid

Enne aktiveerimist:
- piletikassa-v1
- piletikassa-v2
- piletikassa-v3

Pärast aktiveerimist:
- piletikassa-v3
Vanad vahemälu versioonid eemaldati edukalt.

## 3. Installimise ja aktiveerimise kontroll

| Kontroll | Tulemus |
| Shell-failide arv | 11 |
| skipWaiting | true |
| clientsClaim | true |

Rakenduse põhifailid salvestatakse vahemällu installimise ajal.

## 4. Vahemälu strateegiad

| Ressurss | Strateegia |
| Rakenduse põhifailid | Cache First |
| Sündmuste nimekiri | Network First |
| Varem avatud pilet | Cache First |
| Ostude nimekiri | Network Only |
| Uue pileti loomine | Network Only |

## 5. Offline-režiimi kontroll

| Tegevus | Tulemus |
| Sündmuste nimekirja kuvamine | Töötab |
| Varem salvestatud pileti kuvamine | Töötab |
| Ostude nimekirja laadimine | Ei tööta |
| Uue pileti loomine | Ei tööta |

Näidispileti andmed:
- ID: 5003
- Sündmus: 1
- Piletite arv: 2
- Pileti kood: PK-5003
Offline-režiimis kasutatakse varem vahemällu salvestatud andmeid.

## 6. Turvalisus

Ostude nimekirja ja POST-päringuid ei salvestata vahemällu.
Uue pileti loomine vajab võrguühendust, sest server peab kontrollima vabade kohtade olemasolu.
Varem salvestatud näidispiletit saab kuvada ka ilma internetiühenduseta.

## 7. Kontrollide tulemused

19 kontrolli 19-st läbisid edukalt.