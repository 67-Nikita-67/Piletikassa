import express from 'express';

import { fileURLToPath } from 'node:url';

import { requestId } from './middleware.js';

import {
    eventsRouter,
    ordersRouter
} from './routes.js';

import {
    NotFound,
    makeErrorResponse
} from './errors.js';

import { logger } from '../materials/logger.js';

import {
    RuntimeError
} from '../materials/runtime-error.js';

import {
    errorHandler
} from '../materials/error-middleware.js';

const PUBLIC = fileURLToPath(
    new URL('../public/', import.meta.url)
);

export function createApp(
    store,
    {
        log = console.log,
        isDev = false
    } = {}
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

    app.use((req, res, next) => {
        next(
            new NotFound(
                'Tundmatu tee',
                {
                    route: req.originalUrl
                }
            )
        );
    });

    // Expressi JSON-parseri oodatavad vead
    app.use((err, req, res, next) => {
        if (err.type === 'entity.too.large') {
            return next(
                new RuntimeError(
                    'Keha liiga suur',
                    413
                )
            );
        }

        if (err.type === 'entity.parse.failed') {
            return next(
                new RuntimeError(
                    'Vigane JSON',
                    400
                )
            );
        }

        next(err);
    });

    app.use(
        errorHandler(
            makeErrorResponse({ isDev }),
            log
        )
    );

    return app;
}