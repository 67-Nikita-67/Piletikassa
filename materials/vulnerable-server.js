import express from 'express';
import { randomBytes } from 'node:crypto';
import { escapeHtml } from './escape.js';
import {
    makeCsrfToken,
    checkCsrfToken
} from './csrf-token.js';

export function makeData() {
    return {
        comments: [],
        orders: [],
        sessions: new Map([
            ['s-mari', { userId: 'k1' }]
        ])
    };
}

function getSessionId(req) {
    const cookies = String(req.headers.cookie ?? '')
        .split(';')
        .map(row => row.trim());

    const session = cookies.find(
        row => row.startsWith('session=')
    );

    return session ? session.slice(8) : '';
}

function buildApp(data, secure) {
    const app = express();
    const secret = randomBytes(32);
    const attempts = new Map();

    app.use(express.json({ limit: '100kb' }));
    app.use(express.urlencoded({ extended: false }));

    if (secure) {
        app.disable('x-powered-by');

        app.use((req, res, next) => {
            res.set({
                'Content-Security-Policy':
                    "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",

                'X-Content-Type-Options': 'nosniff',

                'X-Frame-Options': 'DENY',

                'Referrer-Policy':
                    'strict-origin-when-cross-origin',

                'Strict-Transport-Security':
                    'max-age=31536000; includeSubDomains',

                'Permissions-Policy':
                    'camera=(), microphone=(), geolocation=()'
            });

            next();
        });
    }

    const output = value => secure
        ? escapeHtml(value)
        : String(value ?? '');

    app.get('/search', (req, res) => {
        const q = req.query.q ?? '';

        res.type('html').send(
            `<h1>Otsing: ${output(q)}</h1>`
        );
    });

    app.post('/comments', (req, res) => {
        data.comments.push(String(req.body?.text ?? ''));

        res.status(201).json({ ok: true });
    });

    app.get('/comments', (req, res) => {
        const items = data.comments.map(
            text => `<li>${output(text)}</li>`
        );

        res.type('html').send(
            `<ul>${items.join('')}</ul>`
        );
    });

    if (secure) {
        app.get('/api/csrf', (req, res) => {
            const id = getSessionId(req);

            if (!data.sessions.has(id)) {
                return res.sendStatus(401);
            }

            res.set('Cache-Control', 'no-store');

            res.json({
                token: makeCsrfToken(id, secret)
            });
        });
    }

    app.post('/api/orders', (req, res) => {
        const id = getSessionId(req);
        const session = data.sessions.get(id);

        if (!session) {
            return res.sendStatus(401);
        }

        if (secure && !checkCsrfToken(
            req.headers['x-csrf-token'],
            id,
            secret
        )) {
            return res.sendStatus(403);
        }

        data.orders.push({
            userId: session.userId,
            seatId: req.body?.seatId
        });

        res.status(201).json({
            ok: true,
            orders: data.orders.length
        });
    });

    app.get('/health', (req, res) => {
        res.json({ ok: true });
    });

    app.post('/api/session', (req, res) => {
        if (secure) {
            const key = `${req.ip}:${req.body?.email ?? ''}`;
            const now = Date.now();

            const recent = (attempts.get(key) ?? [])
                .filter(time => time > now - 900000);

            if (recent.length >= 5) {
                res.set('Retry-After', '900');
                return res.sendStatus(429);
            }

            recent.push(now);
            attempts.set(key, recent);
        }

        const valid = req.body?.password === 'right-password';

        res.status(valid ? 200 : 401).json({
            ok: valid
        });
    });

    return app;
}

export function vulnerableApp(data) {
    return buildApp(data, false);
}

export function fixedApp(data) {
    return buildApp(data, true);
}

function listen(app) {
    return new Promise((resolve, reject) => {
        const server = app.listen(0, '127.0.0.1', () => {
            resolve(server);
        });

        server.once('error', reject);
    });
}

function address(server) {
    return `http://127.0.0.1:${server.address().port}`;
}

export async function start(data = makeData()) {
    const vulnerable = await listen(vulnerableApp(data));
    const fixed = await listen(fixedApp(data));

    return {
        data,

        vulnerable: address(vulnerable),
        fixed: address(fixed),

        close: async () => {
            await Promise.all(
                [vulnerable, fixed].map(server =>
                    new Promise(resolve => {
                        server.close(resolve);
                    })
                )
            );
        }
    };
}