# C11 Ex4 – Maagiline link ja passkey
## 1. Maagilise lingi kontroll
| Katse | Tulemus |
| Unikaalsete märkide arv | 1000 |
| Esimene kasutamine | true |
| Korduv kasutamine | already used |
| Aegunud märk | expired |
| Algne märk hoidlas | false |

Kõik 1000 genereeritud märki olid erinevad.
Iga märk on 256-bitine ja kehtib 15 minutit.
Andmehoidlas säilitatakse ainult märgi SHA-256 räsi, mitte märki ennast.
Maagilist linki saab kasutada ainult ühe korra. Uue lingi väljastamisel saab vanad lingid tühistada.

## 2. Passkey tööpõhimõte
Katses kasutati testautentijat, mis genereeris P-256 võtmepaari.
Privaatvõti jääb seadmesse ja server säilitab ainult avaliku võtme.
Sisselogimisel genereerib server juhusliku väljakutse. Seade allkirjastab vajalikud andmed ning server kontrollib allkirja avaliku võtmega.

## 3. Passkey rünnakute kontroll
| Katse | Tulemus |
| Rikutud allkiri | allkiri ei klapi |
| Vale lähtekoht | lähtekoht |
| Vale rpId | rpId ei klapi |
| Teise seadme allkiri | allkiri ei klapi |
| Kordusmäng | väljakutse ei klapi |
| Kloonitud autentija | loendur ei kasvanud – võimalik kloon |

Kõik kuus rünnakukatset lükati tagasi.
Server kontrollib allkirja, väljakutset, lähtekohta, rpId väärtust ja autentija loendurit.
Juhuslik ühekordne väljakutse aitab vältida kordusmängurünnakuid.

## 4. Autentimismeetodite võrdlus

| Meetod | Andmeleke | Andmepüük |
| Parool | Lekkinud räsi võib proovida murda | Kasutaja võib sisestada parooli võltslehele |
| Maagiline link | Andmebaasis hoitakse märgi räsi | Link võidakse varastada |
| Passkey | Serveris hoitakse avalikku võtit | Kaitstud domeeniga sidumise abil |

Passkey vähendab andmepüügi riski, sest autentimine on seotud õige veebisaidiga.
Maagilise lingi turvalisus sõltub kasutaja e-posti konto turvalisusest.

## 5. Meetodi valik

| Kasutaja roll | Soovitatud meetod |
| Korraldaja | passkey |
| Tavakasutaja | magic_link |

Korraldajale sobib passkey, kuna tema kontol on rohkem õigusi.
Tavakasutajale võib sobida maagiline link, kui e-postist sõltumine on vastuvõetav.

## 6. Kokkuvõte
Selles ülesandes õppisin paroolita autentimist, ühekordsete märkide kasutamist ning avaliku ja privaatvõtme tööpõhimõtet.
Testautentija kasutas päris krüptograafilisi võtmeid ja allkirju, kuid katse ei olnud täielik WebAuthn brauseripõhine autentimine.
Kõik kuus rünnakukatset lükati edukalt tagasi.
Kontrollkäsk: node materials/check-passwordless.js
Tulemus: 26 kontrolli OK.
