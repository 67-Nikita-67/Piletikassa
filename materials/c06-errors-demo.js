import express from 'express';

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
    NotFound,
    InvalidInput,
    Conflict,
    makeErrorResponse
} from '../server/errors.js';

import {
    errorHandler
} from './error-middleware.js';

import {
    installProcessGuards
} from './process-guards.js';

const mode = process.argv[2];

if (mode === 'exception') {
    installProcessGuards();

    setTimeout(() => {
        throw new Error('Test uncaughtException');
    }, 0);

} else if (mode === 'rejection') {
    installProcessGuards();

    Promise.reject(
        new Error('Test unhandledRejection')
    );

} else {
    const errors = [
        new NotFound(),
        new InvalidInput(),
        new Conflict(),
        new TypeError('Test programmiviga')
    ];

    const conditions = {
        requestId: 'test-123',
        route: 'GET /test'
    };

    const prod = makeErrorResponse({
        isDev: false
    });

    const dev = makeErrorResponse({
        isDev: true
    });

    console.table(
        errors.map(error => {
            const production = prod(
                error,
                conditions
            );

            const development = dev(
                error,
                conditions
            );

            return {
                name: error.name,
                code: production.code,
                message: production.body.err,

                productionStack:
                    Boolean(production.body.stack),

                developmentStack:
                    Boolean(development.body.stack),

                request: production.body.request
            };
        })
    );

    const app = express();

    app.use((req, res, next) => {
        req.id = 'headers-test';
        next();
    });

    app.get('/late-error', (req, res, next) => {
        res.write('Vastus algas');

        console.log(
            'headersSent:',
            res.headersSent
        );

        setTimeout(() => {
            next(
                new Error('Viga pärast vastuse algust')
            );
        }, 30);
    });

    app.use(
        errorHandler(prod)
    );

    const server = app.listen(0, 'localhost');

    await new Promise(resolve => {
        server.once('listening', resolve);
    });

    const url = 'http://localhost:' +
        server.address().port +
        '/late-error';

    try {
        const response = await fetch(url);

        console.log(
            'Algne HTTP staatus:',
            response.status
        );

        await response.text();

    } catch (error) {
        console.log(
            'Ühendus katkestati:',
            error.name
        );
    }

    server.close();

    for (const test of [
        'exception',
        'rejection'
    ]) {
        const child = spawnSync(
            process.execPath,
            [
                fileURLToPath(import.meta.url),
                test
            ],
            {
                stdio: 'inherit'
            }
        );

        console.log(
            test + ' exit code:',
            child.status
        );
    }
}