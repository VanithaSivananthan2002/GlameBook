export function generateCode(prefix: string): string {
  const random = Math.floor(100000 + Math.random() * 900000);
  const ts = Date.now().toString().slice(-4);
  return `${prefix}-${ts}${random}`;
}
