export function row(s) {
    const li = document.createElement("li");

    li.className = "row";
    li.dataset.id = s.id;

    const name = document.createElement("h3");

    name.textContent = s.name;

    const meta = document.createElement("p");

    meta.textContent =
        `${s.start} · ${s.venue} · ${s.free} vaba kohta`;

    const btn = document.createElement("button");

    btn.type = "button";
    btn.dataset.action = "select";

    const label = document.createElement("span");

    label.textContent = s.free > 0
        ? "Vali kohad"
        : "Välja müüdud";

    btn.append(label);

    btn.disabled = s.free === 0;

    li.classList.toggle("full", s.free === 0);

    li.append(name, meta, btn);

    return li;
}