# Ülesanne 6 - Nõuded ja andmete üldpilt

## Rakenduse eesmärk

Piletikassa võimaldab kasutajatel leida sündmusi,
valida istekohti, osta pileteid ja siseneda sündmusele.

## Edukuse tingimused

1. Kasutaja leiab sobiva sündmuse.
2. Kasutaja saab valida vaba koha ja osta pileti.
3. Ostetud piletit saab sissepääsul kontrollida.

## Rollid

### Kasutaja

Kasutaja saab otsida sündmusi, valida istekohti,
osta pileteid ja vaadata oma pileteid.

Kasutaja roll on globaalne.

### Korraldaja

Korraldaja saab luua ja muuta oma sündmusi,
määrata hinnaklasse ning vaadata müüdud pileteid.

Korraldaja roll kehtib ühe sündmuse piires.
Korraldaja ei ole eraldi konto liik.
Sama inimene võib ühel sündmusel olla korraldaja
ja teisel sündmusel tavaline ostja.

### Süsteemihaldur

Süsteemihaldur haldab toimumiskohti ja saaliplaane.
Tema roll on globaalne, kuid seotud toimumiskohtadega.

## Funktsioonide tähtsuse järjekord

| Prioriteet | Funktsioon |
| 1 | Sündmuste otsimine ja vaatamine |
| 2 | Vaba istekoha valimine ja ajutine hoidmine |
| 3 | Pileti ostmine ja maksmine |
| 4 | Pileti kontrollimine sissepääsul |
| 5 | Sündmuste loomine ja muutmine |
| 6 | Hinnaklasside haldamine |
| 7 | Ostude ja piletite ajaloo vaatamine |
| 8 | Toimumiskohtade ja saaliplaanide haldamine |
| 9 | Ootenimekiri |

## Esimese nelja funktsiooni põhjendus

Kõigepealt peab kasutaja leidma sobiva sündmuse.
Seejärel peab ta saama valida vaba istekoha.
Pärast koha valimist ostab kasutaja pileti.
Lõpuks peab saama piletit sündmuse sissepääsul kontrollida.

Need neli funktsiooni moodustavad ühe tervikliku protsessi.

## Andmete üldpilt

```mermaid
erDiagram
    KASUTAJA ||--o{ SYNDMUS : korraldab
    TOIMUMISKOHT ||--o{ SYNDMUS : sisaldab
    TOIMUMISKOHT ||--o{ SAALIPLAAN : sisaldab
    SAALIPLAAN ||--o{ KOHT : sisaldab
    SYNDMUS ||--o{ HINNAKLASS : kasutab
    SYNDMUS ||--o{ OST : sisaldab
    KASUTAJA ||--o{ OST : teeb
    OST ||--|{ PILET : sisaldab
    KOHT ||--o{ PILET : seostub
    HINNAKLASS ||--o{ PILET : maarab
    PILET ||--o{ SISSEPAAS : kontrollitakse
    KOHT ||--o{ HOID : hoitakse
    KASUTAJA ||--o{ HOID : teeb
    SYNDMUS ||--o{ HOID : seostub
```

Hoid on eraldi olem.
See seob istekoha, sündmuse, ostja ja aegumisaja.
Hoid on ajutine ning aegub automaatselt.
Sama sündmuse kohta ei tohi korraga müüa sama istekohta mitu korda.

## Kaasaegne CSS

| Võte | Ülesanne | Mida asendas |
| :focus-visible | Ex1 | JavaScriptiga fookuse jälgimise |
| :has() | Ex2 | JavaScriptiga vanema elemendi klassi muutmise |
| :user-invalid | Ex2 | JavaScriptiga välja kasutamise seisundi jälgimise |
| @layer | Ex3 | !important ja keerulised valijad |
| CSS-i muutujad | Ex3 | Värvide korduva muutmise |
| prefers-color-scheme | Ex3 | Süsteemi teema kontrollimise JavaScriptiga |
| auto-fit ja minmax | Ex4 | Ekraanilaiuse jälgimise JavaScriptiga |
| subgrid | Ex4 | Kaartide kõrguste arvutamise |
| @container | Ex4 | Konteineri suuruse jälgimise |
| clamp() | Ex4 | Teksti suuruse arvutamise JavaScriptiga |
| content-visibility | Ex5 | Nähtavate elementide töötlemise käsitsi juhtimise |

## Kokkuvõte

Kaasaegne CSS võimaldab teha rohkem ilma JavaScriptita.
See muudab koodi lihtsamaks ja vähendab skriptide vajadust.