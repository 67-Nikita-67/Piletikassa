# C06 – Ülesanne 2. Puhas http-server ja keskkond
## 1. Konfiguratsiooni kontroll

| Olukord | Tulemus |
| DB_URL puudub | Error: Puuduvad keskkonnamuutujad: DB_URL |
| Mõlemad muutujad puuduvad | Error: Puuduvad keskkonnamuutujad: DB_URL, SESSION_SECRET |
| Vigane PORT | RangeError: Vigane PORT |
| Korrektne konfiguratsioon | Port 3006 |

Konfiguratsiooni kontrollitakse enne serveri käivitamist. Kui vajalikud keskkonnamuutujad puuduvad, server ei käivitu.

## 2. Konfiguratsiooni turvalisus

| Parameeter | Logis kuvatud väärtus |
| port | 3006 |
| kind | development |
| databaseUrl | *** |
| sessionKey | *** |

Salajasi väärtusi logides ei kuvata.
.env faili ei lisata GitHubi, sest see võib sisaldada paroole ja muid tundlikke andmeid.

## 3. Päringu keha suuruse piirang

| Kontroll | Tulemus |
| GET enne suurt päringut | 200 |
| 1,2 MB päringu keha | aborted |
| GET pärast suurt päringut | 200 |

Server katkestas liiga suure päringu, sest keha suuruse piirang oli 1 MB.
Pärast katkestamist jätkas server normaalset tööd.
Keha suuruse piirang aitab vältida liigset mälukasutust.

## 4. Puhas HTTP ja Express

| Puhas HTTP-server | Express |
| Keha käsitsi lugemine | express.json() |
| Marsruutide käsitsi võrdlemine | app.get() |
| URL-i parameetrite töötlemine | req.params |
| JSON-vastuse käsitsi loomine | res.json() |
| 404 käsitleja käsitsi loomine | Vaikimisi 404 vastus |

Express lihtsustab serveri loomist ja vähendab korduva koodi hulka.

## 5. Kontrollide tulemused

29 kontrolli 29-st läbisid edukalt.