import { TEMPLATE } from "./card-template.js";

export class TicketCard extends HTMLElement {
    static observedAttributes = [
        "event-id",
        "sold-out"
    ];

    #button;

    #click = () => {
        if (this.hasAttribute("sold-out")) {
            return;
        }

        this.#button.dispatchEvent(
            new CustomEvent("ticket-select", {
                bubbles: true,
                composed: true,

                detail: {
                    id: Number(
                        this.getAttribute("event-id")
                    )
                }
            })
        );
    };

    constructor() {
        super();

        const shadow = this.attachShadow({
            mode: "open"
        });

        shadow.appendChild(
            TEMPLATE.content.cloneNode(true)
        );

        this.#button =
            shadow.querySelector("button");
    }

    connectedCallback() {
        this.#button.addEventListener(
            "click",
            this.#click
        );

        this.#render();
    }

    disconnectedCallback() {
        this.#button.removeEventListener(
            "click",
            this.#click
        );
    }

    attributeChangedCallback() {
        this.#render();
    }

    #render() {
        const soldOut =
            this.hasAttribute("sold-out");

        this.#button.disabled = soldOut;

        this.#button.textContent = soldOut
            ? "Välja müüdud"
            : "Vali kohad";
    }
}

if (!customElements.get("ticket-card")) {
    customElements.define(
        "ticket-card",
        TicketCard
    );
}
