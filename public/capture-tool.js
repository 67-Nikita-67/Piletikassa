import { setState } from "./view.js";

const el = v => document.querySelector(v);

const log = [];

const PHASE = {
    1: "capture",
    2: "target",
    3: "bubble"
};

const label = node =>
    node.id
        ? `#${node.id}`
        : node.tagName.toLowerCase();

const probe = e => {
    log.push({
        what: "phase",
        phase: PHASE[e.eventPhase],
        at: label(e.currentTarget)
    });
};

el("#events").addEventListener(
    "click",
    probe,
    { capture: true }
);

el("#events").addEventListener(
    "click",
    probe
);

document.addEventListener("click", e => {
    log.push({
        what: "click",
        target: e.target.tagName,
        phase: "capture"
    });

    const li = e.target.closest?.("#events li");

    if (!li) return;

    if (li !== e.target) {
        li.addEventListener("click", probe, {
            capture: true,
            once: true
        });

        li.addEventListener("click", probe, {
            once: true
        });
    }

    e.target.addEventListener("click", probe, {
        once: true
    });

}, { capture: true });

export const readLog = () => [...log];

const controller = new AbortController();

el("#clear").addEventListener("click", () => {
    setState({
        search: "",
        sort: "start",
        dir: "asc"
    });
}, {
    signal: controller.signal
});

export function leave() {
    controller.abort();
}

export { log, controller };