export function scannedRows({
    rowCount,
    indexed = false
}) {
    return indexed ? 1 : rowCount;
}

export function indexGain({ rowCount }) {
    return {
        without: scannedRows({
            rowCount
        }),

        withIndex: scannedRows({
            rowCount,
            indexed: true
        }),

        times: rowCount
    };
}

export const INDEX_COST = {
    reading: 'Kiirem otsing',
    writing: 'INSERT, UPDATE ja DELETE võivad aeglustuda',
    storage: 'Indeks vajab kettaruumi'
};

export function needsIndex({
    rowCount,
    requestsPerDay,
    filters
}) {
    if (!filters) {
        return {
            needed: false,
            reason: 'selle veeru järgi ei filtreerita'
        };
    }

    const needed = rowCount >= 1000 &&
        requestsPerDay >= 100;

    return {
        needed,
        reason: needed
            ? 'Suur tabel ja sagedased päringud'
            : 'Väike koormus'
    };
}

export function poolWaitMs({
    requests,
    poolSize,
    requestMs
}) {
    const waves = Math.ceil(requests / poolSize);

    return {
        waves,
        totalMs: waves * requestMs
    };
}

export const POOL_RULE =
    'Liiga suur kogum viib ummiku andmebaasi';

export function diagnosis({
    poolWait,
    dbTimeMs,
    cpu
}) {
    if (poolWait >= 100 && poolWait > dbTimeMs) {
        return {
            bottleneck: 'connection pool'
        };
    }

    if (dbTimeMs >= 200) {
        return {
            bottleneck: 'query'
        };
    }

    if (cpu >= 85) {
        return {
            bottleneck: 'application'
        };
    }

    return {
        bottleneck: 'none'
    };
}

export function requestsTotal({
    rowCount,
    inLoop
}) {
    return inLoop ? 1 + rowCount : 1;
}

export function findBreakingPoint(measurements) {
    const sorted = [...measurements].sort(
        (a, b) => a.load - b.load
    );

    const baseP95 = sorted[0].p95;

    const breaking = sorted.find(
        row => row.p95 > baseP95 * 3
    );

    return {
        baseP95,
        breakingPoint: breaking?.load ?? null,
        peak: sorted.at(-1).p95
    };
}

export function readResult({
    p95,
    errorRatePercent
}) {
    if (errorRatePercent >= 2) {
        return { state: 'FAILING' };
    }

    if (p95 >= 500) {
        return { state: 'SLOW' };
    }

    return { state: 'ok' };
}

export const LOAD_TEST_TRAP =
    'Sama rida kõigile kasutajatele mõõdab vahemälu, mitte tegelikku koormust';