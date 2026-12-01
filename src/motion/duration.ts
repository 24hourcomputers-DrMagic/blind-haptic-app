/** Animations must yield completely when the user asks for reduced motion. */
export function motionDuration(reduceMotion: boolean, ms: number): number {
  return reduceMotion ? 0 : ms;
}
