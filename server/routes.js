import express from 'express';

import { wrap } from '../materials/express-helpers.js';

import {
    RuntimeError
} from '../materials/runtime-error.js';

import {
    NotFound,
    InvalidInput,
    Conflict
} from './errors.js';

function fault(status, message, detail = null) {
    if (status === 404) {
        return new NotFound(message, detail);
    }

    if (status === 422) {
        return new InvalidInput(message, detail);
    }

    if (status === 409) {
        return new Conflict(message, detail);
    }

    return new RuntimeError(
        message,
        status,
        detail
    );
}

function parseId(value) {
    const id = Number(value);

    if (!Number.isInteger(id) || id < 1) {
        throw fault(400, 'Vigane ID');
    }

    return id;
}

export function eventsRouter(store) {
    const router = express.Router();

    // GET /api/events
    router.get('/', wrap(async (req, res) => {
        const search = typeof req.query.search === 'string'
            ? req.query.search
            : '';

        const rows = await store.events(search);

        res.json(rows);
    }));

    // GET /api/events/popular
    router.get('/popular', wrap(async (req, res) => {
        const rows = await store.events();

        const popular = rows.filter(
            row => row.seats > 0 &&
                row.sold / row.seats >= 0.8
        );

        res.json(popular);
    }));

    // GET /api/events/:id
    router.get('/:id', wrap(async (req, res) => {
        const id = parseId(req.params.id);

        const event = await store.event(id);

        if (!event) {
            throw fault(
                404,
                'Sündmust ei leitud'
            );
        }

        res.json(event);
    }));

    // PATCH /api/events/:id
    router.patch('/:id', wrap(async (req, res) => {
        const id = parseId(req.params.id);

        const body = req.body;

        if (
            !body ||
            typeof body !== 'object' ||
            Array.isArray(body)
        ) {
            throw fault(422, 'Vigane sisend');
        }

        if (
            body.price !== undefined &&
            (
                typeof body.price !== 'number' ||
                !Number.isFinite(body.price) ||
                body.price < 0
            )
        ) {
            throw fault(422, 'Vigane hind');
        }

        if (
            body.name !== undefined &&
            (
                typeof body.name !== 'string' ||
                body.name.trim() === ''
            )
        ) {
            throw fault(422, 'Vigane nimi');
        }

        const event = await store.updateEvent(
            id,
            body
        );

        if (!event) {
            throw fault(404, 'Sündmust ei leitud');
        }

        res.json(event);
    }));

    return router;
}

export function ordersRouter(store) {
    const router = express.Router();

    // GET /api/orders
    router.get('/', wrap(async (req, res) => {
        res.json(await store.orders());
    }));

    // POST /api/orders
    router.post('/', wrap(async (req, res) => {
        const body = req.body;

        if (
            !Number.isInteger(body?.event) ||
            !Number.isInteger(body?.qty) ||
            body.qty < 1
        ) {
            throw fault(
                422,
                'Vigased ostu andmed'
            );
        }

        const event = await store.event(body.event);

        if (!event) {
            throw fault(
                422,
                'Sellist sündmust ei ole'
            );
        }

        const free = event.seats - event.sold;

        if (body.qty > free) {
            throw fault(
                409,
                'Vabu kohti ei jätku'
            );
        }

        const order = await store.addOrder({
            event: body.event,
            qty: body.qty
        });

        res.location(
            '/api/orders/' + order.id
        );

        res.status(201).json(order);
    }));

    // DELETE /api/orders/:id
    router.delete('/:id', wrap(async (req, res) => {
        const id = parseId(req.params.id);

        const removed = await store.removeOrder(id);

        if (!removed) {
            throw fault(404, 'Ostu ei leitud');
        }

        res.status(204).end();
    }));

    return router;
}