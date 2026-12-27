export function createIdempotency({
    ttl = 3600000,
    clock = Date.now
} = {}) {
    const records = new Map();

    return {
        start(key, hash) {
            let entry = records.get(key);

            if (entry && entry.expiresAt <= clock()) {
                records.delete(key);
                entry = null;
            }

            if (!entry) {
                records.set(key, {
                    hash,
                    state: 'running',
                    expiresAt: clock() + ttl
                });

                return { kind: 'next' };
            }

            if (entry.hash !== hash) {
                return { kind: 'conflict' };
            }

            if (entry.state === 'running') {
                return { kind: 'running' };
            }

            return {
                kind: 'repeat',
                response: entry.response
            };
        },

        finish(key, response) {
            const entry = records.get(key);

            if (entry) {
                Object.assign(entry, {
                    state: 'done',
                    response,
                    expiresAt: clock() + ttl
                });
            }
        },

        abort(key) {
            records.delete(key);
        }
    };
}

export function createQueue({
    maxAttempts = 3,
    clock = Date.now
} = {}) {
    const queue = [];
    const failed = [];
    const keys = new Set();

    let id = 0;
    let completed = 0;

    return {
        add(kind, data, { idempotencyKey } = {}) {
            if (idempotencyKey && keys.has(idempotencyKey)) {
                return null;
            }

            if (idempotencyKey) {
                keys.add(idempotencyKey);
            }

            const job = {
                id: ++id,
                kind,
                data,
                attempts: 0,
                createdAt: clock(),
                idempotencyKey
            };

            queue.push(job);

            return job;
        },

        pending() {
            return queue.length;
        },

        done() {
            return completed;
        },

        dead() {
            return [...failed];
        },

        async process(handlers) {
            const job = queue.shift();

            if (!job) return null;

            job.attempts++;

            try {
                const result = await handlers[job.kind](job.data);

                completed++;

                return {
                    ok: true,
                    result,
                    job
                };

            } catch (error) {
                job.err = error.message;

                const retried = job.attempts < maxAttempts;

                if (retried) {
                    queue.push(job);
                } else {
                    failed.push(job);
                }

                return {
                    ok: false,
                    retried,
                    job
                };
            }
        }
    };
}

export function mailJob(order, event) {
    return {
        kind: 'email',
        data: {
            target: order.email,
            topic: 'Pilet: ' + event.name,
            idempotencyKey: 'email:order:' + order.id
        }
    };
}

export function windowKey(name, time, duration) {
    return name + ':' + Math.floor(time / duration);
}

export function releaseExpiredHolds(holds, now) {
    const released = [];

    for (const hold of holds) {
        if (
            hold.state === 'pending' &&
            hold.expiresAt <= now
        ) {
            hold.state = 'expired';

            released.push(hold.id);
        }
    }

    return released;
}