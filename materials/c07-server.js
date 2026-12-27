import fs from 'node:fs/promises';

import { createMemoryStore } from './memory-store.js';

import { createC07App } from '../server/c07-app.js';

const events = JSON.parse(
    await fs.readFile(
        new URL('./c07-events.json', import.meta.url),
        'utf8'
    )
);

const port = Number(process.env.PORT ?? 3007);

const store = createMemoryStore(events);

const app = createC07App(store);

app.listen(port, 'localhost', () => {
    console.log(
        'C07: http://localhost:' + port
    );
});