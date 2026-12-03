import { LANGS, langFromTag, type Lang } from './langs';
import { save, persist } from './save';
import { zhTW } from './zhTW';
import { fontStack } from './typography';
import { extra, type ExtraLang } from './locales/extra';

type Row = Record<Exclude<Lang, ExtraLang>, string>;

// Order inside each row: en, fr, it, de, es, tr, pt, ru, zh, ja, ko
const row = (en: string, fr: string, it: string, de: string, es: string, tr: string, pt: string, ru: string, zh: string, ja: string, ko: string): Row =>
  ({ en, fr, it, de, es, tr, pt, ru, zh, 'zh-TW': zh, ja, ko });

const D = {
  adLoading: row('Loading ad…', 'Chargement de la pub…', 'Caricamento annuncio…', 'Werbung wird geladen…', 'Cargando anuncio…', 'Reklam yükleniyor…', 'Carregando anúncio…', 'Загрузка рекламы…', '正在加载广告…', '広告を読み込み中…', '광고를 불러오는 중…'),
  adIncomplete: row('Ad not completed', 'Pub non terminée', 'Annuncio non completato', 'Werbung nicht abgeschlossen', 'Anuncio no completado', 'Reklam tamamlanmadı', 'Anúncio não concluído', 'Реклама не завершена', '广告未完成', '広告が完了しませんでした', '광고를 완료하지 못했어요'),
  adRetryHint: row('No reward was applied. You can try again or return to the game.', 'Aucune récompense accordée. Réessaie ou retourne au jeu.', 'Nessuna ricompensa applicata. Riprova o torna al gioco.', 'Keine Belohnung erhalten. Erneut versuchen oder zum Spiel zurückkehren.', 'No se aplicó ninguna recompensa. Reintenta o vuelve al juego.', 'Ödül uygulanmadı. Tekrar dene veya oyuna dön.', 'Nenhuma recompensa aplicada. Tente de novo ou volte ao jogo.', 'Награда не выдана. Повторите попытку или вернитесь в игру.', '未发放奖励。可以重试或返回游戏。', '報酬は適用されていません。再試行するかゲームに戻れます。', '보상은 적용되지 않았어요. 다시 시도하거나 게임으로 돌아갈 수 있습니다.'),
  adAppOnly: row('Ads are available in the iOS app.', 'Les pubs sont disponibles dans l’app iOS.', 'Gli annunci sono disponibili nell’app iOS.', 'Werbung ist in der iOS-App verfügbar.', 'Los anuncios están disponibles en la app de iOS.', 'Reklamlar iOS uygulamasında kullanılabilir.', 'Anúncios disponíveis no app iOS.', 'Реклама доступна в приложении iOS.', '广告可在 iOS 应用中观看。', '広告はiOSアプリで利用できます。', '광고는 iOS 앱에서 이용할 수 있습니다.'),
  removeAdsDescription: row('One purchase removes forced ads permanently.', 'Un achat supprime définitivement les publicités imposées.', 'Un acquisto rimuove per sempre gli annunci obbligatori.', 'Ein Kauf entfernt erzwungene Werbung dauerhaft.', 'Una compra elimina para siempre los anuncios obligatorios.', 'Tek satın alımla zorunlu reklamları kalıcı olarak kaldırın.', 'Uma compra remove os anúncios obrigatórios para sempre.', 'Одна покупка навсегда отключает обязательную рекламу.', '一次购买，永久移除强制广告。', '一度の購入で強制広告を永久に削除します。', '한 번 구매하면 강제 광고가 영구적으로 제거됩니다.'),
  settings: row('Settings', 'Réglages', 'Impostazioni', 'Einstellungen', 'Ajustes', 'Ayarlar', 'Configurações', 'Настройки', '设置', '設定', '설정'),
  language: row('Language', 'Langue', 'Lingua', 'Sprache', 'Idioma', 'Dil', 'Idioma', 'Язык', '语言', '言語', '언어'),
  controlsReversed: row('CONTROLS REVERSED', 'COMMANDES INVERSÉES', 'COMANDI INVERTITI', 'STEUERUNG UMGEKEHRT', 'CONTROLES INVERTIDOS', 'KONTROLLER TERS', 'CONTROLES INVERTIDOS', 'УПРАВЛЕНИЕ НАОБОРОТ', '操作反转', '操作反転', '조작 반전'),
  gameLanguage: row('In-game text language', 'Langue des textes du jeu', 'Lingua dei testi di gioco', 'Sprache der Spieltexte', 'Idioma del texto del juego', 'Oyun metni dili', 'Idioma dos textos do jogo', 'Язык текста в игре', '游戏文字语言', 'ゲーム内テキストの言語', '인게임 텍스트 언어'),
  languageDescription: row('Choose the language used for text in this game.', 'Choisis la langue des textes de ce jeu.', 'Scegli la lingua dei testi di questo gioco.', 'Wähle die Sprache für die Texte in diesem Spiel.', 'Elige el idioma de los textos del juego.', 'Bu oyundaki metinlerin dilini seç.', 'Escolha o idioma dos textos deste jogo.', 'Выберите язык текста в этой игре.', '选择游戏内文字使用的语言。', 'このゲーム内で表示するテキストの言語を選択します。', '이 게임에서 표시되는 인게임 텍스트의 언어입니다.'),
  vibration: row('Vibration', 'Vibration', 'Vibrazione', 'Vibration', 'Vibración', 'Titreşim', 'Vibração', 'Вибрация', '振动', '振動', '진동'),
  apply: row('Apply', 'Appliquer', 'Applica', 'Anwenden', 'Aplicar', 'Uygula', 'Aplicar', 'Применить', '应用', '適用', '적용'),
  close: row('Close', 'Fermer', 'Chiudi', 'Schließen', 'Cerrar', 'Kapat', 'Fechar', 'Закрыть', '关闭', '閉じる', '닫기'),
  loading: row('Loading', 'Chargement', 'Caricamento', 'Laden', 'Cargando', 'Yükleniyor', 'Carregando', 'Загрузка', '加载中', 'ロード中', '불러오는 중'),
  play: row('PLAY', 'JOUER', 'GIOCA', 'SPIELEN', 'JUGAR', 'OYNA', 'JOGAR', 'ИГРАТЬ', '开始游戏', 'ゲーム開始', '게임 시작'),
  levelSelect: row('Level select', 'Choix du niveau', 'Scegli livello', 'Levelauswahl', 'Elegir nivel', 'Bölüm seç', 'Selecionar fase', 'Выбор уровня', '选择关卡', 'ステージ選択', '레벨 선택'),
  title: row('NEON TRICKSTER', 'NEON TRICKSTER', 'NEON TRICKSTER', 'NEON TRICKSTER', 'NEON TRICKSTER', 'NEON TRICKSTER', 'NEON TRICKSTER', 'НЕОН ТРИКСТЕР', '霓虹捣蛋鬼', 'ネオン・トリックスター', '네온 트릭스터'),
  tagline: row('Nothing here plays fair.', "Rien ici n'est équitable.", 'Qui niente è giusto.', 'Hier spielt nichts fair.', 'Aquí nada es justo.', 'Burada hiçbir şey adil değil.', 'Nada aqui é justo.', 'Здесь всё нечестно.', '这里没有公平可言。', 'ここに公平なものはない。', '여기엔 공정한 건 없다.'),
  level: row('Level', 'Niveau', 'Livello', 'Level', 'Nivel', 'Seviye', 'Fase', 'Уровень', '关卡', 'レベル', '레벨'),
  locked: row('Locked', 'Verrouillé', 'Bloccato', 'Gesperrt', 'Bloqueado', 'Kilitli', 'Bloqueada', 'Закрыто', '未解锁', 'ロック', '잠김'),
  deaths: row('Deaths', 'Morts', 'Morti', 'Tode', 'Muertes', 'Ölüm', 'Mortes', 'Смерти', '死亡', 'ミス', '죽은 횟수'),
  best: row('Best', 'Meilleur', 'Migliore', 'Beste', 'Mejor', 'En iyi', 'Melhor', 'Рекорд', '最佳', 'ベスト', '최고'),
  more: row('More levels coming soon!', "D'autres niveaux arrivent bientôt !", 'Altri livelli in arrivo!', 'Weitere Level folgen bald!', '¡Pronto habrá más niveles!', 'Daha fazla seviye yakında!', 'Mais fases em breve!', 'Скоро новые уровни!', '更多关卡即将推出！', 'さらなるレベルが近日登場！', '더 많은 레벨이 곧 찾아옵니다!'),
  startHint: row('Press any key or tap to start', "Appuie sur une touche ou touche l'écran", 'Premi un tasto o tocca per iniziare', 'Taste drücken oder tippen zum Starten', 'Pulsa una tecla o toca para empezar', 'Başlamak için bir tuşa bas veya dokun', 'Pressione uma tecla ou toque para começar', 'Нажми любую клавишу или коснись экрана', '按任意键或点击屏幕开始', 'キーを押すかタップで開始', '아무 키나 누르거나 터치해서 시작'),
  resumeHint: row('Press any key or tap to continue', "Appuie sur une touche ou touche l'écran pour continuer", 'Premi un tasto o tocca per continuare', 'Taste drücken oder tippen zum Fortsetzen', 'Pulsa una tecla o toca para continuar', 'Devam etmek için bir tuşa bas veya dokun', 'Pressione uma tecla ou toque para continuar', 'Нажми любую клавишу или коснись, чтобы продолжить', '按任意键或点击屏幕继续', 'キーを押すかタップで続行', '아무 키나 누르거나 터치해서 계속'),
  controls: row(
    'Arrows / WASD to move  -  Up / W / Space to jump  -  R to restart  -  Esc to pause',
    'Flèches / WASD : bouger  -  Haut / W / Espace : sauter  -  R : recommencer  -  Échap : pause',
    'Frecce / WASD per muoversi  -  Su / W / Spazio per saltare  -  R per ricominciare  -  Esc per la pausa',
    'Pfeile / WASD: bewegen  -  Hoch / W / Leertaste: springen  -  R: neu starten  -  Esc: Pause',
    'Flechas / WASD para moverte  -  Arriba / W / Espacio para saltar  -  R para reiniciar  -  Esc para pausar',
    'Oklar / WASD hareket  -  Yukarı / W / Boşluk zıpla  -  R yeniden başlat  -  Esc duraklat',
    'Setas / WASD para mover  -  Cima / W / Espaço para pular  -  R para reiniciar  -  Esc para pausar',
    'Стрелки / WASD — движение  -  Вверх / W / Пробел — прыжок  -  R — рестарт  -  Esc — пауза',
    '方向键 / WASD 移动  -  上 / W / 空格 跳跃  -  R 重来  -  Esc 暂停',
    '矢印 / WASD で移動  -  上 / W / スペースでジャンプ  -  R でリスタート  -  Esc で一時停止',
    '방향키 / WASD 이동  -  위 / W / 스페이스 점프  -  R 재시작  -  Esc 일시정지',
  ),
  paused: row('PAUSED', 'PAUSE', 'PAUSA', 'PAUSE', 'PAUSA', 'DURAKLATILDI', 'PAUSADO', 'ПАУЗА', '已暂停', '一時停止', '일시정지'),
  resume: row('Resume', 'Reprendre', 'Riprendi', 'Weiter', 'Continuar', 'Devam', 'Continuar', 'Продолжить', '继续', '再開', '계속하기'),
  restart: row('Restart level', 'Recommencer', 'Ricomincia', 'Neustart', 'Reiniciar', 'Yeniden başlat', 'Reiniciar', 'Заново', '重新开始', 'やり直す', '다시 시작'),
  menu: row('Menu', 'Menu', 'Menu', 'Menü', 'Menú', 'Menü', 'Menu', 'Меню', '菜单', 'メニュー', '메뉴'),
  next: row('Next level', 'Niveau suivant', 'Livello successivo', 'Nächstes Level', 'Siguiente nivel', 'Sonraki seviye', 'Próxima fase', 'Следующий уровень', '下一关', '次のレベル', '다음 레벨'),
  replay: row('Replay', 'Rejouer', 'Rigioca', 'Nochmal', 'Repetir', 'Tekrar oyna', 'Jogar de novo', 'Ещё раз', '再玩一次', 'もう一度', '다시 하기'),
  complete: row('LEVEL CLEAR!', 'NIVEAU TERMINÉ !', 'LIVELLO COMPLETATO!', 'LEVEL GESCHAFFT!', '¡NIVEL SUPERADO!', 'SEVİYE TAMAM!', 'FASE CONCLUÍDA!', 'УРОВЕНЬ ПРОЙДЕН!', '通关！', 'ステージクリア！', '레벨 클리어!'),
  time: row('Time', 'Temps', 'Tempo', 'Zeit', 'Tiempo', 'Süre', 'Tempo', 'Время', '用时', 'タイム', '시간'),
  retry: row('Retry', 'Réessayer', 'Riprova', 'Nochmal versuchen', 'Reintentar', 'Tekrar dene', 'Tentar de novo', 'Повторить', '重试', 'リトライ', '다시 도전'),
  skipAd: row('Skip level', 'Passer le niveau', 'Salta livello', 'Level überspringen', 'Saltar nivel', 'Seviyeyi atla', 'Pular fase', 'Пропустить уровень', '跳过关卡', 'スキップ', '레벨 건너뛰기'),
  peekAd: row('Reveal traps', 'Révéler les pièges', 'Mostra trappole', 'Fallen anzeigen', 'Mostrar trampas', 'Tuzakları göster', 'Revelar armadilhas', 'Показать ловушки', '显示陷阱', '罠を表示', '함정 미리보기'),
  clipSave: row('Save clip', 'Enregistrer le clip', 'Salva clip', 'Clip speichern', 'Guardar clip', 'Klibi kaydet', 'Salvar clipe', 'Сохранить клип', '保存片段', 'クリップを保存', '클립 저장 / 공유'),
  clipDone: row('Clip saved!', 'Clip enregistré !', 'Clip salvata!', 'Clip gespeichert!', '¡Clip guardado!', 'Klip kaydedildi!', 'Clipe salvo!', 'Клип сохранён!', '已保存！', '保存しました！', '클립 저장 완료!'),
  clipFail: row('Could not save the clip', "Impossible d'enregistrer le clip", 'Impossibile salvare la clip', 'Clip konnte nicht gespeichert werden', 'No se pudo guardar el clip', 'Klip kaydedilemedi', 'Não foi possível salvar o clipe', 'Не удалось сохранить клип', '无法保存片段', '保存できませんでした', '클립을 저장하지 못했어요'),
  shareText: row(
    'I died {n} times on "{lv}" in Neon Trickster. Can you beat it?',
    'Je suis mort {n} fois sur « {lv} » dans Neon Trickster. Tu peux le battre ?',
    'Sono morto {n} volte su "{lv}" in Neon Trickster. Ce la fai tu?',
    'Ich bin {n} Mal bei "{lv}" in Neon Trickster gestorben. Schaffst du es?',
    'Morí {n} veces en "{lv}" de Neon Trickster. ¿Puedes superarlo?',
    'Neon Trickster "{lv}" bölümünde {n} kez öldüm. Sen geçebilir misin?',
    'Morri {n} vezes em "{lv}" no Neon Trickster. Você consegue passar?',
    'Я умер {n} раз на уровне «{lv}» в Neon Trickster. Сможешь пройти?',
    '我在《霓虹捣蛋鬼》的"{lv}"里死了{n}次。你能通关吗？',
    'ネオン・トリックスター「{lv}」で{n}回死んだ。君はクリアできる？',
    '네온 트릭스터 "{lv}"에서 {n}번 죽었다. 너는 깰 수 있어?',
  ),
  tauntSpike: row('Ouch.', 'Aïe.', 'Ahia.', 'Autsch.', 'Ay.', 'Ah!', 'Ai.', 'Ай!', '好痛！', 'いたっ！', '아야!'),
  tauntSaw: row('Sliced.', 'Tranché.', 'Affettato.', 'Zersägt.', 'Rebanado.', 'Dilimlendin.', 'Fatiado.', 'Распилило!', '被锯成两半！', 'スパッ！', '썰렸다!'),
  tauntCrush: row('Look up next time.', 'Regarde en haut la prochaine fois.', 'La prossima volta guarda in alto.', 'Schau nächstes Mal nach oben.', 'La próxima vez mira arriba.', 'Bir dahaki sefere yukarı bak.', 'Da próxima vez, olhe para cima.', 'В следующий раз смотри вверх.', '下次记得抬头。', '上を見なきゃ！', '위를 봤어야지!'),
  tauntVoid: row('Into the void.', 'Dans le vide.', 'Nel vuoto.', 'Ab in die Leere.', 'Al vacío.', 'Boşluğa.', 'No vazio.', 'В пустоту.', '坠入虚空。', '奈落の底へ…', '허공으로...'),
  tauntFake: row('That door was a lie!', 'Cette porte était un mensonge !', 'Quella porta era una bugia!', 'Diese Tür war gelogen!', '¡Esa puerta era mentira!', 'O kapı yalandı!', 'Aquela porta era mentira!', 'Эта дверь — обман!', '那扇门是骗人的！', 'その扉は偽物だ！', '그 문은 가짜였어!'),
  chapter1: row('Betrayal of the Floor', 'La trahison du sol', 'Il tradimento del pavimento', 'Der Verrat des Bodens', 'La traición del suelo', 'Zeminin İhaneti', 'A Traição do Chão', 'Предательство пола', '地板的背叛', '床の裏切り', '바닥의 배신'),
  chapter2: row('Spikes & Ceilings', 'Pics et plafonds', 'Spine e soffitti', 'Stacheln & Decken', 'Pinchos y techos', 'Dikenler ve Tavanlar', 'Espinhos e Tetos', 'Шипы и потолки', '尖刺与天花板', 'トゲと天井', '가시와 천장'),
  chapter3: row('Exit Rebellion', 'La révolte des sorties', "La rivolta delle uscite", 'Rebellion der Ausgänge', 'La rebelión de las salidas', 'Çıkışların İsyanı', 'A Rebelião das Saídas', 'Бунт выходов', '出口的反叛', '出口の反乱', '출구의 반란'),
  chapter4: row('Dissonance & Finale', 'Dissonance et finale', 'Dissonanza e finale', 'Dissonanz & Finale', 'Disonancia y final', 'Çelişki ve Final', 'Dissonância e Final', 'Диссонанс и финал', '认知失调与终章', '認知不協和とフィナーレ', '인지 부조화 & 피날레'),
  tombLeft: row('You left a tombstone.', 'Tu laisses une pierre tombale.', 'Hai lasciato una lapide.', 'Du hinterlässt einen Grabstein.', 'Dejas una lápida.', 'Bir mezar taşı bıraktın.', 'Você deixou uma lápide.', 'Ты оставил надгробие.', '你留下了一块墓碑。', '墓石を残した。', '묘비가 남았다.'),
  tombs: row('Tombstones', 'Pierres tombales', 'Lapidi', 'Grabsteine', 'Lápidas', 'Mezar taşı', 'Lápides', 'Надгробия', '墓碑', '墓石', '묘비'),
  shareTextTomb: row(
    'I died {n} times on "{lv}" in Neon Trickster and left {k} tombstones. Can you beat it?',
    "Je suis mort {n} fois sur « {lv} » dans Neon Trickster et j'ai laissé {k} pierres tombales. Tu peux le battre ?",
    'Sono morto {n} volte su "{lv}" in Neon Trickster lasciando {k} lapidi. Ce la fai tu?',
    'Ich bin {n} Mal bei "{lv}" in Neon Trickster gestorben und habe {k} Grabsteine hinterlassen. Schaffst du es?',
    'Morí {n} veces en "{lv}" de Neon Trickster y dejé {k} lápidas. ¿Puedes superarlo?',
    'Neon Trickster "{lv}" bölümünde {n} kez öldüm ve {k} mezar taşı bıraktım. Sen geçebilir misin?',
    'Morri {n} vezes em "{lv}" no Neon Trickster e deixei {k} lápides. Você consegue passar?',
    'Я умер {n} раз на уровне «{lv}» в Neon Trickster и оставил {k} надгробий. Сможешь пройти?',
    '我在《霓虹捣蛋鬼》的"{lv}"里死了{n}次，留下了{k}块墓碑。你能通关吗？',
    'ネオン・トリックスター「{lv}」で{n}回死んで、墓石を{k}個残した。君はクリアできる？',
    '네온 트릭스터 "{lv}"에서 {n}번 죽고 묘비를 {k}개 남겼다. 너는 깰 수 있어?',
  ),
  theEnd: row('THE END?', 'FIN ?', 'FINE?', 'ENDE?', '¿FIN?', 'SON MU?', 'FIM?', 'КОНЕЦ?', '结束了？', 'THE END？', 'THE END?'),
  tough: row('Tough one, huh?', 'Pas facile, hein ?', 'Dura, eh?', 'Ganz schön knifflig, was?', 'Difícil, ¿eh?', 'Zor bir bölüm, değil mi?', 'Difícil, né?', 'Непросто, да?', '有点难吧？', '手強いでしょ？', '꽤 어렵죠?'),
  rotate: row('Rotate your device', 'Tourne ton appareil', 'Ruota il dispositivo', 'Gerät drehen', 'Gira tu dispositivo', 'Cihazını döndür', 'Gire o dispositivo', 'Поверни устройство', '请横屏使用设备', '画面を横向きにしてください', '화면을 가로로 돌려주세요'),
  sound: row('Sound', 'Son', 'Audio', 'Ton', 'Sonido', 'Ses', 'Som', 'Звук', '声音', 'サウンド', '사운드'),
  on: row('ON', 'ON', 'ON', 'AN', 'ON', 'AÇIK', 'ON', 'ВКЛ', '开', 'ON', '켜짐'),
  off: row('OFF', 'OFF', 'OFF', 'AUS', 'OFF', 'KAPALI', 'OFF', 'ВЫКЛ', '关', 'OFF', '꺼짐'),
  shopPrivacy: row("Store & privacy", "Boutique et confidentialité", "Negozio e privacy", "Shop & Datenschutz", "Tienda y privacidad", "Mağaza ve gizlilik", "Loja e privacidade", "Магазин и приватность", "商店与隐私", "ストアとプライバシー", "상점 및 개인정보"),
  removeAds: row("Remove forced ads", "Retirer les pubs forcées", "Rimuovi annunci forzati", "Zwangswerbung entfernen", "Quitar anuncios forzados", "Zorunlu reklamları kaldır", "Remover anúncios forçados", "Убрать обязательную рекламу", "移除强制广告", "強制広告を削除", "강제 광고 제거"),
  restorePurchases: row("Restore purchases", "Restaurer les achats", "Ripristina acquisti", "Käufe wiederherstellen", "Restaurar compras", "Satın alımları geri yükle", "Restaurar compras", "Восстановить покупки", "恢复购买", "購入を復元", "구매 복원"),
  adsRemoved: row("Forced ads removed", "Pubs forcées retirées", "Annunci forzati rimossi", "Zwangswerbung entfernt", "Anuncios forzados quitados", "Zorunlu reklamlar kaldırıldı", "Anúncios forçados removidos", "Обязательная реклама убрана", "已移除强制广告", "強制広告を削除しました", "강제 광고 제거 완료"),
  optionalAdsRemain: row("Optional rewarded ads remain.", "Les pubs récompensées restent.", "Restano gli annunci a premio.", "Optionale Belohnungswerbung bleibt.", "Se mantienen los anuncios con premio.", "İsteğe bağlı ödüllü reklamlar kalır.", "Anúncios opcionais com prêmio ficam.", "Реклама за награду остаётся.", "保留自选奖励广告。", "任意のリワード広告は残ります。", "선택형 보상 광고는 유지됩니다."),
  privacySettings: row("Privacy settings", "Confidentialité", "Impostazioni privacy", "Datenschutz", "Privacidad", "Gizlilik ayarları", "Privacidade", "Приватность", "隐私设置", "プライバシー設定", "개인정보 설정"),
  analyticsOption: row("Gameplay analytics", "Statistiques de jeu", "Statistiche di gioco", "Spielstatistik", "Estadísticas de juego", "Oyun analizi", "Estatísticas de jogo", "Аналитика игры", "游戏分析", "ゲーム分析", "게임 이용 분석"),
  analyticsDescription: row("Optional: share gameplay events with Google Analytics.", "Facultatif : événements de jeu à Google Analytics.", "Facoltativo: eventi di gioco a Google Analytics.", "Optional: Spielereignisse an Google Analytics.", "Opcional: eventos de juego a Google Analytics.", "İsteğe bağlı: Google Analytics ile oyun verisi.", "Opcional: eventos para o Google Analytics.", "Необязательно: события в Google Analytics.", "可选：向Google Analytics分享游戏事件。", "任意：プレイ情報をGoogle Analyticsに送信。", "선택: 플레이 기록을 Google Analytics에 전송합니다."),
  adsPrivacy: row("Ad privacy options", "Confidentialité des pubs", "Privacy degli annunci", "Werbedatenschutz", "Privacidad de anuncios", "Reklam gizliliği", "Privacidade dos anúncios", "Приватность рекламы", "广告隐私选项", "広告のプライバシー設定", "광고 개인정보 설정"),
  terms: row("Terms of use", "Conditions d’utilisation", "Termini di utilizzo", "Nutzungsbedingungen", "Términos de uso", "Kullanım koşulları", "Termos de uso", "Условия использования", "使用条款", "利用規約", "이용약관"),
  privacyPolicy: row("Privacy policy", "Politique de confidentialité", "Informativa privacy", "Datenschutzerklärung", "Política de privacidad", "Gizlilik politikası", "Política de privacidade", "Политика конфиденциальности", "隐私政策", "プライバシーポリシー", "개인정보처리방침"),
  support: row("Support", "Assistance", "Assistenza", "Hilfe", "Soporte", "Destek", "Suporte", "Поддержка", "客户支持", "サポート", "고객지원"),
  back: row("Back", "Retour", "Indietro", "Zurück", "Volver", "Geri", "Voltar", "Назад", "返回", "戻る", "돌아가기"),
  storeBusy: row("Please wait…", "Veuillez patienter…", "Attendi…", "Bitte warten…", "Espera…", "Lütfen bekleyin…", "Aguarde…", "Подождите…", "请稍候…", "お待ちください…", "잠시 기다려 주세요…"),
  purchaseCancelled: row("Purchase cancelled.", "Achat annulé.", "Acquisto annullato.", "Kauf abgebrochen.", "Compra cancelada.", "Satın alma iptal edildi.", "Compra cancelada.", "Покупка отменена.", "已取消购买。", "購入をキャンセルしました。", "구매를 취소했습니다."),
  purchasePending: row("Awaiting purchase approval.", "En attente de validation.", "In attesa di approvazione.", "Kauf wartet auf Genehmigung.", "Compra pendiente de aprobación.", "Satın alma onayı bekleniyor.", "Aguardando aprovação.", "Ожидание подтверждения.", "等待购买批准。", "購入の承認待ちです。", "구매 승인을 기다리고 있습니다."),
  noPurchase: row("No purchase found for this account.", "Aucun achat pour ce compte.", "Nessun acquisto per questo account.", "Kein Kauf für dieses Konto gefunden.", "No hay compras en esta cuenta.", "Bu hesapta satın alma bulunamadı.", "Nenhuma compra nesta conta.", "Покупки этого аккаунта не найдены.", "此账户没有购买记录。", "このアカウントの購入はありません。", "이 계정의 구매 내역이 없습니다."),
  storeUnavailable: row("Unavailable now. Please try again later.", "Indisponible. Réessayez plus tard.", "Non disponibile. Riprova più tardi.", "Nicht verfügbar. Später versuchen.", "No disponible. Inténtalo más tarde.", "Kullanılamıyor. Sonra tekrar deneyin.", "Indisponível. Tente mais tarde.", "Недоступно. Попробуйте позже.", "暂不可用，请稍后重试。", "利用できません。後でもう一度。", "지금은 이용할 수 없습니다. 나중에 다시 시도해 주세요."),
} as const;

export type Key = keyof typeof D;
export const TEXT_KEYS = Object.keys(D) as Key[];

export let lang: Lang = save.lang && (LANGS as readonly string[]).includes(save.lang) ? save.lang : langFromTag(navigator.language);

export function hydrateLanguage(): void {
  if (save.lang && (LANGS as readonly string[]).includes(save.lang)) lang = save.lang;
  syncTypography();
}

export function t(k: Key, language: Lang = lang): string {
  if (language in extra) return extra[language as ExtraLang][k];
  return language === 'zh-TW' ? zhTW[k] : D[k][language as Exclude<Lang, ExtraLang | 'zh-TW'>];
}

function syncTypography(): void {
  FONT = fontStack(lang);
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang === 'zh-TW' ? 'zh-Hant' : lang;
  document.documentElement.style.setProperty('--font-ui', FONT);
  document.documentElement.style.setProperty('--font-display', fontStack(lang, 'heading'));
  const rotate = document.getElementById('rotate-msg');
  if (rotate) rotate.textContent = t('rotate');
}

export function setLang(next: Lang): void {
  lang = next;
  save.lang = lang;
  syncTypography();
  persist();
}

export function cycleLang(): Lang {
  setLang(LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]);
  return lang;
}

export let FONT = fontStack(lang);
