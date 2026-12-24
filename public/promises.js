
import { delayedValue } from "../materials/async-helpers.js";

export {
    wait,
    delayedValue,
    delayedError
} from "../materials/async-helpers.js";

export { chain } from "../materials/chain-example.js";

export {
    sequential,
    parallel,
    settleAll,
    withTimeout
} from "../materials/combinators.js";

export async function chainWithAwait(id) {
    const trace = [];
    let result;

    try {
        const event = await delayedValue({
            id,
            name: "Sügiskontsert"
        }, 5);

        trace.push("sain sündmuse");

        result = {
            ...event,
            price: 24
        };

        trace.push("lisasin hinna");
    } catch (error) {
        trace.push("err: " + error.message);
        result = null;
    } finally {
        trace.push("finally");
    }

    return {
        result,
        trace
    };
}
