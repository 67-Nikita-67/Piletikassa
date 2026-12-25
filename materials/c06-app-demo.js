import { createApp } from '../server/app.js';

import {
    readConfig,
    configForLog
} from '../server/plain.js';

import { readEvents } from '../server/env.js';

import { createStore } from './store.js';

const config = readConfig();

const events = await readEvents(
    new URL('./events.json', import.meta.url)
);

const store = createStore(events);

const app = createApp(store);

console.log(configForLog(config));

app.listen(config.port, 'localhost', () => {
    console.log(
        'Server: http://localhost:' + config.port
    );
});