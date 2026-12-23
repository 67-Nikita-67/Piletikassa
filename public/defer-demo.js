console.log("DEFER käivitub");
globalThis.loadOrder ??= [];
globalThis.loadOrder.push("defer");