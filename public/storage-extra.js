import { save } from "./draft.js";

let timer;

let pending;

export function saveLater(data, delay = 400) {
    clearTimeout(timer);

    pending = data;

    timer = setTimeout(() => {
        flushSave();
    }, delay);
}

export function flushSave() {
    clearTimeout(timer);

    if (pending === undefined) {
        return;
    }

    const data = pending;

    pending = undefined;

    return save(data);
}

export function cancelSave() {
    clearTimeout(timer);

    pending = undefined;
}

const SELECTION = "piletikassa:selection";

export function setSelection(seats) {
    try {
        sessionStorage.setItem(
            SELECTION,
            JSON.stringify(seats)
        );
    } catch {
        // Hoidla ei ole kättesaadav.
    }
}

export function readSelection() {
    try {
        return JSON.parse(
            sessionStorage.getItem(SELECTION) ?? "[]"
        );
    } catch {
        return [];
    }
}