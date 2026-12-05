/* =========================================================
   signal.js — facts about Argus and the signal from Vega

   The boot sequence, homepage and Signal Monitor read these values, so you
   only need to change a fact in one place.

   *** RESEARCH NOTE ***
   Values marked VERIFY are placeholders. Check each one
   against the novel (and against real VLA / SETI facts).
   ========================================================= */

const ARGUS = {
    year: 1990,                    // the year the terminal is set in (shown in the boot time sync)

    // --- Facility ---
    antennaCount: 131,             // Project Argus: 131 radio telescopes (all of them boot and are online)
    detectingCount: 116,           // the novel: 116 of them detect the signal (the rest are still online)
    dishDiameterM: 25,             // VERIFY: novel's dish size? (VLA dishes are 25 m)
    siteLat: 34.0784,              // VERIFY: novel puts Argus in New Mexico; these are the VLA's coordinates
    siteLon: -107.6184,
    receiverTempK: 20,             // cryogenically cooled receivers (typical 1980s value)

    // --- Source ---
    sourceName: 'ALPHA LYRAE (VEGA)',
    raDeg: 279.2347,               // Vega's real right ascension (18h 36m 56s)
    decDeg: 38.7837,               // Vega's real declination (+38° 47')
    distanceLy: 26,                // VERIFY: the novel says ~26 light-years (modern value is 25)

    // --- Signal ---
    freqGHz: 9.2,                 // the novel: "around 9.2" GHz, the centre of the band (shown as 9.2, one decimal)
    // Bandwidth: per the novel, the signal is "not very monochromatic" and a few hundred
    // hertz wide. Wider than a pure single-frequency tone, but still very narrow compared
    // with natural radio sources. Sharp edges, only background noise outside it.
    bandwidthHz: 300,              // the novel: "a few hundred" Hz (300 is our pick within that)
    polarization: 'LINEAR',        // the novel: the signal is linearly polarized
    lastPrime: 907,                // VERIFY: where does the prime sequence end and repeat?

    // --- Pulses ---
    // The novel: the pulses come in two different amplitudes (strengths).
    // The characters read them as binary: stronger = 1, weaker = 0.
    // Strength is measured as signal-to-noise: how many times stronger than the
    // background noise (1 = the noise level). This is how real SETI searches
    // reported detections, e.g. the 1977 Wow! signal peaked at about 30.
    strongSN: 12,                  // VERIFY: stronger pulses, times the noise level
    weakSN: 7,                     // VERIFY: weaker pulses, times the noise level
    pulseMs: 200,                  // VERIFY: how long one pulse lasts
    pulseGapMs: 150,               // VERIFY: silence between pulses in the same number
    numberGapMs: 1500,             // VERIFY: longer silence between numbers
};

/* Add leading zeros: pad(7, 2) -> "07". Used by the clock. */
function pad(n, w) { return String(n).padStart(w, '0'); }


/* =========================================================
   THE SIGNAL
   Each prime number is sent in binary, one pulse per digit:
     7  -> binary 111   -> strong, strong, strong
     11 -> binary 1011  -> strong, weak, strong, strong
   then a pause before the next number. After the last prime
   the sequence starts again from 2.

   The signal is worked out from the clock, so it is always
   at the same point whichever page you look at it from.
   ========================================================= */

// All the prime numbers up to lastPrime, written in binary
const PRIMES = [];
for (let n = 2; n <= ARGUS.lastPrime; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) PRIMES.push(n);
}
const PRIMES_BINARY = PRIMES.map(p => p.toString(2));

const PULSE_SLOT = ARGUS.pulseMs + ARGUS.pulseGapMs;
const NUMBER_MS  = PRIMES_BINARY.map(bits => bits.length * PULSE_SLOT + ARGUS.numberGapMs);
const CYCLE_MS   = NUMBER_MS.reduce((a, b) => a + b, 0);

/* Which pulse is arriving at time t (in ms)?
   Returns '1' (strong pulse), '0' (weak pulse), or null (silence). */
function pulseAt(t) {
    let offset = ((t % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
    let i = 0;
    while (offset >= NUMBER_MS[i]) { offset -= NUMBER_MS[i]; i++; }

    const bits = PRIMES_BINARY[i];
    const slot = Math.floor(offset / PULSE_SLOT);
    if (slot >= bits.length) return null;                     // pause between numbers
    if (offset % PULSE_SLOT >= ARGUS.pulseMs) return null;    // gap between pulses
    return bits[slot];
}

/* A repeatable random number (0 to 1) for time t: the same
   moment always gets the same noise, so the graph scrolls
   smoothly instead of flickering. */
function randomAt(t, salt = 0) {
    let x = Math.floor(t) * 374761393 + salt * 668265263;
    x = (x ^ (x >>> 13)) * 1274126177;
    x = x ^ (x >>> 16);
    return ((x >>> 0) % 10000) / 10000;
}

/* Received signal-to-noise at time t (1 = the noise level):
   background noise, plus a pulse if one is arriving. */
function strengthAt(t) {
    const noise = 0.4 + randomAt(t, 1);                              // never perfectly flat
    const pulse = pulseAt(t);
    if (pulse === null) return noise;
    const level = pulse === '1' ? ARGUS.strongSN : ARGUS.weakSN;
    return level * (0.94 + 0.12 * randomAt(t, 2)) + noise * 0.5;   // each pulse varies slightly
}
