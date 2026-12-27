import { isDeepStrictEqual } from 'node:util';

export function createCheck() {
    let ok = 0;
    const broken = [];

    return {
        on(name, actual, expected) {
            if (isDeepStrictEqual(actual, expected)) {
                ok++;
            } else {
                broken.push(
                    name +
                    ': sain ' + JSON.stringify(actual) +
                    ', ootasin ' + JSON.stringify(expected)
                );
            }
        },

        finish() {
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
    };
}