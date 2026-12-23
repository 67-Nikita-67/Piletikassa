# Ülesanne 2 - Massiivid ja objektid
## Massiivimeetodid

| Meetod | Ülesanne |
| map | Arvutab vabad kohad ja täitumuse. |
| filter | Leiab vabade kohtadega sündmused. |
| find | Leiab sündmuse ID järgi. |
| reduce | Arvutab kogutulu. |
| some | Kontrollib, kas leidub vabu kohti. |
| every | Kontrollib, kas kõik on välja müüdud. |

## Tulemused

| Sündmus | Kohtade arv | Müüdud | Vabu kohti | Täitumus |
| Uusaastakontsert | 100 | 75 | 25 | 75% |
| Teatrietendus | 80 | 68 | 12 | 85% |
| Muusikafestival | 200 | 200 | 0 | 100% |

Vabade kohtadega sündmusi on 2.
Näidisandmete kogutulu on 3050 eurot.
anyFree tagastas true.
findById leidis ID 2 järgi Teatrietenduse.

## Tühi massiiv

| Kontroll | Tulemus |
| allSoldOut([]) | false |
| allSoldOut([{seats: 2, sold: 2}]) | true |
| [].every(x => false) | true |

Every tagastab tühja massiivi korral true.
Seetõttu kontrollin enne massiivi pikkust.

## Sortimine

[10, 9, 1].sort() -> [1, 10, 9]
[10, 9, 1].sort((a, b) => a - b) -> [1, 9, 10]

Tavaline sort järjestab väärtused sõnedena.
Vabae kohtade järgi sortimise tulemus:

| Sündmus | Vabu kohti |
| Muusikafestival | 0 |
| Teatrietendus | 12 |
| Uusaastakontsert | 25 |
Pärast sortimist jäi algse massiivi järjekord samaks.
Kasutasin massiivi koopiat.
Võrdsete väärtuste korral järjestan sündmused ID järgi.

## Objektid

Kasutasin destruktureerimist, ümbernimetamist
ja vaikeväärtusi.
Summary funktsiooni tulemus:

- title: Teatrietendus
- venue: Tartu
- free: 12
- price: 25

Korraldaja puudumisel tagastas organizerName
väärtuse "Teadmata".

| Kontroll | Tulemus |
| seatsText({seats: 0}) | 0 kohta |
| 0 \|\| 18 | 18 |
| 0 ?? 18 | 0 |

Operaator ?? säilitab väärtuse 0.
Operaator || käsitleb väärtust 0 väärana.

## JSON

pack({a: null, b: undefined}) -> {"a":null}
JSON.stringify säilitab null-väärtuse,
aga objekti undefined-väli kaob.

unpack("{broken") -> null

Vigase JSON-i korral tagastas funktsioon null.
Try/catch aitab vältida programmi katkemist.