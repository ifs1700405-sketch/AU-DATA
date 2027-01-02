// Wallet-funding charges. Set in Admin → Settings → Funding charges.
//   pp  = PaymentPoint (PalmPay account)      asp = Aspfiy (Paga account)
// Until the admin saves something, these defaults apply (PaymentPoint keeps its old 0.5%, min ₦50; Aspfiy is free).
export const FEE_DEFAULTS = {
  pp: { type: 'percent', value: '0.5', min: '50', max: '0' },
  asp: { type: 'none', value: '0', min: '0', max: '0' },
}

export const feeConfig = (s = {}, p) => {
  const d = FEE_DEFAULTS[p]
  const get = (k) => (s[`fee_${p}_${k}`] === undefined || s[`fee_${p}_${k}`] === null || s[`fee_${p}_${k}`] === '' ? d[k] : s[`fee_${p}_${k}`])
  return { type: get('type'), value: get('value'), min: get('min'), max: get('max') }
}

// How much the customer is charged on a deposit of `gross`
export const computeFee = (gross, c) => {
  const v = Number(c.value) || 0
  const mn = Number(c.min) || 0
  const mx = Number(c.max) || 0
  let fee = 0
  if (c.type === 'flat') fee = v
  else if (c.type === 'percent') {
    fee = Math.round(gross * v) / 100
    if (fee < mn) fee = mn
    if (mx > 0 && fee > mx) fee = mx
  }
  return Math.round(fee * 100) / 100
}

const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`

// One short sentence for customers ('' when there is no charge)
export const feeText = (s, p) => {
  const c = feeConfig(s, p)
  const v = Number(c.value) || 0
  const mn = Number(c.min) || 0
  const mx = Number(c.max) || 0
  if (c.type === 'flat' && v > 0) return `A charge of ${naira(v)} applies to each deposit.`
  if (c.type === 'percent' && v > 0) {
    const bits = []
    if (mn > 0) bits.push(`minimum ${naira(mn)}`)
    if (mx > 0) bits.push(`maximum ${naira(mx)}`)
    return `A charge of ${v}% applies to each deposit${bits.length ? ` (${bits.join(', ')})` : ''}.`
  }
  return ''
}