export const preferences = {
    muted: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)')
};
export function announce(text) {
    document.getElementById('announcement').textContent = text;
}
