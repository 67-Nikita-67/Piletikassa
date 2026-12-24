export function range(rangeHeader, length) {
    if (!rangeHeader) {
        return {
            kind: "whole",
            length
        };
    }

    const m = /^bytes=(\d*)-(\d*)$/
        .exec(rangeHeader.trim());

    if (!m || (m[1] === "" && m[2] === "")) {
        return {
            kind: "invalid",
            length
        };
    }

    let start;
    let end;

    if (m[1] === "") {
        const last = Number(m[2]);

        if (last === 0) {
            return {
                kind: "invalid",
                length
            };
        }

        start = Math.max(0, length - last);
        end = length - 1;
    } else {
        start = Number(m[1]);

        end = Math.min(
            m[2] === ""
                ? length - 1
                : Number(m[2]),
            length - 1
        );
    }

    if (start >= length || start > end) {
        return {
            kind: "invalid",
            length
        };
    }

    return {
        kind: "partial",
        start,
        end,
        length
    };
}
