export const CLOSE_CODES = {
    healthy: 1000,
    unauthenticated: 4401,
    forbidden: 4403,
    overload: 4429,
    shuttingDown: 4503
};

export function createHub() {
    const rooms = new Map();

    function leave(conn, name) {
        const room = rooms.get(name);

        if (!room) return;

        room.delete(conn);

        if (!room.size) {
            rooms.delete(name);
        }
    }

    return {
        join(conn, name) {
            if (!rooms.has(name)) {
                rooms.set(name, new Set());
            }

            rooms.get(name).add(conn);
        },

        leave,

        leaveAll(conn) {
            for (const name of rooms.keys()) {
                leave(conn, name);
            }
        },

        channelsOf(conn) {
            return [...rooms]
                .filter(([, room]) => room.has(conn))
                .map(([name]) => name);
        },

        channelCount() {
            return rooms.size;
        },

        members(name) {
            return rooms.get(name)?.size ?? 0;
        },

        send(name, data) {
            let count = 0;

            const message = JSON.stringify(data);

            for (const conn of rooms.get(name) ?? []) {
                if (conn.open === true || conn.readyState === 1) {
                    conn.send(message);
                    count++;
                }
            }

            return count;
        }
    };
}

export function authConnection({ cookie, firstMessage }, verify) {
    const candidates = [
        ['cookie', cookie],
        [
            'message',
            firstMessage?.kind === 'auth'
                ? firstMessage.token
                : null
        ]
    ];

    for (const [via, token] of candidates) {
        if (!token) continue;

        const user = verify(token);

        if (user) {
            return {
                ok: true,
                user,
                via
            };
        }
    }

    return {
        ok: false,
        code: CLOSE_CODES.unauthenticated
    };
}

export function shouldReconnect(code) {
    return [
        1001,
        1006,
        1011,
        1012,
        1013,
        4429,
        4503
    ].includes(code);
}

export function createReconnector({
    base = 500,
    factor = 2,
    cap = 30000,
    jitter = 0.2,
    random = Math.random
} = {}) {
    let n = 0;

    return {
        nextDelay() {
            const delay = Math.min(
                cap,
                base * factor ** n++
            );

            return Math.min(
                cap,
                Math.max(
                    0,
                    Math.round(
                        delay * (1 + (random() * 2 - 1) * jitter)
                    )
                )
            );
        },

        attempts() {
            return n;
        },

        succeeded() {
            n = 0;
        }
    };
}

export function createHeartbeat() {
    const peers = new Map();

    return {
        add(conn) {
            peers.set(conn, true);
        },

        remove(conn) {
            peers.delete(conn);
        },

        pong(conn) {
            if (peers.has(conn)) {
                peers.set(conn, true);
            }
        },

        round() {
            const dead = [];

            for (const [conn, alive] of peers) {
                if (!alive) {
                    peers.delete(conn);

                    if (typeof conn.terminate === 'function') {
                        conn.terminate();
                    } else {
                        conn.close(1001);
                    }

                    dead.push(conn);
                } else {
                    peers.set(conn, false);
                    conn.ping();
                }
            }

            return dead;
        }
    };
}