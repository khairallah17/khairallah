/**
 * Datasets behind the interactive figures in the regression posts.
 *
 * CARS: data.csv from github.com/khairallah17/linear_regression (mileage in km, price).
 * STUDENTS: the synthetic exam dataset for the logistic regression post, regenerated
 * deterministically (numpy seed 195) so that the post's own training code (z-score,
 * lr = 0.5, 2000 iterations) reproduces its published results: decision boundary ≈ 4.66 h
 * and a 46 / 4 / 4 / 46 confusion matrix.
 */

export const CARS: { km: number; price: number }[] = [
  { km: 240000, price: 3650 },
  { km: 139800, price: 3800 },
  { km: 150500, price: 4400 },
  { km: 185530, price: 4450 },
  { km: 176000, price: 5250 },
  { km: 114800, price: 5350 },
  { km: 166800, price: 5800 },
  { km: 89000, price: 5990 },
  { km: 144500, price: 5999 },
  { km: 84000, price: 6200 },
  { km: 82029, price: 6390 },
  { km: 63060, price: 6390 },
  { km: 74000, price: 6600 },
  { km: 97500, price: 6800 },
  { km: 67000, price: 6800 },
  { km: 76025, price: 6900 },
  { km: 48235, price: 6900 },
  { km: 93000, price: 6990 },
  { km: 60949, price: 7490 },
  { km: 65674, price: 7555 },
  { km: 54000, price: 7990 },
  { km: 68500, price: 7990 },
  { km: 22899, price: 7990 },
  { km: 61789, price: 8290 },
];

const HOURS = [0,0.02,0.03,0.1,0.11,0.21,0.25,0.32,0.33,0.34,0.48,0.49,0.5,0.68,0.84,1.31,1.54,1.66,1.7,1.71,1.71,1.73,1.95,2.01,2.03,2.07,2.19,2.2,2.23,2.28,2.33,2.44,2.57,2.72,2.85,2.87,2.88,2.95,2.95,3.01,3.17,3.59,3.7,3.73,3.75,3.82,4,4.18,4.29,4.5,4.94,5.16,5.17,5.37,5.45,5.63,5.74,5.82,5.92,6,6.02,6.06,6.28,6.3,6.31,6.4,6.4,6.49,6.62,6.89,6.9,7.03,7.07,7.16,7.19,7.35,7.35,7.38,7.75,7.84,7.9,7.91,7.97,8,8.04,8.15,8.2,8.38,8.43,8.48,8.54,8.73,8.78,8.88,9.04,9.42,9.56,9.8,9.88,9.94];
const PASSED = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1,0,0,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1];

export const STUDENTS: { hours: number; passed: 0 | 1 }[] = HOURS.map((hours, i) => ({
  hours,
  passed: PASSED[i] as 0 | 1,
}));

// ---- shared maths ---------------------------------------------------------

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Population standard deviation (numpy's default, as used in the posts). */
export const std = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Z-scored inputs + the stats needed to map back to real units. */
export function zscore(xs: number[]) {
  const mu = mean(xs);
  const sd = std(xs);
  return { mu, sd, z: xs.map((x) => (x - mu) / sd) };
}

/** Linear regression MSE (the textbook definition: mean of squared residuals). */
export function mse(t0: number, t1: number, x: number[], y: number[]) {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += (t0 + t1 * x[i] - y[i]) ** 2;
  return s / x.length;
}

/** Binary cross-entropy, with the same epsilon guard as the post. */
export function logLoss(t0: number, t1: number, x: number[], y: number[]) {
  const eps = 1e-9;
  let s = 0;
  for (let i = 0; i < x.length; i++) {
    const h = sigmoid(t0 + t1 * x[i]);
    s += y[i] * Math.log(h + eps) + (1 - y[i]) * Math.log(1 - h + eps);
  }
  return -s / x.length;
}

/** One gradient step for either model, mirroring the posts' update rules. */
export function gdStep(
  model: "linear" | "logistic",
  t0: number,
  t1: number,
  x: number[],
  y: number[],
  lr: number
): [number, number] {
  const m = x.length;
  let g0 = 0;
  let g1 = 0;
  for (let i = 0; i < m; i++) {
    const pred = model === "linear" ? t0 + t1 * x[i] : sigmoid(t0 + t1 * x[i]);
    const e = pred - y[i];
    g0 += e;
    g1 += e * x[i];
  }
  const k = model === "linear" ? 2 / m : 1 / m;
  return [t0 - lr * k * g0, t1 - lr * k * g1];
}
