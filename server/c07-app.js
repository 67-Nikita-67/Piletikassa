import express from 'express';

import { fileURLToPath } from 'node:url';

import {
    createEventService,
    createEventsController,
    ServiceError
} from './layers.js';

import {
    createPlan,
    apply
} from './query.js';

import {
    OrderSchema,
    ListQuery,
    validate,
    serviceErrorHandler,
    errorShape
} from './validate.js';

import { CONTRACT } from './contract.js';

import { wrap } from '../materials/express-helpers.js';

import { requestId } from './middleware.js';

import { logger } from '../materials/logger.js';

const PUBLIC = fileURLToPath(
    new URL('../public/', import.meta.url)
);

export function createC07App(
    store,
    {
        apiBase = '/api/v1',
        corsMiddleware = null
    } = {}
) {
    const app = express();

    const service = createEventService(store);

    const controller = createEventsController(
        service,
        { orderBase: '/api/v1/orders' }
    );

    app.use(requestId());
    app.use(logger());

    if (corsMiddleware) {
        app.use(corsMiddleware);
    }

    app.use(express.json({ limit: '10kb' }));

    app.get('/c07-config.js', (req, res) => {
        res.type('application/javascript').send(
            'export const API_BASE = ' +
            JSON.stringify(apiBase) + ';'
        );
    });

    app.use(express.static(PUBLIC));

    app.get('/api/v1/contract', (req, res) => {
        res.json(CONTRACT);
    });

    app.get(
        '/api/v1/events',
        validate(ListQuery, 'query'),

        wrap(async (req, res) => {
            const rows = await service.list();

            const plan = createPlan(req.request);

            res.json(apply(rows, plan));
        })
    );

    app.get(
        '/api/v1/events/:id/seatmap',

        wrap(async (req, res) => {
            const event = await service.one(
                Number(req.params.id)
            );

            res.json({
                eventId: event.id,

                free: event.seats - event.sold,

                seats: Array.from(
                    { length: event.seats },
                    (_, i) => ({
                        id: i + 1,
                        sold: i < event.sold
                    })
                )
            });
        })
    );

    app.get(
        '/api/v1/events/:id',
        wrap(controller.one)
    );

    app.post(
        '/api/v1/orders',
        validate(OrderSchema),
        wrap(controller.buy)
    );

    app.get(
        '/api/v1/orders/:id',

        wrap(async (req, res) => {
            const orders = await store.orders();

            const order = orders.find(
                item => item.id === Number(req.params.id)
            );

            if (!order) {
                throw new ServiceError(
                    'not_found',
                    'Ostu ei leitud'
                );
            }

            res.json(order);
        })
    );

    app.use((req, res) => {
        res.status(404).json(
            errorShape(
                'NOT_FOUND',
                'Tundmatu tee'
            )
        );
    });

    app.use(serviceErrorHandler());

    app.use((err, req, res, next) => {
        if (res.headersSent) {
            return next(err);
        }

        if (err.type === 'entity.parse.failed') {
            return res.status(400).json(
                errorShape('BAD_REQUEST', 'Vigane JSON')
            );
        }

        if (err.type === 'entity.too.large') {
            return res.status(413).json(
                errorShape('PAYLOAD_TOO_LARGE', 'Keha liiga suur')
            );
        }

        console.error(err);

        res.status(500).json(
            errorShape(
                'INTERNAL_ERROR',
                'Serveri sisemine viga'
            )
        );
    });

    return app;
}