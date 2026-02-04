
/**
 * Calculates the percentile of a value within a dataset.
 * @param value The value to rank.
 * @param dataset The full dataset to compare against.
 * @returns Percentile (0-100).
 */
export function calculatePercentile(value: number, dataset: number[]): number {
  if (dataset.length === 0) return 0;
  
  const sorted = [...dataset].sort((a, b) => a - b);
  const rank = sorted.findIndex(v => v >= value);
  
  if (rank === -1) return 100; // Value is larger than any in dataset
  
  return (rank / sorted.length) * 100;
}

/**
 * Calculates the rolling percentile for a value based on a window of previous values.
 * @param value Current value.
 * @param history Array of historical values.
 * @param windowSize Number of past days to include in the window.
 * @returns Percentile (0-100).
 */
export function calculateRollingPercentile(value: number, history: number[], windowSize: number = 30): number {
  if (history.length < windowSize) return 0; // Not enough history
  
  const window = history.slice(-windowSize);
  return calculatePercentile(value, window);
}

/**
 * Calculates the rate of change (acceleration) over a short period.
 * @param current Current value.
 * @param previous Previous value (e.g., yesterday).
 * @returns Percentage change (e.g., 0.5 for 50%).
 */
export function calculateAcceleration(current: number, previous: number): number {
  if (previous === 0) return 0;
  return (current - previous) / previous;
}

export function detectPeaks(data: number[]): number[] {
  // Simple peak detection: value > prev and value > next
  // Returns indices of peaks
  const peaks: number[] = [];
  for (let i = 1; i < data.length - 1; i++) {
    if (data[i] > data[i - 1] && data[i] > data[i + 1]) {
      peaks.push(i);
    }
  }
  return peaks;
}
