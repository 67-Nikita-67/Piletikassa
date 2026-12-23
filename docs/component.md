# Ülesanne 6 - Veebikomponent ja moodulid
## Veebikomponent

Lõin TicketCard klassi, mis laiendab HTMLElement klassi.
Kasutasin customElements.define meetodit.
Komponendi märgend on ticket-card.
AttachShadow loob varjus-DOM-i.
Mall kloonitakse komponendi sisse.

## Elutsükkel

| Meetod | Ülesanne |
| constructor | Loob varjus-DOM-i ja malli. |
| connectedCallback | Lisab sündmuse kuulaja. |
| disconnectedCallback | Eemaldab kuulaja. |
| attributeChangedCallback | Uuendab komponendi seisundit. |

Kasutasin privaatseid välju märgiga #.
Sold-out atribuut muudab nupu mitteaktiivseks.

## Varjus-DOM-i isolatsioon

| Element | Värv |
| Tavaline h3 | rgb(255, 0, 0) |
| Varjus-DOM-i h3 | rgb(0, 0, 0) |
Lehe punane h3 CSS-reegel ei mõjuta
komponendi sees olevat h3 elementi.

## Stiilide ühendamine

:host võimaldab stiilida komponenti ennast.
Pärimise kaudu saab komponent värvi,
fondi ja CSS-i muutujaid.
::part() võimaldab lehel stiilida komponendi nuppu.

## Skriptide laadimine

| Skript | Käitumine |
| defer | Käivitub pärast HTML-i töötlemist. |
| async | Käivitub kohe, kui fail on valmis. |
| module | Käitub vaikimisi nagu defer. |

Minu mõõdetud käivitamise järjekord:
1. async
2. defer
3. module

Async-skripti käivitamise järjekord ei ole garanteeritud.

## Moodulid

Kasutasin import map-i ja palja nimega importi.
Moodulis kehtib strict mode.
Määramata muutujale väärtuse omistamisel sain
ReferenceError-i.

## CustomEvent

Nupu vajutamisel jõudis sündmus lehele.
CustomEvent vastu võetud: {id: 1}

| Kontroll | eventCount |
| bubbles: true, composed: false | 0 |
| bubbles: true, composed: true | 1 |

Composed: false korral ei jõudnud sündmus lehele.
Composed: true korral jõudis sündmus lehele.

## Dünaamiline import

Kasutasin await import() meetodit.
Kontrollisin faili laadimist Chrome DevToolsi
Network-paneelis.

| Kontroll | Tulemus |
| Enne nupu vajutamist | seatmap.js ei olnud laaditud |
| Pärast nupu vajutamist | seatmap.js laaditi |
| HTTP staatus | 200 |
| Faili suurus | 1,4 kB |
| Päringu algataja | component-demo.js:27 |
| Sündmuse ID | 1 |
| Kohtade arv | 216 |

Saaliplaanis oli 12 rida ja igas reas 18 kohta.

## Järeldus

Shadow DOM aitab hoida komponendi stiile eraldi
ülejäänud lehe stiilidest.
Dünaamiline import võimaldab laadida mooduli
alles siis, kui kasutaja seda vajab.
CustomEvent võimaldab komponendil edastada
informatsiooni ülejäänud rakendusele.