import "ticket-card";

console.log("MODULE käivitub");

globalThis.loadOrder ??= [];

globalThis.loadOrder.push("module");

const status =
    document.querySelector("#component-status");

const seatmap =
    document.querySelector("#seatmap");

document.addEventListener(
    "ticket-select",
    async e => {
        status.textContent =
            `Valitud sündmus: ${e.detail.id}`;

        console.log(
            "CustomEvent vastu võetud:",
            e.detail
        );

        try {
            const module = await import("./seatmap.js");

            const result = module.drawSeatmap(
                seatmap,
                e.detail.id,
                new Set(["1-1", "1-2", "2-4"])
            );

            console.log(result);

            status.textContent =
                `Sündmus ${result.eventId}: ` +
                `${result.seats} kohta saaliplaanil.`;

        } catch (error) {
            status.textContent =
                "Saaliplaani laadimine ebaõnnestus.";

            console.error(error);
        }
    }
);

try {
    c03UndeclaredVariable = 123;
} catch (error) {
    console.log("Module strict mode:", error.name);
}