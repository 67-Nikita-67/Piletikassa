import { isDeepStrictEqual } from 'node:util';

export function createCheck() {
    let ok = 0;
    const broken = [];

    function on(name, actual, expected) {
        if (isDeepStrictEqual(actual, expected)) {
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

    function finish() {
        console.log(
            ok + ' kontrolli OK' +
            (broken.length
                ? ', ' + broken.length + ' KATKI'
                : '')
        );

        for (const error of broken) {
            console.log('!! ' + error);
        }

        process.exitCode = broken.length ? 1 : 0;
    }

    return { on, finish };
}

export async function errorCode(action) {
    try {
        await action();
        return 'PASSED';
    } catch (error) {
        return error.code ?? error.constructor.name;
    }
}