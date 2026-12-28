import { isDeepStrictEqual } from "node:util";

export function createCheck(timeout = 120000) {
    let ok = 0;
    const broken = [];

    const timer = setTimeout(() => {
        console.log("Kontroll aegus");
        process.exit(1);
    }, timeout);

    function on(name, actual, expected) {
        if (isDeepStrictEqual(actual, expected)) {
            ok++;
        } else {
            broken.push(
                name +
                ": sain " +
                JSON.stringify(actual) +
                ", ootasin " +
                JSON.stringify(expected)
            );
        }
    }

    function finish() {
        clearTimeout(timer);

        console.log(
            ok + " kontrolli OK" +
            (broken.length
                ? ", " + broken.length + " KATKI"
                : "")
        );

        broken.forEach(error => {
            console.log("!! " + error);
        });

        process.exit(broken.length ? 1 : 0);
    }

    return { on, finish };
}

export async function median(action, count = 5) {
    const times = [];

    for (let i = 0; i < count; i++) {
        const start = performance.now();

        await action();

        times.push(
            performance.now() - start
        );
    }

    times.sort((a, b) => a - b);

    return times[Math.floor(times.length / 2)];
}
