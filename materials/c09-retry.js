export function orderLocks(ids) {
    return [...new Set(ids)].sort((a, b) => a - b);
}

export async function retryOnDeadlock(action, {
    attempts = 3,
    retryable = error => [
        'ER_LOCK_DEADLOCK',
        'ER_LOCK_WAIT_TIMEOUT'
    ].includes(error.code)
} = {}) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await action();
        } catch (error) {
            if (!retryable(error) || attempt >= attempts) {
                throw error;
            }

            const delay = 20 * 2 ** (attempt - 1) +
                Math.random() * 20;

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}