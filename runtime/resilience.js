const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export const RESTART = {
    rule: 'Taaskäivitus ostab aega, aga ei paranda viga'
};

export function makeShutdown({
    server,
    closeDependencies = async () => {},
    limitMs = 3000,
    exit = () => {}
}) {
    const pending = new Set();

    let closing = false;

    return {
        started(id) {
            pending.add(id);
        },

        finished(id) {
            pending.delete(id);
        },

        pendingCount() {
            return pending.size;
        },

        async middleware(req, res, next) {
            if (closing) {
                res.statusCode = 503;
                res.setHeader('Connection', 'close');
                res.end('Server seiskub');

                return;
            }

            return next();
        },

        async close() {
            if (closing) {
                return { already: true };
            }

            closing = true;

            const start = performance.now();

            server.close();

            while (
                pending.size > 0 &&
                performance.now() - start < limitMs
            ) {
                await sleep(10);
            }

            const pendingLeft = pending.size;

            if (pendingLeft > 0) {
                server.closeAllConnections();
            }

            await closeDependencies();

            exit(pendingLeft > 0 ? 1 : 0);

            return {
                already: false,
                waitedMs: Math.round(
                    performance.now() - start
                ),
                pendingLeft
            };
        }
    };
}

export function makeCircuitBreaker({
    threshold = 3,
    openMs = 500
} = {}) {
    let failures = 0;
    let current = 'closed';
    let openedAt = 0;

    return {
        state() {
            return current;
        },

        async call(action) {
            if (current === 'open') {
                if (Date.now() - openedAt < openMs) {
                    const error = new Error('Circuit open');

                    error.code = 'OPEN';

                    throw error;
                }

                current = 'half-open';
            } else if (current === 'half-open') {
                const error = new Error('Proov juba käib');

                error.code = 'OPEN';

                throw error;
            }

            try {
                const result = await action();

                failures = 0;
                current = 'closed';

                return result;
            } catch (error) {
                failures++;

                if (
                    failures >= threshold ||
                    current === 'half-open'
                ) {
                    current = 'open';
                    openedAt = Date.now();
                }

                throw error;
            }
        }
    };
}

export function partiallyWorking(parts) {
    const missing = Object.entries(parts)
        .filter(([, value]) => value === null || value === undefined)
        .map(([name]) => name);

    return {
        shown: missing.length < Object.keys(parts).length,
        missing,
        available: Object.keys(parts).filter(
            name => !missing.includes(name)
        )
    };
}