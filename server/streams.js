import fs from 'node:fs';

import {
    readFile
} from 'node:fs/promises';

import readline from 'node:readline';

import {
    Transform,
    Writable
} from 'node:stream';

import {
    pipeline,
    finished
} from 'node:stream/promises';

import { once } from 'node:events';

import {
    StringDecoder
} from 'node:string_decoder';

export async function allInMemory(file) {
    const buffer = await readFile(file);

    const text = buffer.toString('utf8');

    if (!text.length) {
        return 0;
    }

    const rows = text.split(/\r?\n/);

    return rows.length -
        (rows.at(-1) === '' ? 1 : 0);
}

export async function streamRows(file) {
    const input = fs.createReadStream(file);

    const lines = readline.createInterface({
        input,
        crlfDelay: Infinity
    });

    let count = 0;

    for await (const line of lines) {
        count++;
    }

    return count;
}

export function csvToRows() {
    let rest = '';
    let header = true;

    const decoder = new StringDecoder('utf8');

    function emit(line, stream) {
        line = line.replace(/\r$/, '');

        if (header) {
            header = false;
            return;
        }

        if (line !== '') {
            stream.push(
                line.split(',')
            );
        }
    }

    return new Transform({
        readableObjectMode: true,

        transform(chunk, encoding, callback) {
            try {
                rest += decoder.write(chunk);

                const lines = rest.split('\n');

                rest = lines.pop();

                for (const line of lines) {
                    emit(line, this);
                }

                callback();

            } catch (error) {
                callback(error);
            }
        },

        flush(callback) {
            try {
                rest += decoder.end();

                if (rest !== '') {
                    emit(rest, this);
                }

                callback();

            } catch (error) {
                callback(error);
            }
        }
    });
}

export async function summary(file) {
    let rows = 0;
    let tickets = 0;

    const sink = new Writable({
        objectMode: true,

        write(row, encoding, callback) {
            rows++;

            tickets += Number(row[2]);

            callback();
        }
    });

    await pipeline(
        fs.createReadStream(file),
        csvToRows(),
        sink
    );

    return {
        rows,
        tickets
    };
}

export function sendAsStream(res, file) {
    return pipeline(
        fs.createReadStream(file),
        res
    );
}

export async function writeWithBackpressure(
    output,
    items
) {
    let chunks = 0;
    let pauses = 0;

    for (const item of items) {
        chunks++;

        if (!output.write(item)) {
            pauses++;

            await once(output, 'drain');
        }
    }

    output.end();

    await finished(output);

    return {
        chunks,
        pauses
    };
}