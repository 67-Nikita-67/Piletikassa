import { Writable } from 'node:stream';

import {
    writeWithBackpressure
} from '../server/streams.js';

let written = 0;

const slow = new Writable({
    highWaterMark: 1024,

    write(chunk, encoding, callback) {
        written += chunk.length;

        setTimeout(callback, 1);
    }
});

const chunks = Array.from(
    { length: 200 },
    () => Buffer.alloc(256, 65)
);

const result = await writeWithBackpressure(
    slow,
    chunks
);

console.table({
    chunks: result.chunks,
    pauses: result.pauses,
    bytes: written
});