export function mayRead(user, file) {
    return file.owner === user.id ||
        user.role === 'organizer';
}