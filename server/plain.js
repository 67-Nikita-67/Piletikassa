import http from 'node:http';

import { readBody } from '../materials/body-reader.js';
import { json } from '../materials/json-response.js';
import { match } from '../materials/route-match.js';

export { match };

export function readConfig(env = process.env) {
    const required = ['DB_URL', 'SESSION_SECRET'];

    const missing = required.filter(
        key => !String(env[key] ?? '').trim()
    );

    if (missing.length > 0) {
        throw new Error(
            'Puuduvad keskkonnamuutujad: ' +
            missing.join(', ')
        );
    }

    const raw = String(env.PORT ?? '3006').trim();
    const port = Number(raw);

    if (
        !/^\d+$/.test(raw) ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        throw new RangeError('Vigane PORT');
    }

    return {
        port,
        kind: env.NODE_ENV || 'development',
        databaseUrl: env.DB_URL,
        sessionKey: env.SESSION_SECRET
    };
}

export function configForLog(config) {
    return {
        ...config,
        databaseUrl: '***',
        sessionKey: '***'
    };
}

export function createHandler(data) {
    let nextId = 9001;

    return async (req, res) => {
        const route = new URL(
            req.url,
            'http://localhost'
        ).pathname;

        // GET /api/events
        if (
            req.method === 'GET' &&
            route === '/api/events'
        ) {
            return json(res, 200, data);
        }

        // GET /api/events/:id
        const params = match(
            '/api/events/:id',
            route
        );

        if (req.method === 'GET' && params) {
            const event = data.find(
                row => row.id === Number(params.id)
            );

            if (!event) {
                return json(res, 404, {
                    err: 'Sündmust ei leitud'
                });
            }

            return json(res, 200, event);
        }

        // POST /api/orders
        if (
            req.method === 'POST' &&
            route === '/api/orders'
        ) {
            const body = await readBody(req, {
                limit: 1e6
            });

            let value;

            try {
                value = JSON.parse(body);
            } catch {
                return json(res, 400, {
                    err: 'Vigane JSON'
                });
            }

            if (
                !Number.isInteger(value?.event) ||
                !Number.isInteger(value?.qty) ||
                value.qty < 1 ||
                !data.some(
                    row => row.id === value.event
                )
            ) {
                return json(res, 422, {
                    err: 'Vigane sisend'
                });
            }

            const order = {
                id: nextId++,
                event: value.event,
                qty: value.qty
            };

            return json(
                res,
                201,
                order,
                {
                    Location: '/api/orders/' + order.id
                }
            );
        }

        // 404
        return json(res, 404, {
            err: 'Tundmatu tee'
        });
    };
}

export function makeServer(data) {
    const handler = createHandler(data);

    return http.createServer((req, res) => {
        handler(req, res).catch(error => {
            if (res.destroyed || req.destroyed) {
                return;
            }

            if (res.headersSent) {
                res.destroy();
                return;
            }

            const code = error.code === 413
                ? 413
                : 500;

            json(res, code, {
                err: code === 413
                    ? 'Keha liiga suur'
                    : 'Serveri sisemine viga'
            });
        });
    });
}