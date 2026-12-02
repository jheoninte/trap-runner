import type { Lang } from './levels';
import { save, persist } from './save';

const D = {
  title: { en: 'NEON TRICKSTER', ko: '네온 트릭스터', ja: 'ネオン・トリックスター' },
  tagline: { en: 'Nothing here plays fair.', ko: '여기엔 공정한 건 없다.', ja: 'ここに公平なものはない。' },
  level: { en: 'Level', ko: '레벨', ja: 'レベル' },
  locked: { en: 'Locked', ko: '잠김', ja: 'ロック' },
  deaths: { en: 'Deaths', ko: '죽은 횟수', ja: 'ミス' },
  best: { en: 'Best', ko: '최고', ja: 'ベスト' },
  more: { en: 'More levels coming soon!', ko: '더 많은 레벨이 곧 찾아옵니다!', ja: 'さらなるレベルが近日登場！' },
  startHint: { en: 'Press any key or tap to start', ko: '아무 키나 누르거나 터치해서 시작', ja: 'キーを押すかタップで開始' },
  resumeHint: { en: 'Press any key or tap to continue', ko: '아무 키나 누르거나 터치해서 계속', ja: 'キーを押すかタップで続行' },
  controls: { en: 'Arrows / WASD to move  -  Up / W / Space to jump  -  Esc to pause', ko: '방향키 / WASD 이동  -  위 / W / 스페이스 점프  -  Esc 일시정지', ja: '矢印 / WASD で移動  -  上 / W / スペースでジャンプ  -  Esc で一時停止' },
  paused: { en: 'PAUSED', ko: '일시정지', ja: '一時停止' },
  resume: { en: 'Resume', ko: '계속하기', ja: '再開' },
  restart: { en: 'Restart level', ko: '다시 시작', ja: 'やり直す' },
  menu: { en: 'Menu', ko: '메뉴', ja: 'メニュー' },
  next: { en: 'Next level', ko: '다음 레벨', ja: '次のレベル' },
  replay: { en: 'Replay', ko: '다시 하기', ja: 'もう一度' },
  complete: { en: 'LEVEL CLEAR!', ko: '레벨 클리어!', ja: 'ステージクリア！' },
  time: { en: 'Time', ko: '시간', ja: 'タイム' },
  retry: { en: 'Retry', ko: '다시 도전', ja: 'リトライ' },
  skipAd: { en: 'Skip level (watch ad)', ko: '레벨 건너뛰기 (광고 시청)', ja: 'スキップ（広告視聴）' },
  tough: { en: 'Tough one, huh?', ko: '꽤 어렵죠?', ja: '手強いでしょ？' },
  rotate: { en: 'Rotate your device', ko: '화면을 가로로 돌려주세요', ja: '画面を横向きにしてください' },
  sound: { en: 'Sound', ko: '사운드', ja: 'サウンド' },
  on: { en: 'ON', ko: '켜짐', ja: 'ON' },
  off: { en: 'OFF', ko: '꺼짐', ja: 'OFF' },
} as const;

export type Key = keyof typeof D;

function detect(): Lang {
  const n = (navigator.language || 'en').toLowerCase();
  if (n.startsWith('ko')) return 'ko';
  if (n.startsWith('ja')) return 'ja';
  return 'en';
}

export let lang: Lang = save.lang ?? detect();

export function t(k: Key): string { return D[k][lang]; }

export function cycleLang(): Lang {
  const order: Lang[] = ['en', 'ko', 'ja'];
  lang = order[(order.indexOf(lang) + 1) % order.length];
  save.lang = lang;
  persist();
  return lang;
}

export const FONT = "'Trebuchet MS','Segoe UI','Noto Sans KR','Malgun Gothic','Hiragino Sans','Yu Gothic',sans-serif";
