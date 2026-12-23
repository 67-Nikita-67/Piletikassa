export function scopeDemo(seats) {
    const readers = [];

    for (var i = 0; i < seats; i += 1) {
        readers.push(() => i);
    }

    const readers2 = [];

    for (let j = 0; j < seats; j += 1) {
        readers2.push(() => j);
    }

    return {
        var_: readers.map(f => f()),
        let_: readers2.map(f => f())
    };
}

export function hoisting() {
    const result = {};

    result.var_before = typeof price_;

    var price_ = 18;

    result.var_after = price_;

    try {
        result.let_before = seats_;
    } catch (err) {
        result.let_before = err.constructor.name;
    }

    let seats_ = 120;

    result.let_after = seats_;

    return result;
}

export function comparisons() {
    return [
        ['0 == ""', 0 == ''],
        ['0 === ""', 0 === ''],
        ['"6" == 6', '6' == 6],
        ['null == undefined', null == undefined],
        ['null === undefined', null === undefined],
        ['NaN === NaN', NaN === NaN]
    ];
}

export function prototypeChain() {
    class Base {
        greet() {
            return "base";
        }
    }

    class Child extends Base {}

    const card = {
        name: "VIP",

        getName() {
            return this.name;
        }
    };

    const detached = card.getName;

    let detachedResult;

    try {
        detachedResult = detached();
    } catch (error) {
        detachedResult = error.constructor.name;
    }

    return {
        chain:
            Object.getPrototypeOf(Child.prototype)
            === Base.prototype,

        class_type: typeof Child,

        this_with_object: card.getName(),

        this_detached: detachedResult
    };
}