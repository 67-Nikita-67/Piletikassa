import crypto from "node:crypto";

export const LIFETIME_MS = 15 * 60 * 1000;

export const SEND_RESPONSE =
    "Kui aadress on olemas, saadame lingi.";

export function hashToken(token) {
    return crypto.createHash("sha256")
        .update(String(token))
        .digest("hex");
}

export function makeToken() {
    const token = crypto.randomBytes(32)
        .toString("base64url");

    return {
        token,
        hash: hashToken(token)
    };
}

export function makeStore({
    now = Date.now,
    lifetimeMs = LIFETIME_MS
} = {}) {
    const records = new Map();

    function save(hash, email) {
        records.set(hash, {
            email,
            used: false,
            revoked: false,
            expires: now() + lifetimeMs
        });
    }

    function revokeOld(email) {
        let count = 0;

        for (const record of records.values()) {
            if (
                record.email === email &&
                !record.used &&
                !record.revoked &&
                record.expires > now()
            ) {
                record.revoked = true;
                count++;
            }
        }

        return count;
    }

    return {
        save,
        revokeOld,

        issue(email) {
            revokeOld(email);

            const { token, hash } = makeToken();

            save(hash, email);

            return token;
        },

        redeem(token) {
            const record = records.get(
                hashToken(token)
            );

            if (!record) {
                return {
                    ok: false,
                    reason: "unknown"
                };
            }

            if (record.used) {
                return {
                    ok: false,
                    reason: "already used"
                };
            }

            if (record.revoked) {
                return {
                    ok: false,
                    reason: "revoked"
                };
            }

            if (now() >= record.expires) {
                return {
                    ok: false,
                    reason: "expired"
                };
            }

            record.used = true;

            return {
                ok: true,
                email: record.email
            };
        },

        snapshot() {
            return [...records.entries()].map(
                ([hash, record]) => ({
                    hash,
                    ...record
                })
            );
        }
    };
}

export function makeChallenge() {
    return crypto.randomBytes(32)
        .toString("base64url");
}

export function makeChallengeStore({
    now = Date.now,
    lifetimeMs = 5 * 60 * 1000
} = {}) {
    const challenges = new Map();

    return {
        issue() {
            const challenge = makeChallenge();

            challenges.set(
                challenge,
                now() + lifetimeMs
            );

            return challenge;
        },

        consume(challenge) {
            const expires =
                challenges.get(challenge);

            challenges.delete(challenge);

            return (
                expires !== undefined &&
                expires > now()
            );
        }
    };
}

export function rpIdHash(rpId) {
    return crypto.createHash("sha256")
        .update(rpId)
        .digest();
}

function fail(err) {
    return { ok: false, err };
}

function inspect(
    response,
    expectedType,

    {
        expectedChallenge,
        expectedOrigin,
        rpId
    }
) {
    try {
        const cd = Buffer.from(
            response.clientDataJSON
        );

        const ad = Buffer.from(
            response.authData
        );

        const data = JSON.parse(
            cd.toString("utf8")
        );

        if (data.type !== expectedType) {
            return fail("vale tüüp");
        }

        if (data.challenge !== expectedChallenge) {
            return fail("väljakutse ei klapi");
        }

        if (
            data.origin !== expectedOrigin ||
            data.crossOrigin !== false
        ) {
            return fail("lähtekoht");
        }

        if (ad.length < 37) {
            return fail("vigane authData");
        }

        if (
            !crypto.timingSafeEqual(
                ad.subarray(0, 32),
                rpIdHash(rpId)
            )
        ) {
            return fail("rpId ei klapi");
        }

        const flags = ad[32];

        if (!(flags & 1)) {
            return fail("kasutaja ei olnud kohal");
        }

        return {
            ok: true,
            cd,
            ad,
            counter: ad.readUInt32BE(33),
            userVerified: Boolean(flags & 4)
        };

    } catch {
        return fail("vigane vastus");
    }
}

export function verifyRegistration(
    response,
    options
) {
    const result = inspect(
        response,
        "webauthn.create",
        options
    );

    if (!result.ok) {
        return result;
    }

    try {
        const key = crypto.createPublicKey(
            response.publicKey
        );

        if (
            key.asymmetricKeyType !== "ec" ||
            key.asymmetricKeyDetails.namedCurve !==
                "prime256v1"
        ) {
            return fail("vigane avalik võti");
        }

        if (
            options.consumeChallenge &&
            !options.consumeChallenge(
                options.expectedChallenge
            )
        ) {
            return fail("väljakutse ei klapi");
        }

        return {
            ok: true,
            publicKey: response.publicKey,
            counter: result.counter,
            userVerified: result.userVerified
        };

    } catch {
        return fail("vigane avalik võti");
    }
}

export function verifySignIn(
    response,
    options
) {
    const result = inspect(
        response,
        "webauthn.get",
        options
    );

    if (!result.ok) {
        return result;
    }

    const message = Buffer.concat([
        result.ad,

        crypto.createHash("sha256")
            .update(result.cd)
            .digest()
    ]);

    let valid;

    try {
        valid = crypto.verify(
            "sha256",
            message,
            options.publicKey,
            response.signature
        );
    } catch {
        valid = false;
    }

    if (!valid) {
        return fail("allkiri ei klapi");
    }

    if (
        options.storedCounter !== undefined &&
        result.counter <= options.storedCounter
    ) {
        return fail(
            "loendur ei kasvanud — võimalik kloon"
        );
    }

    if (
        options.consumeChallenge &&
        !options.consumeChallenge(
            options.expectedChallenge
        )
    ) {
        return fail("väljakutse ei klapi");
    }

    return {
        ok: true,
        counter: result.counter,
        userVerified: result.userVerified
    };
}

export function adviseMethod({
    role,
    devicesPerUser,
    emailDependencyOk
}) {
    if (
        role === "organizer" ||
        role === "admin"
    ) {
        return "passkey";
    }

    if (
        devicesPerUser === 1 &&
        emailDependencyOk
    ) {
        return "magic_link";
    }

    return "passkey";
}
