import crypto from 'crypto';

const AMBIGUOUS_CHARS = /[0O1IL]/g;
const ALLOWED_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateSegment(length: number): string {
  let segment = '';
  const randomBytes = crypto.randomBytes(length * 2);

  for (let i = 0; i < length; i++) {
    const randomIndex = randomBytes[i] % ALLOWED_CHARS.length;
    segment += ALLOWED_CHARS[randomIndex];
  }

  // Ensure no ambiguous characters slipped through
  return segment.replace(AMBIGUOUS_CHARS, (match) => {
    const replacements: Record<string, string> = {
      '0': 'Z', 'O': 'P', '1': '2', 'I': 'J', 'L': 'K'
    };
    return replacements[match];
  });
}

export function generateRedeemCode(): string {
  const segments = [
    generateSegment(4),
    generateSegment(4),
    generateSegment(4),
  ];
  return `BK-${segments.join('-')}`;
}

export function generateBatchRedeemCodes(count: number): string[] {
  const codes = new Set<string>();

  while (codes.size < count) {
    codes.add(generateRedeemCode());
  }

  return Array.from(codes);
}
