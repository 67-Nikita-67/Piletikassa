# C16 – Taastumine ja tervik
## 1. Taasteharjutus
Kontrollisin kahte varukoopiate ja taastamise olukorda.
| Olukord | Tulemus | Probleemide arv |
| Korras | true | 0 |
| Halb | false | 3 |

Halvas olukorras leiti kolm probleemi:
- Varukoopia taastamist ei olnud kaua proovitud.
- Taastamise aeg oli 180 minutit, lubatud aeg oli 60 minutit.
- Varukoopia oli liiga vana.

Varukoopia olemasolust üksi ei piisa. Tuleb kontrollida, kas andmeid saab taastada ja kui kaua taastamine aega võtab.
Selles katses kasutasin taastamise arvutusmudelit.

## 2. Päring läbi serveri ja andmebaasi
Tegin kohaliku HTTP-päringu läbi Node.js serveri ja MySQL andmebaasi.
| Mõõdik | Tulemus |
| HTTP staatus | 200 |
| Koguaeg | 2,16 ms |
| Andmebaasi aeg | 0,68 ms |
| Rakenduse ja võrgu aeg | 1,49 ms |
| Andmebaasi osakaal | 31,29% |
| Kohtade arv andmebaasi vastuses | 12 |

Päring õnnestus. Andmebaasi aeg moodustas umbes kolmandiku kogu päringu ajast.

## 3. Päringu tee
| Etapp | Loeng | Aja-eelarve |
| DNS ja TLS | C04 ja C15 | 60 ms |
| Pöördproxy | C15 | 10 ms |
| Marsruut | C06 ja C07 | 5 ms |
| Õiguste kontroll | C11 | 10 ms |
| Valideerimine | C12 | 5 ms |
| Andmebaas | C09 ja C10 | 40 ms |
| Vastus | C04 ja C07 | 10 ms |
| Renderdamine | C02 ja C03 | 60 ms |
| Kokku | | 200 ms |

Aja-eelarve koosnes kaheksast etapist. Kõige suurema eelarvega olid DNS ja TLS ning renderdamine, mõlemad 60 ms.

## 4. Aja-eelarve kontroll
| Olukord | Koguaeg | Lubatud aeg | Mahub eelarvesse |
| Aeglane | 484 ms | 200 ms | Ei |
| Kiire | 90 ms | 200 ms | Jah |

Aeglase päringu mudelis kulus andmebaasile 420 ms. See oli kõige suurem probleem.
Kõigepealt tuleb parandada seda osa, mis võtab kõige rohkem aega. Väikese koodiosa optimeerimine ei anna suurt kasu, kui põhiline probleem on andmebaasis.

## 5. Edasised tööriistad
| Tööriist | Kasu | Puudus |
| Mikroteenused | Teenuste eraldi arendamine ja skaleerimine | Võrgutõrked |
| ORM | Lihtsam andmebaasi kasutamine | N+1 probleem |
| IaC | Korratav infrastruktuur | Konfiguratsiooni hooldamine |
| Kubernetes | Konteinerite haldamine | Keeruline seadistus |
| Sõnumijärjekord | Asünkroonne töö | Lisateenus ja korduvad sõnumid |

Uut tehnoloogiat tuleks kasutada siis, kui see lahendab olemasoleva probleemi. Iga uus süsteemi osa vajab ka hooldamist.

## 6. Kursuse kokkuvõte
Kursuse jooksul õppisin veebirakenduse arendamist alates kliendi- ja serveripoolsest loogikast kuni andmebaaside, turvalisuse, pilveteenuste, juurutamise ja seireni.
Piletikassa projekti juures sain katsetada erinevaid tehnoloogiaid ning mõõta rakenduse ja andmebaasi tööd.
Minu arvates peab hea rakendus olema lihtne, turvaline, töökindel ja kergesti hooldatav.
Kõik 20 kontrolli läbiti edukalt.
Kõige parem arhitektuur on see, millest sa kell kolm öösel aru saad.