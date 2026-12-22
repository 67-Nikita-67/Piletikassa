const form = document.querySelector('#purchase');

const email = form.elements.email;
const email2 = form.elements.email2;

const checkPair = () => checkMatch(email, email2);

for (const field of form.elements) {

    if (!field.id ||
        field.type === 'submit' ||
        field.type === 'reset') continue;

    field.addEventListener('blur', () => {

        if (field === email2 || field === email) {
            checkPair();
        }

        show(field);

    });

    field.addEventListener('input', () => {

        if (field === email2 || field === email) {
            checkPair();
        }

        if (field.getAttribute('aria-invalid') === 'true') {
            show(field);
        }

        if (field === email &&
            email2.getAttribute('aria-invalid') === 'true') {
            show(email2);
        }

    });

}

form.addEventListener('reset', () => {

    for (const field of form.elements) {

        if (!field.id) continue;

        field.setCustomValidity('');

        field.removeAttribute('aria-invalid');

        const box = document.querySelector(`#${field.id}-error`);

        if (box) box.textContent = '';

    }

});