import { registerPlugin } from '@capacitor/core';
import { isIOS } from './config';
import { save } from '../save';
import { achievementProgress } from '../gameCenter/achievements';
import { GameCenterService, type GameCenterPort } from '../gameCenter/service';

const native = registerPlugin<GameCenterPort>('NeonGameCenter');
export const gameCenter = new GameCenterService(isIOS, native, () => achievementProgress(save.bestDeaths, save.gameCenter ?? {}));
