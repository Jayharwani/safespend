/** The same curve as --spring in index.css, for the parts framer-motion moves. */
const CURVE = [
  0, 0.0325, 0.1118, 0.216, 0.3298, 0.4428, 0.5485, 0.6431, 0.725, 0.7938, 0.8501, 0.895, 0.93, 0.9565, 0.976, 0.9899,
  0.9993, 1.0054, 1.0089, 1.0107, 1.0111, 1.0107, 1.0098, 1.0087, 1.0074, 1.0061, 1.005, 1.0039, 1,
];

const ease = (t: number) => {
  const at = Math.min(1, Math.max(0, t)) * (CURVE.length - 1);
  const i = Math.min(CURVE.length - 2, Math.floor(at));
  return CURVE[i] + (CURVE[i + 1] - CURVE[i]) * (at - i);
};

export const slide = { type: "tween" as const, duration: 0.46, ease };
