import { events } from "./data.js";
import { list, sortBy } from "./stats.js";
import { draw } from "./draw.js";

const state = {
    events: [],
    sort: "start",
    dir: "asc",
    search: "",
    loading: true
};

export function forView(currentState) {
    if (currentState.loading) {
        return {
            rows: [],
            state: "loading"
        };
    }

    const query = currentState.search
        .trim()
        .toLowerCase();

    const filtered = list(currentState.events)
        .filter(s =>
            s.name.toLowerCase().includes(query) ||
            s.venue.toLowerCase().includes(query)
        );

    const sorted = sortBy(
        filtered,
        currentState.sort,
        currentState.dir
    );

    return {
        rows: sorted,
        state: "ready"
    };
}

export function readState() {
    return structuredClone(state);
}

export function setState(changes) {
    Object.assign(
        state,
        structuredClone(changes)
    );

    const result = forView(state);

    draw(result.rows, result.state);

    document.querySelector("#search-text").value =
        state.search;

    document.querySelector("#sort").value =
        state.sort;

    document.querySelector("#dir").value =
        state.dir;
}

setState({
    events,
    loading: false
});