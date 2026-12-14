import type { Scene } from './types';
import { BASKET_SCENES } from './sc-basket';
import { FIELD_SCENES } from './sc-field';
import { GYM_SCENES } from './sc-gym';
import { NET_SCENES } from './sc-net';

/**
 * 계획서 id → 활동 장면.
 * 새 계획서에 장면을 붙이려면 종목에 맞는 파일(sc-*.ts)에 compose({...}) 로 장면을 만들고 id 로 등록한다.
 * 장면이 없는 계획서에서는 "활동 한눈에 보기"가 나타나지 않는다.
 */
export const SCENE_OF: Record<string, Scene> = {
  ...BASKET_SCENES,
  ...NET_SCENES,
  ...FIELD_SCENES,
  ...GYM_SCENES,
};
