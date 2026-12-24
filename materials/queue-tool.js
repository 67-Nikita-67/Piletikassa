
const log = [];

export const write = what => log.push(what);
export const readLog = () => [...log];
export const reset = () => {
    log.length = 0;
};

export function threeQueues() {
    reset();

    write("1 sünkroonne algus");

    setTimeout(() => write("5 setTimeout 0"), 0);

    Promise.resolve().then(() =>
        write("3 mikroülesanne")
    );

    queueMicrotask(() =>
        write("4 queueMicrotask")
    );

    write("2 sünkroonne lõpp");

    return new Promise(resolve =>
        setTimeout(() => resolve(readLog()), 10)
    );
}

export function microBeforeMacro() {
    reset();

    setTimeout(() => write("makro 1"), 0);

    Promise.resolve()
        .then(() => {
            write("mikro 1");
            return Promise.resolve();
        })
        .then(() => write("mikro 2"))
        .then(() => write("mikro 3"));

    setTimeout(() => write("makro 2"), 0);

    return new Promise(resolve =>
        setTimeout(() => resolve(readLog()), 10)
    );
}

export function block(ms) {
    const start = Date.now();

    while (Date.now() - start < ms) {
        // Tahtlik blokeerimine
    }

    return Date.now() - start;
}

export function delay(allowed, blockMs) {
    return new Promise(resolve => {
        const start = Date.now();

        setTimeout(() => resolve({
            allowed,
            actual: Date.now() - start
        }), allowed);

        block(blockMs);
    });
}

export function pyramid(callback) {
    setTimeout(() => {
        setTimeout(() => {
            setTimeout(() => {
                callback(null, "valmis");
            }, 5);
        }, 5);
    }, 5);
}

if (globalThis.process?.argv?.[1]?.includes("queue-tool")) {
    console.log("threeQueues():", await threeQueues());

    console.log(
        "microBeforeMacro():",
        await microBeforeMacro()
    );

    console.log(
        "delay(100, 250):",
        await delay(100, 250)
    );

    await new Promise(resolve => {
        pyramid((error, result) => {
            console.log("pyramid():", result);
            resolve();
        });
    });
}
