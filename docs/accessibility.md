# Ülesanne 1 - Semantika ja ligipääsetavus
## Maamärgid

Lehel kasutasin header, nav, main, section ja footer elemente.
Igal sektsioonil on aria-labelledby.
Lehel on ainult üks main-element.
Tabelil on caption ning päistel scope.
Sündmuste kaardid on ul, li ja article elementidega.
Dekoratiivsetel piltidel on tühi alt-atribuut.

## Kontrastisuhted

| Värvipaar | Suhe | AA (4,5:1) |
| Põhitekst valgel | 17,40:1 | jah |
| Abitekst valgel | 7,72:1 | jah |
| Lingid valgel | 11,64:1 | jah |
| Tekst hallil taustal | 15,90:1 | jah |
| Lingid hallil taustal | 10,63:1 | jah |
| Hüppelingi valge tekst tumedal taustal | 11,64:1 | jah |

Fookuse äärise kontrast valgel taustal on 5,98:1
ja hallil taustal 5,46:1.

## Mida automaatkontroll ei leia

- Kas alt-tekst kirjeldab pilti õigesti.
- Kas klaviatuuri fookuse järjekord on loogiline.
- Kas maamärkide jaotus on mõistlik.
- Kas aria-label on kasutajale arusaadav.

## Klaviatuuriga kontrollimine

Vajutasin Tab-klahvi ja esimese elemendina ilmus hüppelink.
Enter-klahviga sain liikuda põhisisu juurde.
Lingid, vormiväljad ja nupud olid fookuses nähtavad.
Fookuse järjekord oli loogiline.