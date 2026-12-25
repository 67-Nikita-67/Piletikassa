import { createApp } from './server/app.js';

import {
    readConfig,
    configForLog
} from './server/plain.js';

import { readEvents } from './server/env.js';

import {
    createStore
} from './materials/store.js';

import {
    installProcessGuards
} from './materials/process-guards.js';

installProcessGuards();

const config = readConfig();

const events = await readEvents(
    new URL(
        './materials/events.json',
        import.meta.url
    )
);

const store = createStore(events);

const app = createApp(store, {
    isDev: config.kind === 'development'
});

console.log(configForLog(config));

app.listen(config.port, 'localhost', () => {
    console.log(
        'Piletikassa: http://localhost:' +
        config.port
    );
});