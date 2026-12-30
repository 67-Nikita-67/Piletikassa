import { createHash } from 'node:crypto';

export const RED = {
    rate: 'Päringute sagedus',
    errors: 'Veamäär',
    duration: 'Päringute kestus'
};

export const FOUR_SIGNALS = [
    'latency',
    'traffic',
    'errors',
    'saturation'
];

export function percentile(sorted, p) {
    if (sorted.length === 0) {
        return 0;
    }

    const index = Math.ceil(p / 100 * sorted.length) - 1;

    return Math.round(sorted[
        Math.max(0, Math.min(index, sorted.length - 1))
    ]);
}

export function makeMetrics() {
    const durations = [];
    let errors = 0;

    return {
        add({ durationMs, err = false }) {
            durations.push(durationMs);

            if (err) {
                errors++;
            }
        },

        summary() {
            const sorted = [...durations].sort((a, b) => a - b);
            const requests = sorted.length;

            const sum = sorted.reduce((a, b) => a + b, 0);

            return {
                requests,
                errorCount: errors,
                errorRatePercent: requests
                    ? Math.round(errors / requests * 10000) / 100
                    : 0,
                average: requests
                    ? Math.round(sum / requests)
                    : 0,
                p50: percentile(sorted, 50),
                p95: percentile(sorted, 95),
                p99: percentile(sorted, 99),
                max: Math.round(sorted.at(-1) ?? 0)
            };
        }
    };
}

export function shouldAlert({
    requests,
    errorRatePercent,
    p95
}) {
    if (requests < 20) {
        return {
            warnOn: false,
            reason: 'Liiga vähe päringuid'
        };
    }

    if (errorRatePercent >= 5) {
        return {
            warnOn: true,
            reason: `Veamäär ${errorRatePercent}%`
        };
    }

    if (p95 >= 500) {
        return {
            warnOn: true,
            reason: `Kõrge p95: ${p95} ms`
        };
    }

    return {
        warnOn: false,
        reason: 'Normaalne'
    };
}

export function fingerprint(err) {
    const message = String(err.message ?? '')
        .replace(/\b[0-9a-f]{8,}\b/gi, '<hash>')
        .replace(/\b\d+\b/g, '<id>');

    const value = [
        err.name ?? 'Error',
        err.where ?? '',
        message
    ].join('|');

    return createHash('sha256')
        .update(value)
        .digest('hex')
        .slice(0, 16);
}

export const CONTEXT = [
    'requestId',
    'route',
    'userId',
    'version',
    'environment'
];

export function cleanContext(context) {
    return Object.fromEntries(
        Object.entries(context).filter(
            ([key]) => CONTEXT.includes(key)
        )
    );
}

export function makeErrorReporter({
    send = console.log,
    limitPerMinute = 3,
    now = Date.now
} = {}) {
    const groups = new Map();

    let sentCount = 0;

    return {
        report(err, context = {}) {
            const id = fingerprint(err);
            const minute = Math.floor(now() / 60000);

            if (!groups.has(id)) {
                groups.set(id, {
                    count: 0,
                    minute,
                    sent: 0
                });
            }

            const group = groups.get(id);

            group.count++;

            if (group.minute !== minute) {
                group.minute = minute;
                group.sent = 0;
            }

            if (group.sent < limitPerMinute) {
                send({
                    fingerprint: id,
                    name: err.name,
                    context: cleanContext(context)
                });

                group.sent++;
                sentCount++;
            }

            return id;
        },

        groupCount() {
            return groups.size;
        },

        sent() {
            return sentCount;
        },

        times(id) {
            return groups.get(id)?.count ?? 0;
        }
    };
}