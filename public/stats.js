export function available(rows) {
    return rows.filter(s => s.seats - s.sold > 0);
}

export function list(rows) {
    return rows.map(s => ({
        ...s,
        free: s.seats - s.sold,
        occupancy: s.seats > 0
            ? (s.sold / s.seats) * 100
            : 0
    }));
}

export function findById(rows, id) {
    return rows.find(s => s.id === id);
}

export function revenue(rows) {
    return rows.reduce(
        (sum, s) => sum + s.sold * s.price,
        0
    );
}

export function anyFree(rows) {
    return rows.some(s => s.seats - s.sold > 0);
}

export function allSoldOut(rows) {
    return rows.length > 0 &&
        rows.every(s => s.sold >= s.seats);
}

export function sortBy(rows, field = "start", dir = "asc") {
    const direction = dir === "desc" ? -1 : 1;

    return [...rows].sort((a, b) => {
        const first = a[field];
        const second = b[field];

        let result;

        if (
            typeof first === "number" &&
            typeof second === "number"
        ) {
            result = first - second;
        } else {
            result = String(first ?? "").localeCompare(
                String(second ?? ""),
                "et"
            );
        }

        return result === 0
            ? a.id - b.id
            : result * direction;
    });
}

export function summary(s) {
    const {
        name: title,
        seats = 0,
        sold = 0,
        price = 18,
        venue = "Teadmata"
    } = s;

    return {
        title,
        venue,
        free: seats - sold,
        price
    };
}

export function organizerName(s) {
    return s.organizer?.name ?? "Teadmata";
}

export function seatsText(s) {
    return `${s.seats ?? "?"} kohta`;
}

export function pack(data) {
    return JSON.stringify(data);
}

export function unpack(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}