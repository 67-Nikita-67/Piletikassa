# C16 – Töökindlus ja tõrgetega toimetulek
## 1. Serveri korrektne seiskamine
Katsetasin serveri seiskamist poolelioleva HTTP-päringu ajal.
| Kontroll | Tulemus |
| Pooleliolevaid päringuid | 1 |
| Vana päring lõpetati | Jah |
| Päring avatud ühendusel | 503 |
| Uus ühendus | not connected |
| Ooteaeg | 406 ms |
| Lõpetamata päringuid | 0 |
| Sõltuvused suleti | Jah |

Server ootas poolelioleva päringu lõpetamist. Uus päring olemasoleva ühenduse kaudu sai vastuse 503. Uut ühendust ei saanud enam luua, sest server lõpetas ühenduste vastuvõtmise.
Selline seiskamine aitab vältida pooleliolevate ostude katkestamist rakenduse uuendamisel.

## 2. Kaitselüliti ehk Circuit Breaker
Katsetasin nelja järjestikust kutset mittetöötavale teenusele.
| Kutse | Vastuseaeg |
| 1 | 127 ms |
| 2 | 129 ms |
| 3 | 129 ms |
| 4 | 0 ms |

Pärast kolme ebaõnnestunud kutset läks kaitselüliti olekusse open. Neljas kutse lõpetati kohe, sest mittetöötava teenuse poole enam ei pöördutud.
Pärast ooteaega tehti uus edukas proovikutse. Kaitselüliti läks tagasi olekusse closed.

## 3. Rakenduse osaline töö
Katsetasin olukorda, kus soovituste teenus ei töötanud.
| Rakenduse osa | Tulemus |
| Sündmused | Saadaval |
| Hinnad | Saadaval |
| Soovitused | Puuduvad |
| Leht kuvatakse | Jah |

Lehte sai kasutada ka ilma soovitusteta.

## 4. Sõltuvuste tõrked
| Sõltuvus | Tõrge | Rakenduse käitumine |
| Sündmuste teenus | Ei vasta | Kuvatakse veateade |
| Soovituste teenus | Ei vasta | Soovitusi ei kuvata |
| Hinnateenus | Ei vasta | Ostu ei lubata |
| Makseteenus | Ei vasta | Maksmine peatatakse |
| Pildihoidla | Ei vasta | Kuvatakse asenduspilt |
| E-posti teenus | Ei vasta | Kinnituse saatmist saab hiljem korrata |

Need on võimalikud lahendused Piletikassa projekti jaoks. Kõiki neid teenuseid eraldi ei katsetatud.

## 5. Kokkuvõte
Serveri korrektne seiskamine aitab lõpetada pooleliolevad päringud. Kaitselüliti vähendab mittetöötava teenuse poole tehtavaid päringuid.
Osaline töö on parem kui kogu rakenduse peatamine, kui puuduv teenus ei ole põhifunktsiooni jaoks vajalik.
Kõik 16 kontrolli läbiti edukalt.