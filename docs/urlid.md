# Ülesanne 4 - URL lahti võetud

## 1. https://piletikassa.example.ee:8443/events/12?sort=date&available=2#seats
| Osa | Väärtus | Mida ütleb |
| Skeem | https | Kasutatakse turvalist HTTPS ühendust. |
| Host | piletikassa.example.ee | Serveri nimi. |
| Port | 8443 | Serveri ühenduse port. |
| Tee | /events/12 | Sündmuse number 12. |
| Päringustring | sort=date&available=2 | Sorteerimine kuupäeva järgi ja vähemalt kaks vaba kohta. |
| Fragment | seats | Lehe kohtade osa. |

Tegelik port: 8443.

## 2. http://localhost:3000/api/buyers
| Osa | Väärtus | Mida ütleb |
| Skeem | http | Kasutatakse HTTP ühendust. |
| Host | localhost | Server töötab samas arvutis. |
| Port | 3000 | Serveri ühenduse port. |
| Tee | /api/buyers | Ostjate API aadress. |
| Päringustring | - | Puudub. |
| Fragment | - | Puudub. |

Tegelik port: 3000.

## 3. https://www.ut.ee/et/oppimine?utm_source=uudiskiri
| Osa | Väärtus | Mida ütleb |
| Skeem | https | Kasutatakse turvalist HTTPS ühendust. |
| Host | www.ut.ee | Tartu Ülikooli veebileht. |
| Port | - | Kasutatakse HTTPS vaikeporti 443. |
| Tee | /et/oppimine | Õppimise lehe aadress. |
| Päringustring | utm_source=uudiskiri | Näitab, et külastus tuli uudiskirjast. |
| Fragment | - | Puudub. |

Tegelik port: 443.

## Millised osad jõuavad serverini
| Osa | Jõuab serverini | Selgitus |
| Skeem | Kaudselt | Määrab ühenduse tüübi. |
| Host | Jah | Host saadetakse HTTP päises. |
| Port | Kaudselt | Määrab, millise pordiga ühendus luuakse. |
| Tee | Jah | Server saab teada, millist ressurssi küsitakse. |
| Päringustring | Jah | Server saab päringu parameetrid. |
| Fragment | Ei | Fragmenti kasutab ainult brauser. |

## Kontroll DevToolsiga
Lisasin veebilehe aadressi lõppu #test. Brauseri aadressiribal oli fragment olemas, aga Network-paneelis päringu aadressis seda ei olnud. Fragment ei jõua serverini.