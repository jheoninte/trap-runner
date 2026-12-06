import { save } from './save';

export function sceneryMotionEnabled(reducedMotion: boolean): boolean {
  return !reducedMotion && save.sceneryMotion !== false;
}
