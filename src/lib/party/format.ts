const fmt = new Intl.NumberFormat("fa-IR");

export function fa(n: number) {
  return fmt.format(Math.round(n));
}
