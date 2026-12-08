export function readExactContentCount(
  label: string,
  count: number | null,
  error: { message: string } | null,
): number {
  if (error) throw new Error(`${label}: ${error.message}`);
  if (count === null) throw new Error(`${label}: the database did not return an exact count.`);
  return count;
}
