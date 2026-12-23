import { row } from "./row-builder.js";

export function draw(rows, state = "ready") {
    const host = document.querySelector("#events");
    const count = document.querySelector("#count");

    host.replaceChildren(...rows.map(row));

    if (state === "loading") {
        count.textContent = "Laadin sündmusi…";
    } else if (rows.length === 0) {
        count.textContent =
            "Ükski sündmus ei vasta otsingule.";
    } else {
        count.textContent =
            `${rows.length} sündmust`;
    }
}