const categories = (score) => score >= 60 ? 'phishing' : score >= 30 ? 'suspicious' : 'safe';
const shortenerHosts = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'cutt.ly', 'is.gd', 'rb.gy', 'ow.ly']);
const brandDomains = {
  amazon: ['amazon.com', 'amazon.co.uk'],
  apple: ['apple.com'],
  facebook: ['facebook.com'],
  google: ['google.com', 'google.co.uk'],
  instagram: ['instagram.com'],
  microsoft: ['microsoft.com'],
  netflix: ['netflix.com'],
  paypal: ['paypal.com']
};

function isBrandLookalike(host) {
  const labels = host.split('.');
  const approximateDomain = labels.slice(-2).join('.');
  return Object.entries(brandDomains).some(([brand, officialDomains]) =>
    labels.some((label) => label === brand || label.startsWith(`${brand}-`) || label.endsWith(`-${brand}`)) &&
    !officialDomains.some((domain) => host === domain || host.endsWith(`.${domain}`)) &&
    approximateDomain !== `${brand}.com`
  );
}

function analyze(type, input) {
  if (typeof input !== 'string' || input.trim().length === 0) throw new TypeError('Input must be a non-empty string');
  const text = input.trim();
  const points = [];
  const indicators = [];

  if (type === 'url') {
    const normalized = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
    let parsed;
    try { parsed = new URL(normalized); } catch { parsed = null; }
    if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
      points.push(['Malformed or unsupported web address', 45]);
      indicators.push('The input is not a valid HTTP(S) URL.');
    } else {
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === 'http:') {
        points.push(['The address uses unencrypted HTTP', 15]);
        indicators.push('HTTP does not protect data in transit.');
      }
      if (parsed.username || parsed.password) {
        points.push(['The URL embeds credentials before the hostname', 35]);
        indicators.push('User-info component is present.');
      }
      if (host.split('.').length > 4) {
        points.push(['The hostname contains many subdomain levels', 15]);
        indicators.push('More than three hostname labels precede the public suffix.');
      }
      if (host.startsWith('xn--') || host.split('.').some((label) => label.startsWith('xn--'))) {
        points.push(['The hostname contains an internationalized punycode label', 15]);
        indicators.push('Punycode can represent look-alike characters; inspect carefully.');
      }
      if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)) {
        points.push(['The hostname is an IP address rather than a recognizable domain', 20]);
        indicators.push('Literal IPv4 address used as hostname.');
      }
      if (parsed.href.length > 120) {
        points.push(['The URL is unusually long', 10]);
        indicators.push('URL length exceeds 120 characters.');
      }
      if (/(?:login|verify|account|secure|password|wallet|update)/i.test(`${host}${parsed.pathname}`)) {
        points.push(['The address contains account or credential-related wording', 15]);
        indicators.push('Sensitive-action keyword occurs in hostname or path.');
      }
      if (parsed.search.length > 0) {
        points.push(['The URL includes query parameters; inspect their destination and purpose', 5]);
        indicators.push('Query string is present.');
      }
      if (shortenerHosts.has(host)) {
        points.push(['The address uses a URL-shortening service that hides its destination', 15]);
        indicators.push('Known URL-shortening hostname found; the destination was not expanded.');
      }
      if (isBrandLookalike(host)) {
        points.push(['A familiar brand name appears in a hostname that does not match its common domain', 25]);
        indicators.push('Brand-like hostname pattern detected; verify the exact registered domain independently.');
      }
      const encodedCharacters = text.match(/%[0-9a-f]{2}/gi) || [];
      if (/%(?:2f|5c|40|2e|3a)/i.test(text) || encodedCharacters.length >= 4) {
        points.push(['The URL contains unusual percent-encoding that can obscure its structure', 15]);
        indicators.push('Encoded separators or multiple percent-encoded characters detected.');
      }
    }
  } else {
    const normalized = text.toLowerCase();
    const urgency = /\b(urgent|immediately|within 24 hours|act now|final warning|suspended|expires today)\b/;
    const credential = /\b(password|passcode|verify your account|login|sign in|credentials|one[- ]time code|otp)\b/;
    const payment = /\b(gift card|wire transfer|crypto(?:currency)?|bitcoin|payment|bank account|refund)\b/;
    const threat = /\b(account (?:will be|has been) (?:closed|suspended|locked)|legal action|arrest warrant)\b/;
    const links = /(https?:\/\/|www\.)/i;
    const prize = /\b(?:you(?:'|’)ve)?\s*(?:won|winner|prize|giveaway|reward)\b/i;
    const delivery = /\b(?:delivery|package|parcel)\b/i;
    const sender = /^\s*from:\s*(.+)$/im.exec(text);
    const senderLooksImpersonated = sender && /\b(?:support|security|billing|administrator|bank)\b/i.test(sender[1]) &&
      /@(?:gmail|outlook|yahoo)\./i.test(sender[1]);
    if (urgency.test(normalized)) {
      points.push(['Uses urgency or a deadline to pressure action', 20]);
      indicators.push('Urgency/deadline language detected.');
    }
    if (credential.test(normalized)) {
      points.push(['Requests or mentions credentials or verification codes', 25]);
      indicators.push('Credential or authentication language detected.');
    }
    if (payment.test(normalized)) {
      points.push(['Mentions unusual payment or financial transfer methods', 25]);
      indicators.push('Payment/financial language detected.');
    }
    if (threat.test(normalized)) {
      points.push(['Threatens account loss or legal consequences', 20]);
      indicators.push('Threat language detected.');
    }
    if (links.test(text)) {
      points.push(['Contains a link; verify it independently before opening', 10]);
      indicators.push('URL-like text found; the scanner did not open or resolve it.');
    }
    if (prize.test(text)) {
      points.push(['Uses prize or reward language that can be used to lure recipients', 15]);
      indicators.push('Prize/reward pattern detected.');
    }
    if (delivery.test(text) && /\b(?:fee|redeliver|tracking|address|payment)\b/i.test(text)) {
      points.push(['Combines delivery language with an unexpected action or payment request', 15]);
      indicators.push('Delivery/payment request pattern detected.');
    }
    if (senderLooksImpersonated) {
      points.push(['A service-style sender name uses a consumer email provider', 20]);
      indicators.push('Sender header combines an authority/support label with a public email domain.');
    }
    const linkedHosts = [...text.matchAll(/(?:https?:\/\/|www\.)([^/\s?#]+)/gi)].map((match) => match[1].toLowerCase().replace(/^www\./, ''));
    if (linkedHosts.some((host) => shortenerHosts.has(host))) {
      points.push(['Contains a shortened link that obscures its destination', 15]);
      indicators.push('Known URL-shortening hostname found; links were not opened or expanded.');
    }
    if (type === 'sms' && /\b(reply|text|call)\b.*\b(stop|yes|claim|verify)\b/i.test(text)) {
      points.push(['Prompts a reply that could confirm an active phone number', 10]);
      indicators.push('Reply prompt pattern detected.');
    }
  }

  const score = Math.min(100, points.reduce((total, [, value]) => total + value, 0));
  const reasons = points.map(([reason, value]) => `${reason} (+${value})`);
  if (reasons.length === 0) reasons.push('No configured high-risk indicators were detected; this does not prove the content is safe.');
  const recommendations = score >= 60
    ? ['Do not click links, reply, or provide information.', 'Contact the organization using a known, independently verified channel.', 'Report the message to your organization or service provider.']
    : score >= 30
      ? ['Pause and verify the sender and request through a trusted channel.', 'Avoid using links or phone numbers included in the message.']
      : ['Continue to check the sender and context before taking action.', 'This heuristic result is not a guarantee of safety.'];

  return { type, score, category: categories(score), reasons, recommendations, indicators, createdAt: new Date() };
}

function scanUrl(input) { return analyze('url', input); }
function scanEmail(input) { return analyze('email', input); }
function scanSms(input) { return analyze('sms', input); }

module.exports = { scanUrl, scanEmail, scanSms, analyze };
