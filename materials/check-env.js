import * as K from '../server/env.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

let ok = 0;
const broken = [];

function on(name, actual, expected) {
    if (JSON.stringify(actual) === JSON.stringify(expected)) {
        ok++;
    } else {
        broken.push(
            name + ': sain ' +
            JSON.stringify(actual) +
            ', ootasin ' +
            JSON.stringify(expected)
        );
    }
}

setTimeout(() => {
    console.log('JOOKS RIPUB');
    process.exit(1);
}, 60000);

const v = K.envVars();

on('document', v.browserOnly.document, false);
on('window', v.browserOnly.window, false);
on('localStorage', v.browserOnly.localStorage, false);
on('process', v.nodeOnly.process, true);
on('Buffer', v.nodeOnly.Buffer, true);
on('__dirname', v.nodeOnly.__dirname_in_module, false);
on('fetch', v.inBoth.fetch, true);
on('URL', v.inBoth.URL, true);

on('HERE absoluutne', path.isAbsolute(K.HERE), true);
on('HERE server', path.basename(K.HERE), 'server');

on('^5.1.0 -> 5.2.0', K.versionRange('^5.1.0', '5.2.0'), true);
on('^5.1.0 -> 5.1.9', K.versionRange('^5.1.0', '5.1.9'), true);
on('^5.1.0 -> 6.0.0', K.versionRange('^5.1.0', '6.0.0'), false);
on('^5.1.0 -> 5.0.9', K.versionRange('^5.1.0', '5.0.9'), false);
on('~5.1.0 -> 5.1.9', K.versionRange('~5.1.0', '5.1.9'), true);
on('~5.1.0 -> 5.2.0', K.versionRange('~5.1.0', '5.2.0'), false);
on('5.1.0 -> 5.1.1', K.versionRange('5.1.0', '5.1.1'), false);
on('^0.3.1 -> 0.4.0', K.versionRange('^0.3.1', '0.4.0'), false);
on('^0.0.4 -> 0.0.5', K.versionRange('^0.0.4', '0.0.5'), false);

let thrown = null;

try {
    K.versionRange('jama', '1.0.0');
} catch (error) {
    thrown = error.constructor.name;
}

on('Tundmatu nõue', thrown, 'RangeError');

const DATA = fileURLToPath(
    new URL('./events.json', import.meta.url)
);

const rows = await K.readEvents(DATA);

on('Sündmuste arv', rows.length, 4);
on('Esimene nimi', rows[0].name, 'Sügiskontsert');

const target = path.join(
    os.tmpdir(),
    'c06-report-' + Date.now() + '.csv'
);

const reportLength = await K.writeReport(target, rows);
const written = await fs.readFile(target, 'utf8');

on('CSV read', written.split('\n').length, 5);
on('Pikkus', reportLength, written.length);
on('Paisrida', written.split('\n')[0], 'id,name,sold,seats');

let tempExists = true;

try {
    await fs.access(target + '.tmp');
} catch {
    tempExists = false;
}

on('Ajutine fail', tempExists, false);

await fs.unlink(target);

const p = K.processInfo();

on('Node versioon', p.node.startsWith('v'), true);
on('Tuumad', p.cores >= 1, true);
on('Mälu', p.mem_mb > 0, true);

console.log(
    ok + ' kontrolli OK' +
    (broken.length ? ', ' + broken.length + ' KATKI' : '')
);

broken.forEach(x => console.log('!! ' + x));

process.exit(broken.length ? 1 : 0);