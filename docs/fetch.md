# C05 – Ülesanne 3. Fetch: neli olekut ja vead
## 1. Kasutajaliidese neli olekut

| Olek | Kirjeldus |
| Loading | Andmete laadimine toimub |
| Data | Andmed laaditi edukalt |
| Empty | Päring õnnestus, kuid andmed puuduvad |
| Error | Andmete laadimisel tekkis viga |

## 2. Päringute tulemused

| Päring | HTTP staatus | Tulemus |
| /api/events?slow=900 | 200 | Aeglane päring |
| /api/events | 200 | Andmed laaditi |
| /api/events?empty | 200 | Tühi nimekiri |
| /api/events?err | 500 | Serveri viga |
| /api/events?broken | 200 | Vigane JSON |

Aeglase päringu mõõdetud aeg oli 912 ms. Tavalised päringud kestsid umbes 1 ms.

## 3. Vigade käsitlemine

Fetch ei tekita HTTP 404 või 500 staatuse korral automaatselt erindit. Seetõttu tuleb kontrollida response.ok väärtust.
Vigase JSON-i korral võib server tagastada staatuse 200, kuid andmete töötlemisel tekib formaadiviga.
Võrguvea korral lükatakse fetch'i Promise tagasi.

## 4. Korduvate päringute ühendamine

| Päringute tegemise viis | Tegelike päringute arv |
| Kaks samaaegset päringut | 1 |
| Kaks järjestikust päringut | 2 |

Samaaegsed identsed päringud ühendati üheks päringuks. Järjestikuste päringute korral saadeti serverile kaks eraldi päringut.
See vähendab serveri koormust ja väldib üleliigseid päringuid.

## 5. Kasutamine Piletikassas

- Loading – sündmuste laadimine.
- Data – sündmuste nimekirja kuvamine.
- Empty – sobivaid sündmusi ei leitud.
- Error – serveri või võrgu vea kuvamine.

## 6. Kontrollide tulemused

21 kontrolli 21-st läbisid edukalt.