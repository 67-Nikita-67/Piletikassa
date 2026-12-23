import {
    read,
    save,
    remove
} from "./draft.js";

import {
    saveLater,
    flushSave,
    cancelSave
} from "./storage-extra.js";

const form = document.querySelector("#purchase");

const status = document.createElement("p");

status.id = "draft-status";

status.setAttribute("role", "status");

form.before(status);

const fieldNames = [
    "name",
    "email",
    "email2",
    "phone",
    "event",
    "quantity",
    "note",
    "terms"
];

function collect() {
    const data = {};

    for (const name of fieldNames) {
        const field = form.elements[name];

        if (field.type === "checkbox") {
            data[name] = field.checked;
        } else {
            data[name] = field.value;
        }
    }

    return data;
}

function restore(data) {
    for (const name of fieldNames) {
        const field = form.elements[name];

        if (!(name in data)) {
            continue;
        }

        if (field.type === "checkbox") {
            field.checked = data[name] === true;
        } else {
            field.value = data[name] ?? "";
        }
    }
}

const saved = read();

if (saved) {
    restore(saved);

    status.textContent = "Mustand taastatud.";
}

form.addEventListener("input", () => {
    saveLater(collect());

    status.textContent = "Mustandi muudatus tehtud.";
});

form.addEventListener("reset", () => {
    cancelSave();

    remove();

    status.textContent = "Mustand kustutatud.";
});

form.addEventListener("submit", e => {
    if (e.defaultPrevented || !form.checkValidity()) {
        return;
    }

    e.preventDefault();

    cancelSave();

    remove();

    status.textContent =
        "Vorm on korrektne. Tegemist on testostuga.";
});

window.addEventListener("pagehide", () => {
    flushSave();
});