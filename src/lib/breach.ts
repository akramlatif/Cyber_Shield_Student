// The range API requires a SHA-1 prefix. Compare suffixes only in the browser.
export async function lookupPassword(password: string) {
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
    const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const response = await fetch('https://api.pwnedpasswords.com/range/' + hex.slice(0, 5), {
        headers: { 'Add-Padding': 'true' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
    });
    if (response.status !== 200) throw new Error('Lookup unavailable');
    const rows = (await response.text()).trim().split(/\r?\n/);
    if (!rows.every(row => /^[0-9A-F]{35}:\d+$/i.test(row))) throw new Error('Invalid result');
    const match = rows.find(row => row.slice(0, 35).toUpperCase() === hex.slice(5));
    const breached = !!match && Number(match.slice(36)) > 0;
    return {
        breached,
        message: breached ? 'This password appears in breach data. Replace it wherever you use it.'
            : 'No match in the current dataset. This does not guarantee a strong password.',
    };
}
