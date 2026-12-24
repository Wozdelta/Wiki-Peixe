// ---------------------------------------------------------------- números grandes (regra do jogo: arredonda)

export const BIG_UNITS = [
    { s: '', n: '' },
    { s: 'K', n: 'Mil' },
    { s: 'M', n: 'Milhão' },
    { s: 'B', n: 'Bilhão' },
    { s: 'T', n: 'Trilhão' },
    { s: 'Qa', n: 'Quatrilhão' },
    { s: 'Qi', n: 'Quintilhão' },
    { s: 'Sx', n: 'Sextilhão' },
    { s: 'Sp', n: 'Septilhão' },
    { s: 'Oc', n: 'Octilhão' },
    { s: 'No', n: 'Nonilhão' },
    { s: 'Dc', n: 'Decilhão' },
    { s: 'Ud', n: 'Undecilhão' },
    { s: 'Dd', n: 'Duodecilhão' },
    { s: 'Td', n: 'Tredecilhão' },
    { s: 'Qad', n: 'Quatuordecilhão' },
    { s: 'Qid', n: 'Quindecilhão' },
];

function toBig(value) {
    try {
        if (typeof value === 'bigint') return value;
        const clean = String(value ?? '').replace(/[^0-9]/g, '');
        return clean ? BigInt(clean) : 0n;
    } catch {
        return 0n;
    }
}

/**
 * Abreviação no formato do jogo, arredondando a 2 casas (22.115M → 22.12M),
 * sempre a partir do valor exato em texto/BigInt (sem perder precisão).
 */
export function compactBig(value, { prefix = '$', free = 'Free' } = {}) {
    const v = toBig(value);
    if (v === 0n) return free ?? `${prefix}0`;
    const digits = v.toString().length;
    let tier = Math.floor((digits - 1) / 3);
    if (tier === 0) return `${prefix}${v.toString()}`;
    let scaled;
    for (;;) {
        const div = 10n ** BigInt(tier * 3);
        scaled = (v * 100n + div / 2n) / div; // arredonda meio para cima
        if (scaled >= 100000n && tier + 1 < BIG_UNITS.length) {
            tier += 1; // 999.995K → 1M
            continue;
        }
        break;
    }
    const lead = scaled / 100n;
    const dec = (scaled % 100n).toString().padStart(2, '0').replace(/0+$/, '');
    const unit = BIG_UNITS[tier]?.s || `e${tier * 3}`;
    return `${prefix}${lead}${dec ? '.' + dec : ''}${unit}`;
}

/** Nome da unidade de um valor (ex.: "Qa = Quatrilhão"). */
export function bigUnitName(value) {
    const digits = toBig(value).toString().length;
    const tier = Math.floor((digits - 1) / 3);
    const u = BIG_UNITS[tier];
    return u && u.s ? `${u.s} = ${u.n}` : '';
}

/** Valor exato com separador de milhar brasileiro, sem converter para Number. */
export function exactBig(value) {
    return toBig(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
