import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export { versionRange } from '../materials/npm-semver.js';

export const HERE = path.dirname(
    fileURLToPath(import.meta.url)
);

export function envVars() {
    return {
        browserOnly: {
            document: typeof document !== 'undefined',
            window: typeof window !== 'undefined',
            localStorage: typeof localStorage !== 'undefined'
        },

        nodeOnly: {
            process: typeof process !== 'undefined',
            Buffer: typeof Buffer !== 'undefined',
            __dirname_in_module: typeof __dirname !== 'undefined'
        },

        inBoth: {
            fetch: typeof fetch !== 'undefined',
            URL: typeof URL !== 'undefined',
            JSON: typeof JSON !== 'undefined'
        }
    };
}

export async function readEvents(file) {
    const text = await fs.readFile(file, 'utf8');

    return JSON.parse(text);
}

export async function writeReport(file, rows) {
    const cell = value =>
        '"' + String(value).replaceAll('"', '""') + '"';

    const text = [
        'id,name,sold,seats',

        ...rows.map(row =>
            [
                row.id,
                cell(row.name),
                row.sold,
                row.seats
            ].join(',')
        )
    ].join('\n');

    const temporary = file + '.tmp';

    try {
        await fs.writeFile(temporary, text, 'utf8');
        await fs.rename(temporary, file);
    } catch (error) {
        await fs.rm(temporary, { force: true });
        throw error;
    }

    return text.length;
}

export function processInfo() {
    return {
        node: process.version,
        cores: os.cpus().length,

        mem_mb: Math.round(
            process.memoryUsage().rss / 1048576
        )
    };
}