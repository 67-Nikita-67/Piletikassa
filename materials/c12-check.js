import assert from 'node:assert/strict';

export function createCheck() {
    let count = 0;
    const errors = [];

    function on(name, actual, expected) {
        try {
            assert.deepStrictEqual(actual, expected);
            count++;
        } catch {
            errors.push({ name, actual, expected });
        }
    }

    function finish() {
        console.log(`${count} kontrolli OK`);

        if (errors.length > 0) {
            console.log(`${errors.length} kontrolli KATKI`);
            console.table(errors);
            process.exitCode = 1;
        }
    }

    return { on, finish };
}