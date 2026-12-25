import {
    envVars,
    HERE,
    processInfo
} from '../server/env.js';

import { fileURLToPath } from 'node:url';

const globals = envVars();

console.table({
    ...globals.browserOnly,
    ...globals.nodeOnly,
    ...globals.inBoth
});

console.log('HERE:', HERE);

const url = new URL(
    './Test folder/events.json',
    import.meta.url
);

console.log('pathname:', url.pathname);

console.log(
    'fileURLToPath:',
    fileURLToPath(url)
);

console.table(processInfo());