
export async function readBody(response) {
    if (!response.ok) {
        const detail = await response.json().catch(() => null);

        const error = new Error(
            detail?.err ?? ("HTTP " + response.status)
        );

        error.status = response.status;

        throw error;
    }

    try {
        return await response.json();
    } catch {
        const error = new Error(
            "Vastus ei ole kehtiv JSON"
        );

        error.status = response.status;
        error.badBody = true;

        throw error;
    }
}
