import { TONES, type Piece } from "../shape/shape";
import { billIcon } from "../ui/icons";

/**
 * How the shape is cut for a list of bills. The shares are real. Bills under
 * 8 percent are drawn as one piece, and there are never more than three.
 */
export function pieces(balance: number, bills: { name: string; amount: number }[]): Piece[] {
  const total = Math.max(balance, bills.reduce((t, b) => t + b.amount, 0), 1);
  const big = [...bills].sort((a, b) => b.amount - a.amount);
  const own = big.filter((b) => b.amount / total >= 0.08).slice(0, 2);
  const rest = big.filter((b) => !own.includes(b));
  const small = rest.reduce((t, b) => t + b.amount, 0);

  const list = own.map((b) => ({ share: b.amount / total, icon: billIcon(b.name) }));
  if (small > 0) list.push({ share: Math.max(0.1, small / total), icon: rest.length === 1 ? billIcon(rest[0].name) : "receipt_long" });
  // Something always stays in the middle to be cut from.
  const fit = Math.min(1, 0.78 / (list.reduce((t, p) => t + p.share, 0) || 1));
  return list.map((p, i) => ({ ...p, share: p.share * fit, color: TONES[i] }));
}
