/** Traditional Chinese copy, kept separate so every Simplified row requires an explicit translation. */
export const zhTW = {
  controlsReversed: '操作反轉',
  gameLanguage: '遊戲文字語言', languageDescription: '選擇此遊戲內文字所使用的語言。',
  adLoading: '正在載入廣告…', adIncomplete: '廣告未完成',
  adRetryHint: '未發放獎勵。可以重試或返回遊戲。', adAppOnly: '廣告可在 iOS App 中觀看。',
  removeAdsDescription: '一次購買，永久移除強制廣告。',
  play: '開始遊戲', levelSelect: '選擇關卡', title: '霓虹搗蛋鬼', tagline: '這裡沒有公平可言。',
  level: '關卡', locked: '未解鎖', deaths: '死亡', best: '最佳', more: '更多關卡即將推出！',
  startHint: '按任意鍵或點擊螢幕開始', resumeHint: '按任意鍵或點擊螢幕繼續',
  controls: '方向鍵 / WASD 移動 － 上 / W / 空白鍵 跳躍 － R 重來 － Esc 暫停',
  paused: '已暫停', resume: '繼續', restart: '重新開始', menu: '選單', next: '下一關', replay: '再玩一次',
  complete: '通關！', time: '用時', retry: '重試', skipAd: '跳過關卡', peekAd: '顯示陷阱',
  clipSave: '儲存／分享片段', clipDone: '已儲存！', clipFail: '無法儲存片段',
  shareText: '我在《霓虹搗蛋鬼》的「{lv}」裡死了{n}次。你能通關嗎？',
  tauntSpike: '好痛！', tauntSaw: '被鋸成兩半！', tauntCrush: '下次記得抬頭。', tauntVoid: '墜入虛空。', tauntFake: '那扇門是騙人的！',
  chapter1: '地板的背叛', chapter2: '尖刺與天花板', chapter3: '出口的叛亂', chapter4: '認知失調與終章',
  tombLeft: '你留下了一塊墓碑。', tombs: '墓碑',
  shareTextTomb: '我在《霓虹搗蛋鬼》的「{lv}」裡死了{n}次，留下了{k}塊墓碑。你能通關嗎？',
  theEnd: '結束了？', tough: '有點難吧？', rotate: '請橫向使用裝置', sound: '聲音', on: '開', off: '關',
  shopPrivacy: '商店與隱私', removeAds: '移除強制廣告', restorePurchases: '回復購買項目', adsRemoved: '已移除強制廣告',
  optionalAdsRemain: '保留自選獎勵廣告。', privacySettings: '隱私設定', analyticsOption: '遊戲分析',
  analyticsDescription: '選填：向 Google Analytics 分享遊戲事件。', adsPrivacy: '廣告隱私選項', privacyPolicy: '隱私權政策',
  terms: '使用條款', support: '客戶支援', back: '返回', storeBusy: '請稍候…', purchaseCancelled: '已取消購買。',
  purchasePending: '等待購買核准。', noPurchase: '此帳號沒有購買紀錄。', storeUnavailable: '目前無法使用，請稍後再試。',
  settings: '設定', language: '語言', vibration: '震動', apply: '套用', close: '關閉', loading: '載入中',
} as const;

export const traditionalLevels = [
  '輕鬆散步', '等一等', '骨牌', '回頭？', '信任危機', '小心腳下', '天要塌了', '狙擊手', '安全區？',
  '天花板陷阱', '回來！', '假門', '穿牆術', '偷梁換柱', '追逐', '頭疼', '左即是右', '隱形樓梯', '恐慌室', '真正的出口',
] as const;
