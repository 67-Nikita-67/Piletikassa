export function matches(wanted, offered) {
    if (wanted === "*/*") {
        return true;
    }

    if (wanted.endsWith("/*")) {
        return offered.startsWith(
            wanted.slice(0, -1)
        );
    }

    return wanted === offered;
}
