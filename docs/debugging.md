# Ülesanne 1 - Keel, ulatus ja silumine
## Funktsioonide kontroll

| Funktsioon | Tulemus |
| freeText(0) | Välja müüdud |
| freeText(25) | 25 vaba kohta |
| freeText(-1) | Vigane sisend |
| price("standard", 2) | 36 |
| price("vip", 2, 5) | 75 |
| withVat(100) | 124 |
| seatLabel(3, 12) | 3-12 |
| price("unknown") | RangeError |

## Ulatus

scopeDemo(3):
- var_: [3, 3, 3]
- let_: [0, 1, 2]

Var kasutab tsüklis sama muutujat.
Let loob iga kord uue muutuja.

## Hoisting

| Kontroll | Tulemus |
| var_before | undefined |
| var_after | 18 |
| let_before | ReferenceError |
| let_after | 120 |

Var on enne deklaratsiooni olemas,
aga selle väärtus on undefined.
Let-muutujat ei saa enne deklaratsiooni kasutada.

## Võrdlemine

| Avaldis | Tulemus |
| 0 == "" | true |
| 0 === "" | false |
| "6" == 6 | true |
| null == undefined | true |
| null === undefined | false |
| NaN === NaN | false |
== võib teisendada andmetüüpe.
=== ei teisenda andmetüüpe.
Kaheksa tavalist väära väärtust:
false, 0, -0, 0n, "", null, undefined ja NaN.

## Sulund

Lõin createCart funktsiooniga ostukorvi.
Lisasin kaks standardpiletit ja ühe VIP-pileti.
Kogusumma oli 71 eurot.
cart.rows tagastas undefined.
Sisemine massiiv rows ei ole väljast otse kättesaadav.

## Prototüübiahel

| Kontroll | Tulemus |
| chain | true |
| class_type | function |
| this_with_object | VIP |
| this_detached | TypeError |

Child pärib Base klassi prototüübi.
JavaScriptis on klassi typeof väärtus function.
This sõltub meetodi kutsumise viisist.

## Silumine

Kasutasin Chrome DevToolsi Sources-paneeli.
Tingimuslik katkestuspunkt asus real 31.
Tingimus:
tier === "vip"

Programm peatus VIP-hinnaklassi korral.
Muutujate väärtused:

- tier: "vip"
- qty: 2
- extraSum: 0

Tundmatu hinnaklassi korral sain RangeError-i.