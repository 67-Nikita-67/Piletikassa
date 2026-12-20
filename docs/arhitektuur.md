# Ülesanne 2 - Arhitektuuri valik
| Mudel | Kes hoiab andmeid | Kes otsustab | Kas sobib |
| Monoliit | Üks keskne rakendus | Keskne rakendus | Sobib, kui rakendus töötab serveris ja kontrollib kohtade broneerimist. |
| Partnervõrk | Võrgu erinevad arvutid | Võrgu osalejad | Ei ole hea valik, sest sama koha müümist mitmele inimesele on raskem vältida. |
| Klient-server | Server ja andmebaas | Server | Sobib, sest server kontrollib korraga kõiki ostusoove ja müüb koha ainult ühele inimesele. |

## Nõue, mis sunnib klient-serverit
Kui sada inimest tahavad korraga sama kohta osta, peab ainult üks inimene selle saama. Server kontrollib, kas koht on veel vaba. Brauser ei saa üksi otsustada, sest ta ei tea teiste kasutajate viimaseid tegevusi.

## Partnervõrgu näide
BitTorrent kasutab partnervõrku. Kasutajad saavad faile üksteisega jagada. Seal ei ole vaja otsustada, kes saab ühe kindla koha.

## Monoliit ja klient-server
Monoliit kirjeldab seda, kuidas rakenduse osad on kokku pandud. Klient-server kirjeldab kliendi ja serveri suhtlust. Monoliitne rakendus võib töötada ka serveris.