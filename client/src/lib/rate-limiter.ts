export async function fetchWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  maxConcurrent = 5,
  delayMs = 100,
  onProgress?: (completed: number, total: number) => void
): Promise<(T | null)[]> {
  const results: (T | null)[] = new Array(tasks.length).fill(null);
  let completedCount = 0;

  const chunks: { task: () => Promise<T>; index: number }[][] = [];
  for (let i = 0; i < tasks.length; i += maxConcurrent) {
    chunks.push(
      tasks.slice(i, i + maxConcurrent).map((task, j) => ({
        task,
        index: i + j,
      }))
    );
  }

  for (const chunk of chunks) {
    const chunkResults = await Promise.allSettled(
      chunk.map((item) => item.task())
    );

    chunkResults.forEach((result, j) => {
      const originalIndex = chunk[j].index;
      if (result.status === "fulfilled") {
        results[originalIndex] = result.value;
      }
      completedCount++;
      onProgress?.(completedCount, tasks.length);
    });

    if (delayMs > 0 && chunks.indexOf(chunk) < chunks.length - 1) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  return results;
}
