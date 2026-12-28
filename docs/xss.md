# Ülesanne 2 – XSS ja sisuturbepoliitika
## Tehtud töö
Uurisin XSS-rünnakute kolme tüüpi: peegeldatud, salvestatud ja DOM-põhist XSS-i. Võrdlesin haavatava ja parandatud testserveri käitumist.

## XSS-i kontroll
| XSS-i tüüp | Haavatav server: rawScript | Parandatud server: rawScript |
| Peegeldatud XSS | true | false |
| Salvestatud XSS | true | false |

Haavatav server tagastas skripti muutmata kujul. Parandatud server teisendas HTML-i erimärgid tekstiliseks esituseks.

## URL-ide kontroll
HTTP- ja HTTPS-aadressid ning suhtelised aadressid olid lubatud. Testitud javascript:, data: ja file: skeemid olid keelatud.

## Väljundikontekstid
Kontrollisin nelja väljundikonteksti:
- Tekst (text)
- HTML-atribuut (attribute)
- URL-aadress (url)
- JavaScript (script)

Iga konteksti jaoks kasutati sobivat andmete töötlemise meetodit.

## Content Security Policy (CSP)
| Kontroll | Tulemus |
| Korrektne CSP | true |
| CSP koos nonce'iga | true |
| CSP koos unsafe-inline'iga | false |

CSP aitab piirata skriptide ja teiste ressursside laadimist.

## Testimise tulemus
Käivitasin kontrolli käsuga:
`node materials/check-xss.js`
Tulemus: 42 kontrolli OK.

## Kokkuvõte
Sain aru, kuidas XSS-rünnakud töötavad ning kuidas neid vältida väljundandmete korrektse töötlemise, URL-ide kontrollimise ja CSP abil.