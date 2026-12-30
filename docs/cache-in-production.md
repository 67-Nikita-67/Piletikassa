# C16 – Kliendipoolne jõudlus ja vahemälu
## 1. Andmete pakkimine
Võrdlesin sama JSON-vastuse suurust ilma pakkimiseta, Gzipiga ja Brot liga.
| Meetod | Suurus | Kokkuhoid |
| Pakkimata | 36 785 B | 0% |
| Gzip | 1338 B | 96% |
| Brotli | 719 B | 98% |

Brotli andis kõige väiksema tulemuse. Andmete pakkimine vähendab võrgu kaudu saadetavate andmete mahtu.

## 2. Juba pakitud sisu
Kasutasin juhuslikke baite juba pakitud faili mudelina.
| Sisu | Suurus |
| Enne pakkimist | 50 000 B |
| Pärast pakkimist | 50 038 B |

Pärast pakkimist suurenes faili suurus 38 baidi võrra. Juba pakitud sisu uuesti pakkimine ei anna tavaliselt head tulemust.

## 3. Pakkimise valik
| Sisu tüüp | Pakkimine | Põhjus |
| JSON | Jah | Tekstiline sisu |
| HTML | Jah | Tekstiline sisu |
| CSS | Jah | Tekstiline sisu |
| JavaScript | Jah | Tekstiline sisu |
| PNG | Ei | Juba pakitud vorming |
| MP4 | Ei | Juba pakitud vorming |

## 4. Väikeste vastuste pakkimine
| Vastuse suurus | Pakkimine |
| 300 B | Ei |
| 900 B | Ei |
| 1500 B | Jah |
| 5000 B | Jah |

Katses kasutatud minimaalne pakkimise suurus oli 1024 baiti. Väga väikeste vastuste pakkimine ei pruugi anda piisavat kasu.

## 5. Vahemälu strateegiad
| Faili tüüp | Strateegia |
| HTML | Lühike kehtivusaeg ja valideerimine |
| JavaScript | Räsi failinimes |
| CSS | Räsi failinimes |
| Pildid | Räsi failinimes |
| API | Lühike kehtivusaeg ja valideerimine |

HTML-dokument peab tavaliselt olema saadaval kindla URL-i kaudu. JavaScripti ja CSS-i failide nimed võivad muutuda koos nende sisuga.
Näiteks app.a123bc.js faili muutmisel saab uus fail uue nime. Brauser laadib siis uue versiooni.

## 6. CDN
Arvutasin serveri koormuse 92% CDN-i tabamusega.
| Omadus | Tulemus |
| Kõik päringud | 100 000 |
| CDN-i tabamus | 92% |
| Serverini jõudnud päringud | 8000 |
| Säästetud päringud | 92 000 |

CDN vähendab serveri koormust. See oli arvutusmudel, mitte päris CDN-i koormustest.

## 7. Vahemälu uuendamine
| Meetod | Jõustumine |
| Räsi failinimes | Kohe uue URL-i kasutamisel |
| CDN-i puhastamine | Võib võtta minuteid |
Vale vahemälu seadistuse korral võib CDN salvestada ka vigase vastuse. Seetõttu tuleb valida õiged vahemälu reeglid.

## 8. Kokkuvõte
Piletikassa projektis kasutaksin Gzipi või Brotli pakkimist, staatiliste failide vahemälu ja CDN-i. Isiklikke ostuandmeid ei paneks avalikku vahemällu.
Kõik 15 kontrolli läbiti edukalt.