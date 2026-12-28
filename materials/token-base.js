import crypto from "node:crypto";

function b64(object) {
    return Buffer.from(
        JSON.stringify(object)
    ).toString("base64url");
}

export function sign(
    content,
    secret,

    {
        lifetimeS = 900,
        issuer = "piletikassa"
    } = {}
) {
    const now = Math.floor(
        Date.now() / 1000
    );

    const header = {
        alg: "HS256",
        typ: "JWT"
    };

    const body = {
        ...content,

        iss: issuer,
        iat: now,
        exp: now + lifetimeS,

        jti: crypto.randomBytes(12)
            .toString("base64url")
    };

    const input =
        b64(header) + "." + b64(body);

    const signature = crypto
        .createHmac("sha256", secret)
        .update(input)
        .digest("base64url");

    return input + "." + signature;
}
