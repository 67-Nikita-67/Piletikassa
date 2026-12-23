import { setState, readState } from "./view.js";
import { findById } from "./stats.js";
import "./capture-tool.js";

const eventsHost =
    document.querySelector("#events");

const form =
    document.querySelector("#search");

const searchText =
    document.querySelector("#search-text");

const clearButton =
    document.querySelector("#clear");

const selection =
    document.querySelector("#selection");

function selectEvent(id) {
    const state = readState();

    const event = findById(
        state.events,
        id
    );

    if (!event) return;

    if (event.seats - event.sold <= 0) {
        return;
    }

    selection.textContent =
        `Valitud sündmus: ${event.name}`;
}

eventsHost.addEventListener("click", e => {
    const button =
        e.target.closest("button[data-action]");

    if (!button || !eventsHost.contains(button)) {
        return;
    }

    if (button.disabled) return;

    const item = button.closest("li[data-id]");

    if (!item) return;

    const id = Number(item.dataset.id);

    if (button.dataset.action === "select") {
        selectEvent(id);
    }
});

let timer;

form.addEventListener("submit", e => {
    e.preventDefault();

    clearTimeout(timer);

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const data = Object.fromEntries(
        new FormData(form)
    );

    setState({
        search: data.search,
        sort: data.sort,
        dir: data.dir
    });
});

searchText.addEventListener("input", () => {
    clearTimeout(timer);

    timer = setTimeout(() => {
        if (!form.checkValidity()) {
            return;
        }

        setState({
            search: searchText.value
        });
    }, 250);
});

clearButton.addEventListener("click", () => {
    clearTimeout(timer);

    selection.textContent = "";
});