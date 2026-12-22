const MESSAGES = {
    valueMissing: 'See väli on kohustuslik.',
    typeMismatch: 'Kontrolli kuju — see ei näe välja nagu e-posti aadress.',
    patternMismatch: 'Kuju ei sobi. Vaata näidet välja all.',
    tooShort: (v) => `Vähemalt ${v.minLength} tähemärki.`,
    tooLong: (v) => `Kuni ${v.maxLength} tähemärki.`,
    rangeUnderflow: (v) => `Vähim väärtus on ${v.min}.`,
    rangeOverflow: (v) => `Suurim väärtus on ${v.max}.`,
    stepMismatch: 'Peab olema täisarv.',
};

function message(field) {

    for (const [flag, text] of Object.entries(MESSAGES)) {

        if (field.validity[flag]) {
            return typeof text === 'function' ? text(field) : text;
        }

    }

    return field.validationMessage;
}

function show(field) {

    const box = document.querySelector(`#${field.id}-error`);

    if (!box) return;

    const broken = !field.checkValidity();

    box.textContent = broken ? message(field) : '';

    field.setAttribute(
        'aria-invalid',
        broken ? 'true' : 'false'
    );
}

function checkMatch(email, email2) {

    email2.setCustomValidity(
        email2.value && email2.value !== email.value
            ? 'Aadressid ei klapi.'
            : ''
    );

}

function guardSubmit(form) {

    form.addEventListener('submit', (e) => {

        checkMatch(form.elements.email, form.elements.email2);

        if (form.checkValidity()) return;

        e.preventDefault();

        const fields = [...form.elements].filter((f) => f.id);

        fields.forEach(show);

        fields.find((f) => !f.checkValidity())?.focus();

    });

}

const purchase = globalThis.document?.querySelector('#purchase');

if (purchase) guardSubmit(purchase);