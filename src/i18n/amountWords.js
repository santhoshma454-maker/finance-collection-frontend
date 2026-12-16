// Telugu "amount in words" for receipts (Indian numbering: వేలు / లక్షలు / కోట్లు). Numbers stay as given.
const ONES = ['', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది', 'పది',
  'పదకొండు', 'పన్నెండు', 'పదమూడు', 'పద్నాలుగు', 'పదిహేను', 'పదహారు', 'పదిహేడు', 'పద్దెనిమిది', 'పంతొమ్మిది'];
const TENS = ['', '', 'ఇరవై', 'ముప్పై', 'నలభై', 'యాభై', 'అరవై', 'డెబ్బై', 'ఎనభై', 'తొంభై'];

function below100(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '');
}

function below1000(n) {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  let out = '';
  if (h) out = h === 1 ? 'వంద' : `${ONES[h]} వందల`;
  if (rest) out += (out ? ' ' : '') + below100(rest);
  return out;
}

function words(n) {
  if (n === 0) return 'సున్నా';
  const parts = [];
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(crore === 1 ? 'కోటి' : `${below1000(crore)} కోట్ల`);
  if (lakh) parts.push(lakh === 1 ? 'లక్ష' : `${below100(lakh)} లక్షల`);
  if (thousand) parts.push(thousand === 1 ? 'వెయ్యి' : `${below100(thousand)} వేల`);
  if (n) parts.push(below1000(n));
  return parts.join(' ');
}

/** e.g. 1250 -> "రూపాయలు ఒక వెయ్యి..."  Returns null for invalid input. */
export function teluguAmountInWords(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) return null;
  const rupees = Math.floor(value + 1e-9);
  const paise = Math.round((value - rupees) * 100);
  let out = `రూపాయలు ${words(rupees)}`;
  if (paise > 0) out += ` మరియు ${below100(paise)} పైసలు`;
  return `${out} మాత్రమే`;
}
