
export const wait = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

export function delayedValue(value, ms) {
    return new Promise(resolve =>
        setTimeout(() => resolve(value), ms)
    );
}

export function delayedError(message, ms) {
    return new Promise((resolve, reject) =>
        setTimeout(() => reject(new Error(message)), ms)
    );
}
