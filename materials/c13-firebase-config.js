import { writeFileSync } from 'node:fs';

import {
    makeFirebaseJson
} from '../cloud/functions.js';

const config = makeFirebaseJson();

writeFileSync(
    'firebase.c13.full.json',
    JSON.stringify(config, null, 4) + '\n'
);

console.log('firebase.c13.full.json loodud');
console.table(config.emulators);