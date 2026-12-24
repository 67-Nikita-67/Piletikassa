
import { delayedValue } from "./async-helpers.js";

export function chain(id) {
    const trace = [];

    return delayedValue({
        id,
        name: "Sügiskontsert"
    }, 5)
        .then(event => {
            trace.push("sain sündmuse");
            return { ...event, price: 24 };
        })
        .then(event => {
            trace.push("lisasin hinna");
            return event;
        })
        .catch(error => {
            trace.push("err: " + error.message);
            return null;
        })
        .finally(() => {
            trace.push("finally");
            return "seda ignoreeritakse";
        })
        .then(event => ({
            result: event,
            trace
        }));
}
