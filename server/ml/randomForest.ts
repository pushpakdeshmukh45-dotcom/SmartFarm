import fs from 'fs';
import path from 'path';

export const FEATURE_NAMES = [
  'N',
  'P',
  'K',
  'temperature',
  'humidity',
  'ph',
  'rainfall',
] as const;

export type FeatureVector = [number, number, number, number, number, number, number];

interface TreeNode {
  leaf: boolean;
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
  probs?: number[]; // probability distribution over classes
}

export interface ClassMetric {
  crop: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface ModelMetrics {
  algorithm: string;
  nEstimators: number;
  maxDepth: number;
  datasetRows: number;
  trainRows: number;
  testRows: number;
  classes: string[];
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  featureImportances: Record<string, number>;
  perClass: ClassMetric[];
  trainedAt: string;
}

export interface SerializedForest {
  classes: string[];
  featureNames: string[];
  trees: TreeNode[];
  metrics: ModelMetrics;
}

// Deterministic mulberry32 PRNG for reproducible splits & forest training
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function giniFromCounts(counts: number[], total: number): number {
  if (total === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < counts.length; i++) {
    const p = counts[i] / total;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

function buildTree(
  X: FeatureVector[],
  y: number[],
  indices: number[],
  numClasses: number,
  depth: number,
  maxDepth: number,
  minSamplesSplit: number,
  maxFeatures: number,
  rng: () => number,
  importanceAccum: number[]
): TreeNode {
  const counts = new Array<number>(numClasses).fill(0);
  for (const idx of indices) {
    counts[y[idx]]++;
  }
  const n = indices.length;
  const probs = counts.map((c) => (n > 0 ? c / n : 0));
  const parentGini = giniFromCounts(counts, n);

  if (depth >= maxDepth || n < minSamplesSplit || parentGini === 0) {
    return { leaf: true, probs };
  }

  // Sample `maxFeatures` distinct feature indices without replacement
  const featPool = [0, 1, 2, 3, 4, 5, 6];
  for (let i = featPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [featPool[i], featPool[j]] = [featPool[j], featPool[i]];
  }
  const selectedFeats = featPool.slice(0, maxFeatures);

  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;

  for (const f of selectedFeats) {
    // Sort indices by feature f
    const sorted = [...indices].sort((a, b) => X[a][f] - X[b][f]);
    const leftCounts = new Array<number>(numClasses).fill(0);
    const rightCounts = [...counts];

    for (let i = 0; i < sorted.length - 1; i++) {
      const idx = sorted[i];
      const nextIdx = sorted[i + 1];
      const cls = y[idx];
      leftCounts[cls]++;
      rightCounts[cls]--;

      const val = X[idx][f];
      const nextVal = X[nextIdx][f];
      if (val === nextVal) continue;

      const leftN = i + 1;
      const rightN = n - leftN;
      const leftGini = giniFromCounts(leftCounts, leftN);
      const rightGini = giniFromCounts(rightCounts, rightN);
      const weightedGini = (leftN / n) * leftGini + (rightN / n) * rightGini;
      const gain = parentGini - weightedGini;

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = f;
        bestThreshold = (val + nextVal) / 2;
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-7) {
    return { leaf: true, probs };
  }

  importanceAccum[bestFeature] += n * bestGain;

  const leftIndices: number[] = [];
  const rightIndices: number[] = [];
  for (const idx of indices) {
    if (X[idx][bestFeature] <= bestThreshold) {
      leftIndices.push(idx);
    } else {
      rightIndices.push(idx);
    }
  }

  if (leftIndices.length === 0 || rightIndices.length === 0) {
    return { leaf: true, probs };
  }

  return {
    leaf: false,
    featureIndex: bestFeature,
    threshold: bestThreshold,
    left: buildTree(
      X,
      y,
      leftIndices,
      numClasses,
      depth + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rng,
      importanceAccum
    ),
    right: buildTree(
      X,
      y,
      rightIndices,
      numClasses,
      depth + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rng,
      importanceAccum
    ),
  };
}

function predictTreeProbs(node: TreeNode, x: FeatureVector): number[] {
  let curr = node;
  while (!curr.leaf) {
    const f = curr.featureIndex!;
    const t = curr.threshold!;
    curr = x[f] <= t ? curr.left! : curr.right!;
  }
  return curr.probs!;
}

export function loadCsvDataset(csvPath: string): {
  X: FeatureVector[];
  labels: string[];
} {
  const raw = fs.readFileSync(csvPath, 'utf-8').trim();
  const lines = raw.split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error('Dataset CSV is empty or missing data rows.');
  }

  const header = lines[0].split(',').map((h) => h.trim());
  const expected = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall', 'label'];
  for (const col of expected) {
    if (!header.includes(col)) {
      throw new Error(`Dataset CSV missing required column: ${col}`);
    }
  }

  const colIdx = expected.map((c) => header.indexOf(c));
  const X: FeatureVector[] = [];
  const labels: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = line.split(',');
    if (parts.length < expected.length) continue;

    const nums = colIdx.slice(0, 7).map((idx) => Number(parts[idx]));
    const label = parts[colIdx[7]].trim();
    if (nums.some((v) => Number.isNaN(v)) || !label) continue;

    X.push(nums as FeatureVector);
    labels.push(label);
  }

  return { X, labels };
}

export function trainAndEvaluateForest(
  csvPath: string,
  nEstimators = 45,
  maxDepth = 11,
  seed = 42
): SerializedForest {
  const { X, labels } = loadCsvDataset(csvPath);
  const classes = Array.from(new Set(labels)).sort();
  const classToIdx = new Map(classes.map((c, idx) => [c, idx]));
  const y = labels.map((l) => classToIdx.get(l)!);

  const rng = createRng(seed);

  // Stratified 80/20 split by class
  const byClass = new Map<number, number[]>();
  for (let i = 0; i < y.length; i++) {
    const list = byClass.get(y[i]) || [];
    list.push(i);
    byClass.set(y[i], list);
  }

  const trainIdx: number[] = [];
  const testIdx: number[] = [];

  for (const [, indices] of byClass.entries()) {
    const shuffled = [...indices];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const splitPoint = Math.max(1, Math.floor(shuffled.length * 0.8));
    trainIdx.push(...shuffled.slice(0, splitPoint));
    testIdx.push(...shuffled.slice(splitPoint));
  }

  const numClasses = classes.length;
  const maxFeatures = Math.max(2, Math.floor(Math.sqrt(FEATURE_NAMES.length)));
  const importanceAccum = new Array<number>(FEATURE_NAMES.length).fill(0);
  const trees: TreeNode[] = [];

  for (let t = 0; t < nEstimators; t++) {
    // Bootstrap sample from trainIdx
    const sampleIndices: number[] = [];
    for (let i = 0; i < trainIdx.length; i++) {
      const pick = trainIdx[Math.floor(rng() * trainIdx.length)];
      sampleIndices.push(pick);
    }
    const tree = buildTree(
      X,
      y,
      sampleIndices,
      numClasses,
      0,
      maxDepth,
      4,
      maxFeatures,
      rng,
      importanceAccum
    );
    trees.push(tree);
  }

  // Evaluate on held-out test set
  const confusion: number[][] = Array.from({ length: numClasses }, () =>
    new Array<number>(numClasses).fill(0)
  );
  let correct = 0;

  for (const idx of testIdx) {
    const probs = new Array<number>(numClasses).fill(0);
    for (const tree of trees) {
      const tp = predictTreeProbs(tree, X[idx]);
      for (let c = 0; c < numClasses; c++) {
        probs[c] += tp[c];
      }
    }
    let predClass = 0;
    for (let c = 1; c < numClasses; c++) {
      if (probs[c] > probs[predClass]) predClass = c;
    }
    const actualClass = y[idx];
    confusion[actualClass][predClass]++;
    if (predClass === actualClass) correct++;
  }

  const perClass: ClassMetric[] = [];
  let sumPrec = 0;
  let sumRec = 0;
  let sumF1 = 0;

  for (let c = 0; c < numClasses; c++) {
    const tp = confusion[c][c];
    let fp = 0;
    let fn = 0;
    let support = 0;
    for (let r = 0; r < numClasses; r++) {
      support += confusion[c][r];
      if (r !== c) {
        fp += confusion[r][c];
        fn += confusion[c][r];
      }
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    sumPrec += precision;
    sumRec += recall;
    sumF1 += f1;
    perClass.push({
      crop: classes[c],
      precision: Number((precision * 100).toFixed(2)),
      recall: Number((recall * 100).toFixed(2)),
      f1: Number((f1 * 100).toFixed(2)),
      support,
    });
  }

  const totalImp = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  const featureImportances: Record<string, number> = {};
  FEATURE_NAMES.forEach((name, idx) => {
    featureImportances[name] = Number(((importanceAccum[idx] / totalImp) * 100).toFixed(2));
  });

  const metrics: ModelMetrics = {
    algorithm: 'Random Forest Classifier (CART Gini Ensemble)',
    nEstimators,
    maxDepth,
    datasetRows: X.length,
    trainRows: trainIdx.length,
    testRows: testIdx.length,
    classes,
    accuracy: Number(((correct / Math.max(1, testIdx.length)) * 100).toFixed(2)),
    macroPrecision: Number(((sumPrec / numClasses) * 100).toFixed(2)),
    macroRecall: Number(((sumRec / numClasses) * 100).toFixed(2)),
    macroF1: Number(((sumF1 / numClasses) * 100).toFixed(2)),
    featureImportances,
    perClass,
    trainedAt: new Date().toISOString(),
  };

  return {
    classes,
    featureNames: [...FEATURE_NAMES],
    trees,
    metrics,
  };
}

export function predictCropProbabilities(
  forest: SerializedForest,
  features: FeatureVector
): Array<{ crop: string; probability: number }> {
  const numClasses = forest.classes.length;
  const probs = new Array<number>(numClasses).fill(0);

  for (const tree of forest.trees) {
    const tp = predictTreeProbs(tree, features);
    for (let c = 0; c < numClasses; c++) {
      probs[c] += tp[c];
    }
  }

  const numTrees = forest.trees.length || 1;
  return forest.classes
    .map((crop, idx) => ({
      crop,
      probability: Number(((probs[idx] / numTrees) * 100).toFixed(2)),
    }))
    .sort((a, b) => b.probability - a.probability);
}

export function ensureTrainedModel(): SerializedForest {
  const csvPath = path.resolve(process.cwd(), 'SmartFarm', 'crop_recommendation.csv');
  const modelPath = path.resolve(process.cwd(), 'server', 'ml', 'trained_model.json');

  if (!fs.existsSync(csvPath)) {
    throw new Error(`Dataset not found at ${csvPath}. Please generate or restore crop_recommendation.csv.`);
  }

  if (fs.existsSync(modelPath)) {
    const csvStat = fs.statSync(csvPath);
    const modelStat = fs.statSync(modelPath);
    if (modelStat.mtimeMs >= csvStat.mtimeMs) {
      const parsed = JSON.parse(fs.readFileSync(modelPath, 'utf-8')) as SerializedForest;
      if (parsed && Array.isArray(parsed.trees) && parsed.trees.length > 0) {
        return parsed;
      }
    }
  }

  const forest = trainAndEvaluateForest(csvPath, 45, 11, 42);
  fs.mkdirSync(path.dirname(modelPath), { recursive: true });
  fs.writeFileSync(modelPath, JSON.stringify(forest), 'utf-8');
  return forest;
}
