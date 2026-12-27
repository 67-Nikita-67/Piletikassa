import { z } from 'zod';

import {
    readSort,
    readFilters,
    readPage,
    FILTERABLE
} from './query.js';

import {
    ServiceError,
    KIND_TO_CODE
} from './layers.js';

export { zodFields } from '../materials/zod-fields.js';

export { validate } from '../materials/validate-middleware.js';

export function cleanText(value) {
    return value
        .replace(/\r\n?/g, '\n')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        .trim();
}

const cleanString = z.string().transform(cleanText);

export const OrderSchema = z.object({
    event: z.number().int().positive(),

    qty: z.number().int().min(1).max(10),

    buyer: cleanString.pipe(
        z.string().min(2).max(100)
    ),

    email: z.string().trim().email().max(254),

    note: cleanString.pipe(
        z.string().max(500)
    ).optional()
}).strict();

export const EventChange = z.object({
    name: cleanString.pipe(
        z.string().min(2).max(100)
    ).optional(),

    venue: cleanString.pipe(
        z.string().min(1).max(100)
    ).optional(),

    price: z.number().min(0).optional()
}).strict().refine(
    value => Object.values(value).some(
        item => item !== undefined
    ),
    {
        message: 'Vähemalt üks väli on vajalik'
    }
);

const filterFields = Object.fromEntries(
    FILTERABLE.map(name => [
        name,
        z.unknown().optional()
    ])
);

export const ListQuery = z.object({
    search: z.string().trim().max(100).optional(),
    sort: z.unknown().optional(),
    page: z.unknown().optional(),
    per: z.unknown().optional(),

    ...filterFields
}).strip().transform((query, ctx) => {
    let filters = {};
    let sort;
    const errors = {};

    try {
        filters = readFilters(query);
    } catch (error) {
        Object.assign(errors, error.fields);
    }

    try {
        sort = readSort(query.sort);
    } catch (error) {
        Object.assign(errors, error.fields);
    }

    for (const [name, message] of Object.entries(errors)) {
        ctx.addIssue({
            code: 'custom',
            path: [name],
            message
        });
    }

    if (Object.keys(errors).length) {
        return z.NEVER;
    }

    const pagination = readPage(query);

    return {
        search: query.search ?? '',

        sort: sort.dir < 0
            ? '-' + sort.field
            : sort.field,

        page: pagination.page,
        per: pagination.per,

        ...filters
    };
});

export const ERROR_CODES = {
    INVALID_INPUT: 422,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNAUTHENTICATED: 401,
    FORBIDDEN: 403,
    INTERNAL_ERROR: 500,
    BAD_REQUEST: 400
};

export function errorShape(
    code,
    message,
    { fields, detail } = {}
) {
    return {
        err: message,
        code,

        ...(fields && Object.keys(fields).length
            ? { fields }
            : {}),

        ...(detail != null ? { detail } : {})
    };
}

export function serviceErrorHandler() {
    return (err, req, res, next) => {
        if (!(err instanceof ServiceError)) {
            return next(err);
        }

        const codes = {
            invalid: 'INVALID_INPUT',
            not_found: 'NOT_FOUND',
            conflict: 'CONFLICT',
            unauthenticated: 'UNAUTHENTICATED',
            forbidden: 'FORBIDDEN'
        };

        const code = codes[err.kind] ?? 'INTERNAL_ERROR';

        const status = KIND_TO_CODE[err.kind] ?? 500;

        return res.status(status).json(
            errorShape(
                code,
                status === 500
                    ? 'Serveri sisemine viga'
                    : err.message,

                { detail: err.detail }
            )
        );
    };
}