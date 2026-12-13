/**
 * Cakupan berkas untuk gate coverage. Daftar yang sama dulu hidup di
 * `vitest.config.ts`: salinan registry DS (dites di repo DS) dan kode generated
 * dikecualikan.
 */
export const COVERAGE_EXCLUDE = [
  "src/generated/",
  "src/presentation/components/ui/",
  "src/presentation/components/patterns/",
  "src/presentation/hooks/use-toast.ts",
  "src/presentation/hooks/use-persisted-collapsed.ts",
  "src/presentation/lib/utils.ts",
];

export const dalamCakupan = (berkas: string): boolean =>
  berkas.startsWith("src/") &&
  /\.(ts|tsx)$/.test(berkas) &&
  !berkas.endsWith(".d.ts") &&
  !COVERAGE_EXCLUDE.some((e) => berkas.startsWith(e));
