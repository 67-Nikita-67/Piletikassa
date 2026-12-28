import crypto from "node:crypto";

import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

export async function check(password, stored) {
    const parts = String(stored).split("$");

    if (
        parts.length !== 6 ||
        parts[0] !== "scrypt"
    ) {
        return false;
    }

    const [, n, r, p, salt64, key64] = parts;

    const N = Number(n);
    const blockSize = Number(r);
    const parallel = Number(p);

    if (
        !Number.isInteger(N) ||
        N < 4096 ||
        N > 131072 ||
        (N & (N - 1)) !== 0 ||
        blockSize !== 8 ||
        parallel !== 1
    ) {
        return false;
    }

    const salt = Buffer.from(salt64, "base64");
    const expected = Buffer.from(key64, "base64");

    if (
        salt.length !== 16 ||
        expected.length !== 32
    ) {
        return false;
    }

    try {
        const actual = await scrypt(
            String(password).normalize("NFC"),

            salt,
            expected.length,

            {
                N,
                r: blockSize,
                p: parallel,
                maxmem: 512 * 1024 * 1024
            }
        );

        return crypto.timingSafeEqual(
            actual,
            expected
        );

    } catch {
        return false;
    }
}

export async function signIn(
    { email, password },
    { findUser, fakeHash, sameError }
) {
    const normalizedEmail = String(email)
        .trim()
        .toLowerCase();

    const user = await findUser(normalizedEmail);

    const stored = user
        ? user.passwordHash
        : fakeHash;

    const matches = await check(
        password,
        stored
    );

    if (!user || !matches) {
        return {
            ok: false,
            err: sameError
        };
    }

    return {
        ok: true,
        userId: user.id,
        role: user.role
    };
}
