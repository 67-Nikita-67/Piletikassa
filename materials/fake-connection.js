export function createFakeConnection(name = 'u') {
    const sent = [];
    const pings = [];

    return {
        name,
        open: true,
        bufferedAmount: 0,

        send(text) {
            sent.push(text);
            this.bufferedAmount += text.length;
        },

        ping() {
            pings.push(Date.now());
        },

        close(code) {
            this.open = false;
            this.closeCode = code;
        },

        sent,
        pings
    };
}