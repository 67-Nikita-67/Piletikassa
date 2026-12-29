import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export const run = promisify(execFile);

export async function command(program, args, options = {}) {
    const result = await run(program, args, {
        maxBuffer: 32 * 1024 * 1024,
        timeout: 600000,
        ...options
    });

    return result.stdout.trim();
}

export async function waitForJson(url) {
    for (let i = 0; i < 40; i++) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(2000)
            });

            if (response.ok) {
                return {
                    body: await response.json(),
                    headers: response.headers
                };
            }
        } catch {
            // Ootame rakenduse käivitumist.
        }

        await new Promise(resolve =>
            setTimeout(resolve, 500)
        );
    }

    throw new Error(
        `Rakendus ei vastanud: ${url}`
    );
}