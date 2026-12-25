import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

export function heavyWork(times = 5e6) {
    let sum = 0;

    for (let i = 0; i < times; i++) {
        sum += Math.sqrt(i) % 7;
    }

    return Math.round(sum);
}

const WORKER_URL = new URL(
    './worker.js',
    import.meta.url
);

function workInWorker(times) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(
            fileURLToPath(WORKER_URL),
            {
                workerData: { times }
            }
        );

        worker.once('message', value => {
            resolve(value);
            worker.terminate();
        });

        worker.once('error', reject);
    });
}

export function makeServers() {
    const blocking = http.createServer((req, res) => {
        if (req.url === '/light') {
            return res.end('ok');
        }

        return res.end(
            String(heavyWork())
        );
    });

    const withWorker = http.createServer(async (req, res) => {
        if (req.url === '/light') {
            return res.end('ok');
        }

        return res.end(
            String(await workInWorker(5e6))
        );
    });

    return {
        blocking,
        withWorker
    };
}

export async function measureLight(
    base,
    n = 20,
    gap = 10
) {
    for (let i = 0; i < 5; i++) {
        await fetch(base + '/light')
            .then(response => response.text());
    }

    const durations = [];

    for (let i = 0; i < n; i++) {
        const start = process.hrtime.bigint();

        await fetch(base + '/light')
            .then(response => response.text());

        durations.push(
            Number(
                process.hrtime.bigint() - start
            ) / 1e6
        );

        await new Promise(resolve =>
            setTimeout(resolve, gap)
        );
    }

    return durations;
}

export async function holdLoad(base, until) {
    let count = 0;

    while (!until()) {
        await fetch(base + '/heavy')
            .then(response => response.text());

        count++;
    }

    return count;
}

export function p95(rows) {
    const sorted = [...rows].sort(
        (a, b) => a - b
    );

    return sorted[
        Math.min(
            sorted.length - 1,
            Math.floor(sorted.length * 0.95)
        )
    ];
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)
) {
    const {
        blocking,
        withWorker
    } = makeServers();

    function listenOn(server) {
        return new Promise(resolve => {
            server.listen(0, () => {
                resolve(
                    'http://localhost:' +
                    server.address().port
                );
            });
        });
    }

    const bUrl = await listenOn(blocking);
    const wUrl = await listenOn(withWorker);

    console.log(
        'tuumi masinas:',
        os.cpus().length,
        '\n'
    );

    const servers = [
        ['blokeeriv', bUrl],
        ['worker_threads', wUrl]
    ];

    for (const [name, url] of servers) {
        const quiet = await measureLight(url, 20);

        let ready = false;

        const load = holdLoad(
            url,
            () => ready
        );

        const all = await measureLight(url, 20);

        ready = true;

        const heavyCount = await load;

        console.log(
            name.padEnd(15) +
            ' kerge p95: vaikselt ' +
            p95(quiet).toFixed(1).padStart(6) +
            ' ms   koormuse all ' +
            p95(all).toFixed(1).padStart(8) +
            ' ms   (' +
            heavyCount +
            ' rasket)'
        );
    }

    blocking.close();
    withWorker.close();
}