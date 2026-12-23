const PRICES = {
    standard: 18,
    student: 12,
    vip: 35
};

const VAT = 0.24;

export function freeText(free) {
    if (!Number.isInteger(free) || free < 0) {
        return "Vigane sisend";
    }

    if (free === 0) {
        return "Välja müüdud";
    }

    return `${free} vaba kohta`;
}

export function price(tier = "standard", qty = 1, ...extras) {
    if (!Object.hasOwn(PRICES, tier)) {
        throw new RangeError("Tundmatu hinnaklass: " + tier);
    }

    const extraSum = extras.reduce(
        (sum, extra) => sum + extra,
        0
    );

    return PRICES[tier] * qty + extraSum;
}

export function withVat(sum) {
    return Math.round(sum * (1 + VAT) * 100) / 100;
}

export function createCart() {
    const rows = [];

    return {
        add(tier = "standard", qty = 1, ...extras) {
            rows.push({
                tier,
                qty,
                sum: price(tier, qty, ...extras)
            });
        },

        total() {
            return rows.reduce(
                (sum, row) => sum + row.sum,
                0
            );
        },

        list() {
            return rows.map(row => ({ ...row }));
        },

        clear() {
            rows.length = 0;
        }
    };
}

export function seatLabel(row, nr, separator = "-") {
    return `${row}${separator}${nr}`;
}