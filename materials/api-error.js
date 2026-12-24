
export class ApiError extends Error {
    constructor(
        message,
        {
            kind = "unknown",
            status = null,
            reason = null
        } = {}
    ) {
        super(message);

        this.name = "ApiError";
        this.kind = kind;
        this.status = status;
        this.reason = reason;
    }

    get repeatable() {
        return [
            "network",
            "server",
            "timeout"
        ].includes(this.kind);
    }

    get forUser() {
        switch (this.kind) {
            case "network":
                return "Ühendus puudub. Kontrolli võrku.";

            case "server":
                return "Server ei vasta. Proovi hiljem uuesti.";

            case "format":
                return "Server saatis vigase vastuse.";

            case "timeout":
                return "Server ei vastanud õigeaegselt.";

            case "abort":
                return null;

            default:
                return this.message;
        }
    }
}
