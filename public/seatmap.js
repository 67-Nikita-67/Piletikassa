export const ROWS = 12;

export const SEATS_PER_ROW = 18;

function seat(row, nr, free) {
    const button =
        document.createElement("button");

    button.className = free
        ? "seat"
        : "seat seat--sold";

    button.disabled = !free;

    button.dataset.seat = `${row}-${nr}`;

    button.textContent = nr;

    return button;
}

export function drawSeatmap(
    host,
    eventId,
    sold = new Set()
) {
    const rows = [];

    for (let r = 1; r <= ROWS; r++) {
        const row = document.createElement("div");

        row.className = "seatmap__row";

        for (let n = 1; n <= SEATS_PER_ROW; n++) {
            row.append(
                seat(
                    r,
                    n,
                    !sold.has(`${r}-${n}`)
                )
            );
        }

        rows.push(row);
    }

    host.replaceChildren(...rows);

    return {
        eventId,
        seats: ROWS * SEATS_PER_ROW
    };
}

console.info("seatmap.js laetud");