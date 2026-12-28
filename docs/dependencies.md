# Ülesanne 5 – Sõltuvused, logi ja AI-kood
## Tehtud töö
Uurisin NPM-i sõltuvusi, pakettide versioone, turvaauditi tulemusi, logide puhastamist ja AI genereeritud koodi kontrollimist.

## Sõltuvuste arv
Paigaldasin TypeScripti ja võrdlesin pakettide kirjete arvu package-lock.json failis.
| Mõõtmine | Pakettide kirjete arv |
| Enne paigaldamist | 239 |
| Pärast paigaldamist | 261 |
| Erinevus | 22 |
NPM-i paigalduskäsk teatas kahe paketi lisamisest.

## NPM turvaaudit
Käivitasin npm audit käsu ja analüüsisin projekti tegelikke tulemusi.
| Näitaja | Tulemus |
| Pakettide arv | 261 |
| Turvanõrkused | 0 |
| Kõrged ja kriitilised turvanõrkused | 0 |
| Turvanõrkuste osakaal | 0% |
| Ehituse peatamine | false |

Audit ei leidnud teadaolevaid turvanõrkusi.

## Pakettide hindamine
Kontrollisin usaldusväärse ja kahtlase näidispaketi omadusi. Usaldusväärne pakett läbis kontrolli ning kahtlasel paketil tuvastati neli ohumärki.

## Logide puhastamine
Realiseerisin funktsiooni, mis eemaldab logidest tundlikud andmed.
| Väli | Tulemus |
| password | eemaldatud |
| email | eemaldatud |
| authorization | eemaldatud |
| apiKey | eemaldatud |
| userId | säilitatud |
| path | säilitatud |

Kontrollisin ka pesastatud objektides ja massiivides olevate tundlike andmete eemaldamist.

## AI-koodi kontrollimine
Näidiskoodis tuvastati kolm võimalikku probleemset kohta:
- innerHTML kasutamine
- Shelli käsu käivitamine
- Tühi catch-plokk

Need on kontrollimist vajavad kandidaadid, mitte kinnitatud turvavead.

## Testimise tulemus
Kõik 29 kontrolli läbiti edukalt.
Tulemus: 29 kontrolli OK.

## Kokkuvõte
Sain aru, miks sõltuvusi tuleb regulaarselt kontrollida, miks tundlikke andmeid ei tohi logidesse salvestada ja miks AI genereeritud koodi tuleb enne kasutamist üle vaadata.