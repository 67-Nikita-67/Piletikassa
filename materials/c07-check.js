let ok = 0;
const broken = [];

const watchdog = setTimeout(() => {
    console.log('JOOKS RIPUB');
    process.exit(1);
}, 60000);

export function on(name, actual, expected) {
    if (
        JSON.stringify(actual) ===
        JSON.stringify(expected)
    ) {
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

export function finish() {
    clearTimeout(watchdog);

    console.log(
        ok + ' kontrolli OK' +
        (broken.length
            ? ', ' + broken.length + ' KATKI'
            : '')
    );

    broken.forEach(x => console.log('!! ' + x));

    process.exit(broken.length ? 1 : 0);
}
