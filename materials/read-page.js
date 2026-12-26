export const PAGE_DEFAULT = 20;
export const PAGE_MAX = 100;

export function readPage({ page, per } = {}) {
    const n = Math.max(
        1,
        Number.parseInt(page, 10) || 1
    );

    const k = Math.min(
        PAGE_MAX,
        Math.max(
            1,
            Number.parseInt(per, 10) || PAGE_DEFAULT
        )
    );

    return {
        page: n,
        per: k,
        offset: (n - 1) * k
    };
}
