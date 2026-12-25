import { makeBigCsv } from './make-big-file.js';
import * as V from '../server/streams.js';

import { Writable } from 'node:stream';
import { execFileSync } from 'node:child_process';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

const WATCHDOG_MS = Number(
    process.env.WATCHDOG_MS ?? 120000
);

setTimeout(() => {
    console.log('JOOKS RIPUB');
    process.exit(1);
}, WATCHDOG_MS);

const BIG = await makeBigCsv(120);

const sizeMb = fs.statSync(BIG).size / 1024 / 1024;

const small = path.join(
    os.tmpdir(),
    'c06-small.csv'
);

fs.writeFileSync(
    small,
    'date,event,tickets\n' +
    '2026-10-04,1,2\n' +
    '2026-10-05,2,3\n' +
    '2026-10-06,1,1'
);

on('Stream read', await V.streamRows(small), 4);
on('Memory read', await V.allInMemory(small), 4);

const kv = await V.summary(small);

on('Summary rows', kv.rows, 3);
on('Summary tickets', kv.tickets, 6);
on('Viimane rida', kv.rows, 3);

function toChunks(text, n) {
    const result = [];

    for (let i = 0; i < text.length; i += n) {
        result.push(
            Buffer.from(text.slice(i, i + n))
        );
    }

    return result;
}

const collected = [];

const collector = new Writable({
    objectMode: true,

    write(row, encoding, callback) {
        collected.push(row);
        callback();
    }
});

const t = V.csvToRows();

t.pipe(collector);

const chunks = toChunks(
    'date,event,tickets\n' +
    '2026-10-04,1,2\n' +
    '2026-10-05,2,3\n',
    7
);

for (const chunk of chunks) {
    t.write(chunk);
}

t.end();

await new Promise(resolve =>
    collector.once('finish', resolve)
);

on(
    'Tükipiirid',
    collected,
    [
        ['2026-10-04', '1', '2'],
        ['2026-10-05', '2', '3']
    ]
);

let written = 0;

const slow = new Writable({
    highWaterMark: 1024,

    write(chunk, encoding, callback) {
        written += chunk.length;

        setTimeout(callback, 1);
    }
});

const result = await V.writeWithBackpressure(
    slow,
    Array.from(
        { length: 200 },
        () => Buffer.alloc(256, 65)
    )
);

on('Kõik tükid', result.chunks, 200);
on('Tagasisurve', result.pauses > 0, true);
on('Baidid', written, 200 * 256);

function measure(method) {
    const moduleUrl = new URL(
        '../server/streams.js',
        import.meta.url
    ).href;

    const script = [
        'import * as V from ' +
            JSON.stringify(moduleUrl) + ';',

        'const before = process.memoryUsage().rss;',

        'const n = await V.' + method +
            '(' + JSON.stringify(BIG) + ');',

        'const peak = process.memoryUsage().rss;',

        'console.log(JSON.stringify({ rows: n, mb: Math.round((peak - before) / 1048576) }));'
    ].join('\n');

    const file = path.join(
        os.tmpdir(),
        'c06-measure-' + method + '.mjs'
    );

    fs.writeFileSync(file, script);

    const value = JSON.parse(
        execFileSync(
            process.execPath,
            [file],
            {
                encoding: 'utf8',
                timeout: WATCHDOG_MS / 2
            }
        )
    );

    fs.unlinkSync(file);

    return value;
}

const inMemory = measure('allInMemory');
const stream = measure('streamRows');

on('Sama arv ridu', inMemory.rows, stream.rows);

on(
    'Vähem mälu',
    stream.mb < inMemory.mb / 4,
    true
);

console.log(
    '\n[MÕÕDETUD] fail ' +
    sizeMb.toFixed(0) + ' MB, ' +
    inMemory.rows.toLocaleString('et') + ' rida'
);

console.log(
    'allInMemory : ' +
    inMemory.mb + ' MB'
);

const ratio = (
    inMemory.mb / Math.max(stream.mb, 1)
).toFixed(1);

console.log(
    'streamRows  : ' +
    stream.mb + ' MB (' +
    ratio + 'x vähem)\n'
);

fs.unlinkSync(small);

console.log(
    ok + ' kontrolli OK' +
    (broken.length ? ', ' + broken.length + ' KATKI' : '')
);

broken.forEach(x => console.log('!! ' + x));

process.exit(broken.length ? 1 : 0);