export const HEALTH = {
    alive: {
        asks: 'Kas protsess vastab?',
        whenFailing: 'taaskäivita'
    },
    ready: {
        asks: 'Kas sõltuvused vastavad?',
        whenFailing: 'võta liiklusest välja'
    }
};

export function withTimeout(promise, ms) {
    let timer;

    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => {
                reject(new Error(`Ajalõpp ${ms} ms`));
            }, ms);
        })
    ]).finally(() => clearTimeout(timer));
}

export function makeHealth({ dependencies = {} } = {}) {
    return {
        alive() {
            return {
                state: 'alive',
                uptime: Math.round(process.uptime())
            };
        },

        async ready() {
            const rows = await Promise.all(
                Object.entries(dependencies).map(
                    async ([name, check]) => {
                        try {
                            await check();
                            return [name, 'ok'];
                        } catch {
                            return [name, 'broken'];
                        }
                    }
                )
            );

            const ready = rows.every(
                ([, state]) => state === 'ok'
            );

            return {
                state: ready ? 'ready' : 'not ready',
                dependencies: Object.fromEntries(rows),
                code: ready ? 200 : 503
            };
        }
    };
}