export function makeSlots(
    { production, staging },
    sticky = []
) {
    const state = {
        production: { ...production },
        staging: { ...staging }
    };

    return {
        state() {
            return {
                production: { ...state.production },
                staging: { ...state.staging }
            };
        },

        swap() {
            const nextProduction = {
                ...state.staging
            };

            const nextStaging = {
                ...state.production
            };

            for (const key of sticky) {
                nextProduction[key] =
                    state.production[key];

                nextStaging[key] =
                    state.staging[key];
            }

            state.production = nextProduction;
            state.staging = nextStaging;

            return { ...state.production };
        }
    };
}