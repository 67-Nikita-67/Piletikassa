import express from 'express';

import { fileURLToPath } from 'node:url';

import { requestId } from './middleware.js';

import {
    eventsRouter,
    ordersRouter
} from './routes.js';

import { logger } from '../materials/logger.js';

import {
    notFound
} from '../materials/express-helpers.js';

import {
    errorHandler,
    simpleResponse
} from '../materials/error-middleware.js';

const PUBLIC = fileURLToPath(
    new URL('../public/', import.meta.url)
);

export function createApp(
    store,
    { log = console.log } = {}
) {
    const app = express();

    app.use(requestId());

    app.use(logger(log));

    app.use(express.json({
        limit: '10kb'
    }));

    app.use(express.static(PUBLIC));

    app.use(
        '/api/events',
        eventsRouter(store)
    );

    app.use(
        '/api/orders',
        ordersRouter(store)
    );

    app.get('/api/health', (req, res) => {
        res.json({
            ok: true
        });
    });

    app.use(notFound);

    app.use(
        errorHandler(simpleResponse, log)
    );

    return app;
}