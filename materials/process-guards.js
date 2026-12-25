export function installProcessGuards({
    log = console.error,
    finish = code => process.exit(code),
    process: proc = process
} = {}) {
    proc.on('uncaughtException', error => {
        log({
            kind: 'uncaughtException',
            message: error.message,
            stack: error.stack
        });

        finish(1);
    });

    proc.on('unhandledRejection', reason => {
        log({
            kind: 'unhandledRejection',
            message: String(
                reason?.message ?? reason
            )
        });

        finish(1);
    });
}