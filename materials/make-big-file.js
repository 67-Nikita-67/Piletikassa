import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function makeBigCsv(mb = 120) {
    const file = path.join(
        os.tmpdir(),
        'piletikassa-log-' + mb + 'mb.csv'
    );

    if (
        fs.existsSync(file) &&
        fs.statSync(file).size >= mb * 1024 * 1024 * 0.95
    ) {
        return file;
    }

    const stream = fs.createWriteStream(file);

    stream.write('date,event,tickets\n');

    const target = mb * 1024 * 1024;

    let written = 0;
    let i = 0;

    while (written < target) {
        const row =
            '2026-10-04T19:' +
            String(i % 60).padStart(2, '0') +
            ',' + ((i % 4) + 1) +
            ',' + ((i % 5) + 1) +
            '\n';

        written += row.length;
        i++;

        if (!stream.write(row)) {
            await once(stream, 'drain');
        }
    }

    stream.end();

    await once(stream, 'finish');

    return file;
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)
) {
    const mb = Number(process.argv[2] ?? 120);

    const file = await makeBigCsv(mb);

    console.log(
        'done:',
        file,
        (fs.statSync(file).size / 1024 / 1024).toFixed(1),
        'MB'
    );
}