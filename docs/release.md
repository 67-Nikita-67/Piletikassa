# C15 – HTTPS, pöördproxy ja väljalase
## 1. Pöördproxy seadistus
Kontrollisin kahte proxy seadistust.
| Seadistus | Tulemus | Puudused |
| Halb | false | 4 |
| Korrektne | true | 0 |

Halvas seadistuses olid järgmised probleemid:
- HTTP ei suunanud HTTPS-i.
- Host päis ei jõudnud rakenduseni.
- Rakendus ei näinud kliendi IP-aadressi.
- Rakendus ei saanud õiget protokolli infot.

## 2. Nginx ja trust proxy
Käivitasin Nginxi Docker-konteineris ja kontrollisin Expressi käitumist.
| Trust proxy | IP-aadress | Protokoll |
| true | 203.0.113.7 | https |
| false | 127.0.0.1 | http |

Kui trust proxy oli lubatud, kasutas Express proxy kaudu edastatud IP-aadressi ja protokolli.
Katses kasutasin test-IP-aadressi ja edastatud HTTPS-protokolli päist. Päris TLS-ühendust ei loonud.

## 3. Turvapäised
| Turvapäis | Väärtus |
| X-Content-Type-Options | nosniff |
| X-Frame-Options | DENY |

Mõlemad turvapäised lisati Nginxi kaudu.

## 4. HTTPS-sertifikaadid
| Omadus | Let's Encrypt | Tasuline sertifikaat |
| Hind | Tasuta | Tasuline |
| Kehtivusaeg | Lühike | Sõltub sertifikaadist |
| Uuendamine | Võimalik automatiseerida | Sõltub pakkujast |
| Krüpteerimine | Jah | Jah |
| Domeeni kontroll | Jah | Jah |
| Klienditugi | Kogukond ja dokumentatsioon | Sõltub paketist |

Piletikassa jaoks kasutaksin tasuta sertifikaati koos automaatse uuendamisega.
Kontrollisin sertifikaadi kehtivust arvutusmudelis.

| Päevi jäänud | Seis | Tegevus |
| 60 | ok | Sertifikaat kehtib |
| 25 | renew | Uuendada sertifikaat |
| 0 | EXPIRED | Sertifikaat on aegunud |

## 5. Väljalaskekontroll
| Konroll | Küsimus | Teema |
| Tests | Kas testid on rohelised? | C12 ja C15 |
| Security | Kas turvakontroll on tehtud? | C11 ja C12 |
| Secrets | Kas saladused on kaitstud? | C14 ja C15 |
| Migration | Kas migratsioon on kontrollitud? | C09 ja C15 |
| Backup | Kas varukoopia on taastatud? | C14 |
| HTTPS | Kas HTTPS töötab? | C15 |
| Monitoring | Kas seire ja hoiatused töötavad? | C14 |

Kontrollisin kahte väljalaske olukorda.
| Olukord | Väljalase lubatud | Puudused |
| Valmis | Jah | Puuduvad |
| Puudulik | Ei | Backup ja monitoring |

Ilma kontrollitud varukoopia ja seireta ei tohiks uut versiooni avaldada.

## 6. Kolme serveri vastutus
| Server | Vastutus |
| Web server | Turvapäised ja HTTP suunamine HTTPS-i |
| Application server | Marsruudid ja äriloogika |
| Database server | Võõrvõtmed ja unikaalsuse kontroll |

## 7. Seire
Kui rakendus öösel ei tööta, peab seiresüsteem saatma automaatse hoiatuse vastutavale inimesele. Ilma seireta võime probleemist teada saada alles kasutajate kaudu.

## 8. Kokkuvõte
Katsetasin Nginxi, Expressi trust proxy seadistust, turvapäiseid, sertifikaadi kehtivuse mudelit ja väljalaskekontrolli.
Nginxi katse toimus kohalikus Docker-keskkonnas. Avalikku serverisse rakendust ei juurutanud.
Kõik 21 kontrolli läbiti edukalt.