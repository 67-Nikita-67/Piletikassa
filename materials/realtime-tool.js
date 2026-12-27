import http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

const WINDOW_MS = 3000;
const CHANGES_N = 6;
const POLLING = 250;
const OFFSET = 137;
const SETTLE = 500;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function createSource() {
    let free = 302;
    let changedAt = Date.now();
    const listeners = new Set();

    return {
        get free() {
            return free;
        },

        get changedAt() {
            return changedAt;
        },

        change(next) {
            free = next;
            changedAt = Date.now();

            for (const listener of listeners) {
                listener(free, changedAt);
            }
        },

        listen(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        }
    };
}

function schedule(source) {
    const timers = [];

    for (let i = 1; i <= CHANGES_N; i++) {
        timers.push(setTimeout(() => {
            source.change(302 - i * 3);
        }, WINDOW_MS / CHANGES_N * i + OFFSET));
    }

    return () => timers.forEach(clearTimeout);
}

function pollingServer(source, counter) {
    return http.createServer((req, res) => {
        counter.requests++;

        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        res.end(JSON.stringify({
            free: source.free,
            at: source.changedAt
        }));
    });
}

function longPollingServer(source, counter) {
    return http.createServer((req, res) => {
        counter.requests++;

        let done = false;

        function send(free, at) {
            if (done) return;

            done = true;
            finish();
            clearTimeout(timer);

            res.writeHead(200, {
                'Content-Type': 'application/json'
            });

            res.end(JSON.stringify({ free, at }));
        }

        const finish = source.listen(send);

        const timer = setTimeout(() => {
            send(source.free, source.changedAt);
        }, 5000);

        res.on('close', () => {
            clearTimeout(timer);
            finish();
        });
    });
}

function sseServer(source, counter) {
    return http.createServer((req, res) => {
        counter.requests++;

        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive'
        });

        res.write('retry: 3000\n\n');

        const finish = source.listen((free, at) => {
            res.write(
                'data: ' + JSON.stringify({ free, at }) + '\n\n'
            );
        });

        res.on('close', finish);
    });
}

function wsServer(source, counter) {
    const server = http.createServer();
    const wss = new WebSocketServer({ server });

    wss.on('connection', socket => {
        counter.requests++;

        const finish = source.listen((free, at) => {
            if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ free, at }));
            }
        });

        socket.on('close', finish);
    });

    return server;
}

async function measure(name, createServer) {
    const source = createSource();

    const counter = {
        requests: 0,
        bytes: 0
    };

    const server = createServer(source, counter);
    const sockets = new Set();

    server.on('connection', socket => {
        sockets.add(socket);
    });

    await new Promise(resolve => {
        server.listen(0, '127.0.0.1', resolve);
    });

    const port = server.address().port;
    const url = 'http://127.0.0.1:' + port;

    const seen = new Set([source.changedAt]);
    const latencies = [];

    function record(at) {
        if (seen.has(at)) return;

        seen.add(at);
        latencies.push(Date.now() - at);
    }

    let stop;

    if (name === 'polling') {
        async function ask() {
            try {
                const response = await fetch(url);
                const data = await response.json();

                record(data.at);
            } catch {
                // Server on suletud.
            }
        }

        await ask();

        const timer = setInterval(ask, POLLING);

        stop = async () => clearInterval(timer);

    } else if (name === 'long polling') {
        const controller = new AbortController();

        const reader = (async () => {
            while (!controller.signal.aborted) {
                try {
                    const response = await fetch(url, {
                        signal: controller.signal
                    });

                    const data = await response.json();

                    record(data.at);
                } catch {
                    break;
                }
            }
        })();

        stop = async () => {
            controller.abort();
            await reader;
        };

    } else if (name === 'SSE') {
        const controller = new AbortController();

        const response = await fetch(url, {
            signal: controller.signal
        });

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let buffer = '';

        const reads = (async () => {
            try {
                while (true) {
                    const { value, done } = await reader.read();

                    if (done) break;

                    buffer += decoder.decode(value, {
                        stream: true
                    });

                    let index;

                    while ((index = buffer.indexOf('\n\n')) !== -1) {
                        const message = buffer.slice(0, index);

                        buffer = buffer.slice(index + 2);

                        if (message.startsWith('data: ')) {
                            record(JSON.parse(message.slice(6)).at);
                        }
                    }
                }
            } catch {
                // Ühendus katkestatud.
            }
        })();

        stop = async () => {
            controller.abort();
            await reads;
        };

    } else {
        const ws = new WebSocket('ws://127.0.0.1:' + port);

        ws.on('message', data => {
            record(JSON.parse(data.toString()).at);
        });

        await new Promise((resolve, reject) => {
            ws.once('open', resolve);
            ws.once('error', reject);
        });

        stop = async () => {
            await new Promise(resolve => {
                ws.once('close', resolve);
                ws.close();
            });
        };
    }

    const finish = schedule(source);

    await wait(WINDOW_MS + SETTLE);

    finish();
    await stop();

    await new Promise(resolve => {
        server.close(resolve);
        server.closeAllConnections();
    });

    for (const socket of sockets) {
        counter.bytes += socket.bytesRead + socket.bytesWritten;
    }

    const latency = latencies.length
        ? Math.round(
            latencies.reduce((a, b) => a + b, 0) / latencies.length
        )
        : 0;

    return {
        viis: name,
        paringuid: counter.requests,
        baite: counter.bytes,
        teateid: latencies.length,
        latents: latency
    };
}

const rows = [];

rows.push(await measure('polling', pollingServer));
rows.push(await measure('long polling', longPollingServer));
rows.push(await measure('SSE', sseServer));
rows.push(await measure('WebSocket', wsServer));

console.log('MÕÕDETUD: 3 s, 6 muutust, polling 250 ms');
console.table(rows);

const polling = rows[0];
const sse = rows[2];
const ws = rows[3];

console.log(
    'Polling kasutab ' +
    (polling.baite / sse.baite).toFixed(1) +
    ' korda rohkem baite kui SSE.'
);

if (sse.latents > 0) {
    console.log(
        'Polling latents on ' +
        (polling.latents / sse.latents).toFixed(1) +
        ' korda suurem.'
    );
} else {
    console.log('SSE latents ümardus 0 ms peale.');
}

console.log('SSE baidid:', sse.baite);
console.log('WebSocket baidid:', ws.baite);