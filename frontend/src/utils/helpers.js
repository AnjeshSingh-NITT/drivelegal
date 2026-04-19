// Format currency in Indian style: ₹1,00,000
export function formatINR(amount) {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Category to emoji
export const categoryEmoji = {
  speed: '⚡',
  alcohol: '🍺',
  documents: '📄',
  safety: '🦺',
  parking: '🅿️',
  signal: '🚦',
  overloading: '⚖️',
  pollution: '💨',
  other: '⚠️',
};

// Category labels
export const categoryLabel = {
  speed: 'Speeding',
  alcohol: 'Alcohol/Drugs',
  documents: 'Documents',
  safety: 'Safety',
  parking: 'Parking',
  signal: 'Signals',
  overloading: 'Overloading',
  pollution: 'Pollution',
  other: 'Other',
};

// Severity based on fine
export function getSeverity(amount) {
  if (amount >= 10000) return { label: 'Severe', color: 'signal' };
  if (amount >= 2000) return { label: 'High', color: 'amber' };
  if (amount >= 500) return { label: 'Moderate', color: 'lime' };
  return { label: 'Low', color: 'slate' };
}

// Generate a simple session ID
export function genSessionId() {
  return `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Format imprisonment duration
export function formatImprisonment(days) {
  if (!days) return null;
  if (days >= 365) return `${Math.floor(days / 365)} year${days >= 730 ? 's' : ''}`;
  if (days >= 30) return `${Math.floor(days / 30)} month${days >= 60 ? 's' : ''}`;
  return `${days} day${days > 1 ? 's' : ''}`;
}

// Render bold/simple markdown
export function simpleMd(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}

// Truncate text
export function truncate(str, n) {
  return str.length > n ? str.slice(0, n) + '…' : str;
}
