
export async function shellFirst(
    request,
    { cache, fetchFn }
) {
    const present = await cache.match(request);

    if (present) {
        return present;
    }

    const response = await fetchFn(request);

    if (response.ok) {
        await cache.put(
            request,
            response.clone()
        );
    }

    return response;
}
