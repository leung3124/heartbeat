// A simulation of scheduled tasks. The result never depends on accuracy.
export function workload(t, tasks, breaks, shared) {
    const ramp = Math.min(23, t) * 1.45 + tasks * .78;
    return Math.round(Math.min(96, Math.max(8, 16 + ramp - 24 * breaks - 26 * shared - Math.max(0, t - 23) * 3)));
}
