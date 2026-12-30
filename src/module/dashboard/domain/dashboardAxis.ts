const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** Top of a four-step chart axis, rounded up so every tick is an even amount. */
export const getAxisMax = (max: number): number => {
  if (max <= 0) return 4;
  const step = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const nice = NICE_STEPS.find((candidate) => candidate * magnitude >= step) ?? 10;
  return nice * magnitude * 4;
};
