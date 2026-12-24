
export function checker() {
    let ok = 0;
    const broken = [];

    const watchdog = setTimeout(() => {
        console.log("Testide ajalõpp");
        process.exit(1);
    }, 60000);

    function on(name, actual, expected) {
        if (JSON.stringify(actual) === JSON.stringify(expected)) {
            ok++;
        } else {
            broken.push(
                name + ": sain " +
                JSON.stringify(actual) +
                ", ootasin " +
                JSON.stringify(expected)
            );
        }
    }

    function finish() {
        clearTimeout(watchdog);

        console.log(
            ok + " kontrolli OK" +
            (broken.length
                ? ", " + broken.length + " KATKI"
                : "")
        );

        broken.forEach(error =>
            console.log("!! " + error)
        );

        process.exitCode = broken.length ? 1 : 0;
    }

    return { on, finish };
}
