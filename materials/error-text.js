
export function errorToState(error) {
    if (error.kind === "format") {
        return {
            state: "err",
            message: "Server saatis vigase vastuse."
        };
    }

    if (error.kind === "server") {
        return {
            state: "err",
            message: "Server ei vasta. Proovi hiljem uuesti."
        };
    }

    if (error.kind === "client") {
        return {
            state: "err",
            message: error.message
        };
    }

    return {
        state: "err",
        message: "Ühendus puudub. Kontrolli võrku."
    };
}
