import * as U from '../server/connection.js';

import { on, finish } from './c07-check.js';

on(
    'Default URL',
    U.baseUrl({}),
    'http://localhost:3000/api/v1'
);

on(
    'PORT',
    U.baseUrl({ PORT: '3007' }),
    'http://localhost:3007/api/v1'
);

on(
    'Relative URL',
    U.baseUrl({ API_URL: '/api/v1' }),
    '/api/v1'
);

on(
    'API_URL priority',
    U.baseUrl({
        API_URL: 'https://api.piletikassa.ee/v1',
        PORT: '3007'
    }),
    'https://api.piletikassa.ee/v1'
);

on(
    'Trailing slash',
    U.baseUrl({ API_URL: 'https://x.ee/v1/' }),
    'https://x.ee/v1'
);

on(
    'Relative slash',
    U.baseUrl({ API_URL: '/api/v1/' }),
    '/api/v1'
);

const empty = U.corsOptions({});

const configured = U.corsOptions({
    CORS_ORIGINS:
        'https://piletikassa.ee, http://localhost:5173'
});

on(
    'Allowed origin',
    U.isAllowed(configured, 'https://piletikassa.ee'),
    true
);

on(
    'Second origin',
    U.isAllowed(configured, 'http://localhost:5173'),
    true
);

on(
    'Unknown origin',
    U.isAllowed(configured, 'https://kuri.ee'),
    false
);

on(
    'No origin',
    U.isAllowed(configured, undefined),
    true
);

on(
    'Not configured',
    U.isAllowed(empty, 'https://piletikassa.ee'),
    false
);

on('Empty credentials', empty.credentials, false);
on('Configured credentials', configured.credentials, true);
on('Location exposed', configured.exposedHeaders.includes('Location'), true);
on('Max age', configured.maxAge, 600);
on('OPTIONS', configured.methods.includes('OPTIONS'), true);

console.table({
    allowed: U.isAllowed(configured, 'https://piletikassa.ee'),
    unknown: U.isAllowed(configured, 'https://kuri.ee'),
    noOrigin: U.isAllowed(configured, undefined),
    notConfigured: U.isAllowed(empty, 'https://piletikassa.ee')
});

const styles = ['REST', 'GraphQL', 'gRPC'];

const operations = [
    'events',
    'seatmap',
    'buyTickets'
];

const expected = {
    REST: {
        events: [1, true],
        seatmap: [2, true],
        buyTickets: [1, false]
    },

    GraphQL: {
        events: [1, false],
        seatmap: [1, false],
        buyTickets: [1, false]
    },

    gRPC: {
        events: [1, false],
        seatmap: [2, false],
        buyTickets: [1, false]
    }
};

on(
    'Three styles',
    Object.keys(U.STYLES).sort(),
    [...styles].sort()
);

for (const style of styles) {
    on(
        style + ' operations',
        Object.keys(U.STYLES[style]).sort(),
        [...operations].sort()
    );
}

const unexplained = styles.flatMap(style =>
    operations.filter(operation =>
        String(
            U.STYLES[style][operation].why ?? ''
        ).trim().split(/\s+/).length < 2
    ).map(operation => style + '.' + operation)
);

on('Explanations', unexplained, []);

const table = [];

for (const style of styles) {
    for (const operation of operations) {
        const value = U.STYLES[style][operation];

        on(
            style + '.' + operation,
            [value.requests, value.httpCache],
            expected[style][operation]
        );

        table.push({
            style,
            operation,
            ...value
        });
    }
}

console.table(table);

const recommendations = {
    browser: U.suggestStyle({
        client: 'browser'
    }),

    serviceLatency: U.suggestStyle({
        client: 'service',
        latencySensitive: true
    }),

    mobileDeep: U.suggestStyle({
        client: 'mobile',
        entityDepth: 5
    }),

    mobileFlat: U.suggestStyle({
        client: 'mobile',
        entityDepth: 1
    })
};

on('Browser', recommendations.browser, 'REST');
on('Service', recommendations.serviceLatency, 'gRPC');
on('Mobile deep', recommendations.mobileDeep, 'GraphQL');
on('Mobile flat', recommendations.mobileFlat, 'REST');

console.table(recommendations);

finish();