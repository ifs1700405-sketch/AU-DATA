// Cleans any pasted/typed Nigerian number into local 11-digit format (0XXXXXXXXXX).
// Accepts: "081 6999 2202", "+2348169992202", "2348169992202", "08169992202",
// "+234 (0) 816-999-2202", "8169992202"
export const normalizePhone = (raw) => {
  let digits = String(raw || '').replace(/\D/g, '') // drop spaces, +, -, brackets, etc.

  // International form: 234 + number (with or without a stray 0 after 234)
  if (digits.startsWith('234') && digits.length >= 13) {
    const rest = digits.slice(3)
    digits = rest.startsWith('0') ? rest : '0' + rest
  }
  // Missing leading zero: 8169992202
  else if (/^[789]\d{9}$/.test(digits)) {
    digits = '0' + digits
  }

  return digits.slice(0, 11)
}

export const isValidPhone = (phone) => /^0[789]\d{9}$/.test(phone)

// Format used when calling the API (234XXXXXXXXXX)
export const toInternational = (phone) => '234' + normalizePhone(phone).slice(1)