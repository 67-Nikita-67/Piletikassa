export function canEdit(user) {
    return user.role === 'organizer';
}