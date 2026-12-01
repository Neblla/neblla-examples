// Bloques · módulos comunes de juego (contrato de plans/ajustes-ayuda-cierre.md): ajustes (M4), primera vez (M5),
// cierre de partida (M6), sonido y vibración (M10) y marcador y logros (M13). Es de esta app: cada app implementa el
// contrato a su manera, no hay código compartido. Los ganchos son atributos data-nb-* y dos claves de localStorage:
//   47ZPK.settings = { sonido, vibracion, tema, seenTutorial, at }   47ZPK.stats = { jugadas, ganadas, racha, historial[≤50], logros[] }
// Con Login, las dos van también en neblla.db.save() y gana lo más reciente.
(function () {
  'use strict';
  const APP = '47ZPK', KEY = APP + '.settings', SKEY = APP + '.stats';
  const DEF = { sonido: true, vibracion: true, tema: 'dark', seenTutorial: false };
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (_) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento: vale sin recordar */ } };
  const settings = () => ({ ...DEF, ...(read(KEY) || {}) });
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, attrs, html) => { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let neblla = null;

  // ── Textos (los 10 idiomas de la app; si falta uno, inglés y luego español) ─────────────────────────────────
  const L = {
    es: { settings: 'Ajustes', sound: 'Sonido', vibration: 'Vibración', theme: 'Tema', theme_dark: 'Oscuro', theme_light: 'Claro', theme_system: 'Según el dispositivo', tutorial_again: 'Ver el tutorial otra vez', reset: 'Restablecer', close: 'Cerrar', rules: 'Reglas', rules_1: 'Arrastra cada pieza al tablero de 8×8.', rules_2: 'Una fila o columna llena se borra y suma puntos; varias a la vez suman más.', rules_3: 'La partida acaba cuando ninguna pieza cabe. En el reto de hoy todos juegan las mismas piezas y solo hay un intento.', tut_1: 'Arrastra una pieza de abajo y suéltala en el tablero.', tut_2: 'Llena una fila o una columna entera y se borra.', tut_3: 'Cuando ninguna pieza quepa, se acaba. ¡Bate tu récord!', tut_next: 'Siguiente', tut_skip: 'Saltar', tut_play: '¡A jugar!', share: 'Compartir', share_text: 'He hecho {n} puntos en Bloques. ¿Los superas?', copied: 'Copiado al portapapeles', period_day: 'Hoy', period_all: 'Siempre', ranking_day: 'Ranking de hoy', ranking_all: 'Ranking de siempre', ach_new: 'Logro desbloqueado:', ach_primera_partida: 'Primera partida', ach_diez_partidas: '10 partidas jugadas', ach_racha_3: 'Racha de 3 días en el reto', ach_diez_lineas: '10 líneas en una partida', ach_mil_puntos: '1.000 puntos en una partida', ach_title: 'Logros' },
    en: { settings: 'Settings', sound: 'Sound', vibration: 'Vibration', theme: 'Theme', theme_dark: 'Dark', theme_light: 'Light', theme_system: 'Match device', tutorial_again: 'View the tutorial again', reset: 'Reset', close: 'Close', rules: 'Rules', rules_1: 'Drag each piece onto the 8×8 board.', rules_2: 'A full row or column clears and scores; several at once score more.', rules_3: 'The game ends when no piece fits. In today’s challenge everyone plays the same pieces and you get one try.', tut_1: 'Drag a piece from the bottom and drop it on the board.', tut_2: 'Fill a whole row or column and it clears.', tut_3: 'When no piece fits, it’s over. Beat your record!', tut_next: 'Next', tut_skip: 'Skip', tut_play: 'Let’s play!', share: 'Share', share_text: 'I scored {n} points in Blocks. Can you beat that?', copied: 'Copied to the clipboard', period_day: 'Today', period_all: 'All time', ranking_day: 'Today’s ranking', ranking_all: 'All-time ranking', ach_new: 'Achievement unlocked:', ach_primera_partida: 'First game', ach_diez_partidas: '10 games played', ach_racha_3: '3-day streak in the challenge', ach_diez_lineas: '10 lines in one game', ach_mil_puntos: '1,000 points in one game', ach_title: 'Achievements' },
    fr: { settings: 'Réglages', sound: 'Son', vibration: 'Vibration', theme: 'Thème', theme_dark: 'Sombre', theme_light: 'Clair', theme_system: 'Selon l’appareil', tutorial_again: 'Revoir le tutoriel', reset: 'Réinitialiser', close: 'Fermer', rules: 'Règles', rules_1: 'Fais glisser chaque pièce sur le plateau 8×8.', rules_2: 'Une ligne ou colonne pleine disparaît et rapporte des points ; plusieurs d’un coup en rapportent plus.', rules_3: 'La partie se termine quand aucune pièce ne rentre. Dans le défi du jour, tout le monde joue les mêmes pièces et n’a qu’un essai.', tut_1: 'Fais glisser une pièce du bas et dépose-la sur le plateau.', tut_2: 'Remplis une ligne ou une colonne entière et elle disparaît.', tut_3: 'Quand aucune pièce ne rentre, c’est fini. Bats ton record !', tut_next: 'Suivant', tut_skip: 'Passer', tut_play: 'On joue !', share: 'Partager', share_text: 'J’ai fait {n} points sur Blocs. Tu fais mieux ?', copied: 'Copié dans le presse-papiers', period_day: 'Aujourd’hui', period_all: 'Depuis toujours', ranking_day: 'Classement du jour', ranking_all: 'Classement général', ach_new: 'Succès débloqué :', ach_primera_partida: 'Première partie', ach_diez_partidas: '10 parties jouées', ach_racha_3: 'Série de 3 jours au défi', ach_diez_lineas: '10 lignes en une partie', ach_mil_puntos: '1 000 points en une partie', ach_title: 'Succès' },
    de: { settings: 'Einstellungen', sound: 'Ton', vibration: 'Vibration', theme: 'Design', theme_dark: 'Dunkel', theme_light: 'Hell', theme_system: 'Wie das Gerät', tutorial_again: 'Tutorial noch einmal ansehen', reset: 'Zurücksetzen', close: 'Schließen', rules: 'Regeln', rules_1: 'Zieh jedes Teil auf das 8×8-Brett.', rules_2: 'Eine volle Reihe oder Spalte verschwindet und gibt Punkte; mehrere auf einmal geben mehr.', rules_3: 'Das Spiel endet, wenn kein Teil mehr passt. In der heutigen Herausforderung spielen alle dieselben Teile und haben einen Versuch.', tut_1: 'Zieh ein Teil von unten und lass es auf dem Brett los.', tut_2: 'Fülle eine ganze Reihe oder Spalte, dann verschwindet sie.', tut_3: 'Wenn kein Teil mehr passt, ist Schluss. Knack deinen Rekord!', tut_next: 'Weiter', tut_skip: 'Überspringen', tut_play: 'Los geht’s!', share: 'Teilen', share_text: 'Ich habe {n} Punkte in Blöcke geschafft. Schlägst du das?', copied: 'In die Zwischenablage kopiert', period_day: 'Heute', period_all: 'Immer', ranking_day: 'Rangliste von heute', ranking_all: 'Rangliste aller Zeiten', ach_new: 'Erfolg freigeschaltet:', ach_primera_partida: 'Erstes Spiel', ach_diez_partidas: '10 Spiele gespielt', ach_racha_3: '3 Tage in Folge bei der Herausforderung', ach_diez_lineas: '10 Linien in einem Spiel', ach_mil_puntos: '1.000 Punkte in einem Spiel', ach_title: 'Erfolge' },
    it: { settings: 'Impostazioni', sound: 'Suono', vibration: 'Vibrazione', theme: 'Tema', theme_dark: 'Scuro', theme_light: 'Chiaro', theme_system: 'Come il dispositivo', tutorial_again: 'Rivedi il tutorial', reset: 'Ripristina', close: 'Chiudi', rules: 'Regole', rules_1: 'Trascina ogni pezzo sulla griglia 8×8.', rules_2: 'Una riga o colonna piena sparisce e dà punti; più insieme ne danno di più.', rules_3: 'La partita finisce quando nessun pezzo entra. Nella sfida di oggi tutti giocano gli stessi pezzi e c’è un solo tentativo.', tut_1: 'Trascina un pezzo dal basso e lascialo sulla griglia.', tut_2: 'Riempi un’intera riga o colonna e sparisce.', tut_3: 'Quando nessun pezzo entra, è finita. Batti il tuo record!', tut_next: 'Avanti', tut_skip: 'Salta', tut_play: 'Si gioca!', share: 'Condividi', share_text: 'Ho fatto {n} punti a Blocchi. Riesci a battermi?', copied: 'Copiato negli appunti', period_day: 'Oggi', period_all: 'Sempre', ranking_day: 'Classifica di oggi', ranking_all: 'Classifica di sempre', ach_new: 'Obiettivo sbloccato:', ach_primera_partida: 'Prima partita', ach_diez_partidas: '10 partite giocate', ach_racha_3: 'Serie di 3 giorni nella sfida', ach_diez_lineas: '10 linee in una partita', ach_mil_puntos: '1.000 punti in una partita', ach_title: 'Obiettivi' },
    pt: { settings: 'Ajustes', sound: 'Som', vibration: 'Vibração', theme: 'Tema', theme_dark: 'Escuro', theme_light: 'Claro', theme_system: 'Igual ao dispositivo', tutorial_again: 'Ver o tutorial de novo', reset: 'Restaurar', close: 'Fechar', rules: 'Regras', rules_1: 'Arraste cada peça para o tabuleiro 8×8.', rules_2: 'Uma linha ou coluna cheia some e dá pontos; várias de uma vez dão mais.', rules_3: 'A partida termina quando nenhuma peça cabe. No desafio de hoje todo mundo joga as mesmas peças e só tem uma tentativa.', tut_1: 'Arraste uma peça de baixo e solte no tabuleiro.', tut_2: 'Complete uma linha ou coluna inteira e ela some.', tut_3: 'Quando nenhuma peça couber, acabou. Bata seu recorde!', tut_next: 'Próximo', tut_skip: 'Pular', tut_play: 'Vamos jogar!', share: 'Compartilhar', share_text: 'Fiz {n} pontos em Blocos. Você consegue mais?', copied: 'Copiado para a área de transferência', period_day: 'Hoje', period_all: 'Sempre', ranking_day: 'Ranking de hoje', ranking_all: 'Ranking de sempre', ach_new: 'Conquista desbloqueada:', ach_primera_partida: 'Primeira partida', ach_diez_partidas: '10 partidas jogadas', ach_racha_3: 'Sequência de 3 dias no desafio', ach_diez_lineas: '10 linhas em uma partida', ach_mil_puntos: '1.000 pontos em uma partida', ach_title: 'Conquistas' },
    ja: { settings: '設定', sound: 'サウンド', vibration: 'バイブレーション', theme: 'テーマ', theme_dark: 'ダーク', theme_light: 'ライト', theme_system: '端末に合わせる', tutorial_again: 'チュートリアルをもう一度見る', reset: 'リセット', close: '閉じる', rules: 'ルール', rules_1: 'ピースを8×8の盤面にドラッグします。', rules_2: '行や列がそろうと消えて得点になります。同時に消すほど高得点です。', rules_3: 'どのピースも置けなくなったら終了です。今日のチャレンジは全員が同じピースで、挑戦は1回だけです。', tut_1: '下のピースをドラッグして、盤面に置こう。', tut_2: '行や列をまるごと埋めると消えます。', tut_3: '置ける場所がなくなると終了。ハイスコアを目指そう！', tut_next: '次へ', tut_skip: 'スキップ', tut_play: 'はじめる！', share: 'シェア', share_text: 'ブロックで{n}点でした。超えられる？', copied: 'クリップボードにコピーしました', period_day: '今日', period_all: '通算', ranking_day: '今日のランキング', ranking_all: '通算ランキング', ach_new: '実績を解除：', ach_primera_partida: 'はじめてのプレイ', ach_diez_partidas: '10回プレイ', ach_racha_3: 'チャレンジ3日連続', ach_diez_lineas: '1回のプレイで10ライン', ach_mil_puntos: '1回のプレイで1,000点', ach_title: '実績' },
    ko: { settings: '설정', sound: '소리', vibration: '진동', theme: '테마', theme_dark: '어둡게', theme_light: '밝게', theme_system: '기기 설정에 맞춤', tutorial_again: '튜토리얼 다시 보기', reset: '초기화', close: '닫기', rules: '규칙', rules_1: '블록을 8×8 판으로 끌어다 놓으세요.', rules_2: '가로줄이나 세로줄이 가득 차면 사라지고 점수를 얻어요. 한꺼번에 많이 지울수록 점수가 커져요.', rules_3: '어떤 블록도 놓을 수 없으면 게임이 끝나요. 오늘의 챌린지는 모두 같은 블록으로, 한 번만 도전할 수 있어요.', tut_1: '아래의 블록을 끌어서 판 위에 놓으세요.', tut_2: '가로줄이나 세로줄을 가득 채우면 사라져요.', tut_3: '놓을 곳이 없으면 끝나요. 최고 기록에 도전하세요!', tut_next: '다음', tut_skip: '건너뛰기', tut_play: '시작하기!', share: '공유', share_text: '블록에서 {n}점을 얻었어요. 넘어설 수 있나요?', copied: '클립보드에 복사했어요', period_day: '오늘', period_all: '전체', ranking_day: '오늘의 순위', ranking_all: '전체 순위', ach_new: '업적 달성:', ach_primera_partida: '첫 게임', ach_diez_partidas: '게임 10판', ach_racha_3: '챌린지 3일 연속', ach_diez_lineas: '한 판에서 10줄', ach_mil_puntos: '한 판에서 1,000점', ach_title: '업적' },
    zh: { settings: '设置', sound: '声音', vibration: '振动', theme: '主题', theme_dark: '深色', theme_light: '浅色', theme_system: '跟随设备', tutorial_again: '再看一遍教程', reset: '恢复默认', close: '关闭', rules: '规则', rules_1: '把每个方块拖到 8×8 的棋盘上。', rules_2: '填满一行或一列就会消除并得分；一次消除越多，得分越高。', rules_3: '没有方块能放下时游戏结束。今日挑战里大家用同样的方块，只有一次机会。', tut_1: '把下面的方块拖到棋盘上放下。', tut_2: '填满整行或整列，它就会消除。', tut_3: '没有方块能放下时就结束了。来刷新你的纪录吧！', tut_next: '下一步', tut_skip: '跳过', tut_play: '开始玩！', share: '分享', share_text: '我在方块里得了 {n} 分，你能超过吗？', copied: '已复制到剪贴板', period_day: '今天', period_all: '总榜', ranking_day: '今日排行榜', ranking_all: '总排行榜', ach_new: '解锁成就：', ach_primera_partida: '第一局', ach_diez_partidas: '玩了 10 局', ach_racha_3: '挑战连续 3 天', ach_diez_lineas: '一局消除 10 行', ach_mil_puntos: '一局 1,000 分', ach_title: '成就' },
    ar: { settings: 'الإعدادات', sound: 'الصوت', vibration: 'الاهتزاز', theme: 'المظهر', theme_dark: 'داكن', theme_light: 'فاتح', theme_system: 'حسب الجهاز', tutorial_again: 'عرض الشرح مرة أخرى', reset: 'إعادة الضبط', close: 'إغلاق', rules: 'القواعد', rules_1: 'اسحب كل قطعة إلى لوحة 8×8.', rules_2: 'الصف أو العمود الممتلئ يُمسح ويمنحك نقاطًا؛ ومسح عدة صفوف معًا يمنح نقاطًا أكثر.', rules_3: 'تنتهي الجولة عندما لا تتسع أي قطعة. في تحدي اليوم يلعب الجميع بالقطع نفسها ولديك محاولة واحدة.', tut_1: 'اسحب قطعة من الأسفل وأفلتها على اللوحة.', tut_2: 'املأ صفًا أو عمودًا كاملًا فيُمسح.', tut_3: 'عندما لا تتسع أي قطعة تنتهي الجولة. حطّم رقمك القياسي!', tut_next: 'التالي', tut_skip: 'تخطّي', tut_play: 'هيا نلعب!', share: 'مشاركة', share_text: 'حصلت على {n} نقطة في مكعبات. هل تتفوق عليّ؟', copied: 'تم النسخ إلى الحافظة', period_day: 'اليوم', period_all: 'دائمًا', ranking_day: 'ترتيب اليوم', ranking_all: 'الترتيب العام', ach_new: 'إنجاز جديد:', ach_primera_partida: 'الجولة الأولى', ach_diez_partidas: 'لعبت 10 جولات', ach_racha_3: '3 أيام متتالية في التحدي', ach_diez_lineas: '10 خطوط في جولة واحدة', ach_mil_puntos: '1000 نقطة في جولة واحدة', ach_title: 'الإنجازات' },
  };
  const lang = () => { const l = (window.nebllaLang && window.nebllaLang.lang) || (navigator.language || 'es'); const c = String(l).slice(0, 2).toLowerCase(); return L[c] ? c : 'en'; };
  const tx = (k, v) => { let s = (L[lang()] || {})[k] ?? L.en[k] ?? L.es[k] ?? k; for (const n in v || {}) s = s.split('{' + n + '}').join(v[n]); return s; };
  const fmt = (n) => Number(n || 0).toLocaleString(lang());

  // ── M4: ajustes ───────────────────────────────────────────────────────────────────────────────────────────
  function applyTheme() {
    const t = settings().tema;
    const r = document.documentElement;
    if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.setAttribute('data-theme', (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark');
    r.setAttribute('data-theme-choice', t);
  }
  function persist(s) {
    write(KEY, s);
    try { if (neblla && neblla.auth && neblla.auth.me && neblla.auth.me.loggedIn) neblla.db.save({ settings: s }); } catch (_) { /* sin red: queda en este dispositivo */ }
  }
  function set(k, v) {
    const s = { ...settings(), [k]: v, at: Date.now() };
    persist(s); applyTheme(); renderControls();
    window.dispatchEvent(new CustomEvent('settings:change', { detail: s }));
  }
  function reset() {
    const s = { ...DEF, at: Date.now() };
    persist(s); applyTheme(); renderControls();
    window.dispatchEvent(new CustomEvent('settings:change', { detail: s }));
  }

  // ── Interfaz ──────────────────────────────────────────────────────────────────────────────────────────────
  const css = el('style', {}, `
    :root[data-theme="light"] { --bg: #f2f4ff; --bg2: #e4e8fb; --cell: #d9def6; --cell-line: #c3cbee; --text: #1b2142; --muted: #566099; --ok: rgba(27, 33, 66, .25); }
    html[data-theme="light"], html[data-theme="light"] body { background: radial-gradient(120% 80% at 50% 0%, #ffffff 0%, var(--bg) 60%); }
    html[data-theme="light"] .board { background: #cdd3f0; box-shadow: inset 0 0 0 2px #b4bde6, 0 12px 40px rgba(27, 33, 66, .15); }
    html[data-theme="light"] button { border-color: #b4bde6; }
    html[data-theme="light"] .seg button.on { background: #b4bde6; }
    html[data-theme="light"] .end-line, html[data-theme="light"] .ranking li { background: rgba(27, 33, 66, .05); }
    .nbx-bar { display: flex; gap: 6px; align-items: center; position: relative; z-index: 60; }
    .nbx-bar button, .nbx-btn { min-width: 44px; min-height: 44px; padding: 8px 12px; border-radius: 12px; }
    .nbx-ov { position: fixed; inset: 0; z-index: 50; background: rgba(8, 10, 24, .72); display: flex; align-items: flex-end; justify-content: center; }
    .nbx-ov.nbx-panel { z-index: 70; align-items: center; }
    .nbx-card { width: min(440px, 100% - 24px); max-height: 88vh; overflow: auto; background: var(--bg2); color: var(--text); border-radius: 20px; padding: 20px; margin: 12px; box-shadow: 0 20px 60px rgba(0, 0, 0, .5); }
    .nbx-card h2 { margin: 0 0 12px; font-size: 20px; }
    .nbx-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; border-bottom: 1px solid rgba(128, 138, 200, .2); }
    .nbx-row input[type=checkbox] { width: 24px; height: 24px; accent-color: var(--accent); }
    .nbx-row select, .nbx-period { font: inherit; color: var(--text); background: var(--bg); border: 1px solid #343d77; border-radius: 10px; padding: 8px 10px; min-height: 40px; }
    .nbx-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
    .nbx-card p { margin: 8px 0; line-height: 1.4; }
    .nbx-dots { display: flex; gap: 6px; justify-content: center; margin: 14px 0 4px; }
    .nbx-dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); opacity: .4; }
    .nbx-dots i.on { opacity: 1; background: var(--accent); }
    .nbx-step { font-size: 18px; line-height: 1.45; text-align: center; padding: 18px 4px 6px; }
    .nbx-rank-login { margin: 6px 0 2px; min-height: 44px; }
    .end-actions { flex-wrap: wrap; }
    .nbx-hide { display: none !important; }
  `);
  document.head.appendChild(css);

  const bar = el('div', { class: 'nbx-bar' });
  const bAj = el('button', { 'data-nb': 'ajustes', type: 'button', 'aria-label': 'Ajustes' }, '⚙');
  const bRe = el('button', { 'data-nb': 'reglas', type: 'button', 'aria-label': 'Reglas' }, '?');
  bar.append(bRe, bAj);
  const top = $('.top'); if (top) top.appendChild(bar);
  const who = $('#who');
  if (top && who) { const grp = el('div', { style: 'display:flex;align-items:center;gap:8px' }); top.insertBefore(grp, who); grp.append(who, bar); }

  const mkPanel = (name, id) => { const o = el('div', { class: 'nbx-ov nbx-panel nbx-hide', 'data-nb-panel': name, role: 'dialog', 'aria-modal': 'true' }); const c = el('div', { class: 'nbx-card' }); o.appendChild(c); document.body.appendChild(o); o.addEventListener('click', (e) => { if (e.target === o) cerrar(o); }); return { o, c }; };
  const cerrar = (o) => o.classList.add('nbx-hide');
  const abre = (o) => o.classList.remove('nbx-hide');
  const pAj = mkPanel('ajustes'), pRe = mkPanel('reglas');

  function renderAjustes() {
    const s = settings();
    pAj.c.innerHTML = `<h2>${esc(tx('settings'))}</h2>
      <label class="nbx-row"><span>${esc(tx('sound'))}</span><input type="checkbox" data-nb-ajuste="sonido" ${s.sonido ? 'checked' : ''}></label>
      <label class="nbx-row"><span>${esc(tx('vibration'))}</span><input type="checkbox" data-nb-ajuste="vibracion" ${s.vibracion ? 'checked' : ''}></label>
      <label class="nbx-row"><span>${esc(tx('theme'))}</span><select data-nb-ajuste="tema">
        <option value="dark">${esc(tx('theme_dark'))}</option><option value="light">${esc(tx('theme_light'))}</option><option value="system">${esc(tx('theme_system'))}</option></select></label>
      <div class="nbx-actions"><button type="button" data-nb="ver-tutorial" class="nbx-btn">${esc(tx('tutorial_again'))}</button><button type="button" data-nb="restablecer" class="nbx-btn">${esc(tx('reset'))}</button><button type="button" data-nb="cerrar" class="nbx-btn primary">${esc(tx('close'))}</button></div>`;
    pAj.c.querySelector('[data-nb-ajuste="tema"]').value = s.tema;
  }
  function renderControls() { if (!pAj.c.firstChild) return renderAjustes(); const s = settings(); for (const k of ['sonido', 'vibracion']) { const e = pAj.c.querySelector(`[data-nb-ajuste="${k}"]`); if (e) e.checked = !!s[k]; } const t = pAj.c.querySelector('[data-nb-ajuste="tema"]'); if (t) t.value = s.tema; }
  pAj.c.addEventListener('change', (e) => {
    const a = e.target.closest('[data-nb-ajuste]'); if (!a) return;
    const k = a.getAttribute('data-nb-ajuste'); set(k, a.type === 'checkbox' ? a.checked : a.value);
  });
  pAj.c.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nb]'); if (!b) return; const n = b.getAttribute('data-nb');
    if (n === 'cerrar') cerrar(pAj.o);
    else if (n === 'restablecer') reset();
    else if (n === 'ver-tutorial') { cerrar(pAj.o); muestraTutorial(); }
  });
  bAj.addEventListener('click', () => { renderAjustes(); abre(pAj.o); });

  // ── M5: primera vez y reglas ──────────────────────────────────────────────────────────────────────────────
  function renderReglas() { pRe.c.innerHTML = `<h2>${esc(tx('rules'))}</h2><p>${esc(tx('rules_1'))}</p><p>${esc(tx('rules_2'))}</p><p>${esc(tx('rules_3'))}</p><div class="nbx-actions"><button type="button" data-nb="cerrar" class="nbx-btn primary">${esc(tx('close'))}</button></div>`; }
  pRe.c.addEventListener('click', (e) => { if (e.target.closest('[data-nb="cerrar"]')) cerrar(pRe.o); });
  bRe.addEventListener('click', () => { renderReglas(); abre(pRe.o); });

  const tut = el('div', { class: 'nbx-ov nbx-hide', 'data-nb': 'tutorial', role: 'dialog', 'aria-modal': 'true' });
  const tutCard = el('div', { class: 'nbx-card' }); tut.appendChild(tutCard); document.body.appendChild(tut);
  let paso = 0;
  function renderTutorial() {
    tutCard.innerHTML = [1, 2, 3].map((i) => `<div class="nbx-step ${i - 1 === paso ? '' : 'nbx-hide'}" data-nb-paso="${i}">${esc(tx('tut_' + i))}</div>`).join('')
      + `<div class="nbx-dots">${[0, 1, 2].map((i) => `<i class="${i === paso ? 'on' : ''}"></i>`).join('')}</div>
      <div class="nbx-actions" style="justify-content:space-between"><button type="button" data-nb="saltar" class="nbx-btn">${esc(tx('tut_skip'))}</button><button type="button" data-nb="siguiente" class="nbx-btn primary">${esc(tx(paso === 2 ? 'tut_play' : 'tut_next'))}</button></div>`;
  }
  function cierraTutorial() { cerrar(tut); const s = settings(); if (!s.seenTutorial) set('seenTutorial', true); }
  function muestraTutorial() { paso = 0; renderTutorial(); abre(tut); }
  tutCard.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nb]'); if (!b) return; const n = b.getAttribute('data-nb');
    if (n === 'saltar') cierraTutorial();
    else if (n === 'siguiente') { if (paso >= 2) cierraTutorial(); else { paso++; renderTutorial(); } }
  });
  if (!settings().seenTutorial) muestraTutorial();

  // ── M10: sonido sintetizado y vibración ───────────────────────────────────────────────────────────────────
  let ac = null;
  function audio() {
    if (!settings().sonido) return null;
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ac = new A(); } catch (_) { return null; } }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tono(f, dur, tipo, vol, tras) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (tras || 0);
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function vibra(ms) { if (!settings().vibracion) return; try { if (navigator.vibrate) navigator.vibrate(Math.min(ms, 40)); } catch (_) { /* sin vibración */ } }
  function sfx(tipo, n) {
    if (tipo === 'place') { tono(330, 0.09, 'triangle', 0.12); vibra(15); }
    else if (tipo === 'clear') { const k = Math.min(n || 1, 4); for (let i = 0; i < k + 1; i++) tono(440 * Math.pow(1.26, i), 0.14, 'sine', 0.11, i * 0.07); vibra(40); }
    else if (tipo === 'over') { tono(260, 0.25, 'sawtooth', 0.07); tono(196, 0.4, 'sawtooth', 0.07, 0.2); }
  }
  function tap() { vibra(15); }

  // ── M6 + M13: estadísticas, logros y cierre ───────────────────────────────────────────────────────────────
  const STATS0 = { jugadas: 0, ganadas: 0, racha: 0, historial: [], logros: [] };
  const stats = () => ({ ...STATS0, ...(read(SKEY) || {}) });
  const LOGROS = [
    ['primera_partida', (s) => s.jugadas >= 1], ['diez_partidas', (s) => s.jugadas >= 10], ['racha_3', (s) => s.racha >= 3],
    ['diez_lineas', (s, p) => p.lines >= 10], ['mil_puntos', (s, p) => p.score >= 1000],
  ];
  let ultima = { score: 0 };
  function partida(p) {
    const s = stats();
    s.jugadas += 1; if (p.record) s.ganadas += 1; if (p.mode === 'reto') s.racha = p.streak || s.racha;
    s.historial = [{ at: Date.now(), mode: p.mode, score: p.score, lines: p.lines }, ...s.historial].slice(0, 50);
    const nuevos = [];
    for (const [id, ok] of LOGROS) if (ok(s, p) && !s.logros.some((l) => l.id === id)) { s.logros.push({ id, at: Date.now() }); nuevos.push(id); }
    write(SKEY, s);
    try { if (neblla && neblla.auth && neblla.auth.me && neblla.auth.me.loggedIn) neblla.db.save({ stats: s }); } catch (_) { /* queda en este dispositivo */ }
    ultima = { score: p.score };
    sfx('over');
    return { nuevos };
  }
  const logroHtml = (id) => `🏆 ${esc(tx('ach_new'))} <b>${esc(tx('ach_' + id))}</b>`;

  function compartir() {
    const texto = tx('share_text', { n: fmt(ultima.score) }) + ' ' + location.href.split('#')[0];
    if (navigator.share) navigator.share({ text: texto }).catch(() => {});
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(() => aviso(tx('copied'))).catch(() => {});
  }
  function aviso(t) { const a = el('div', { role: 'status', style: 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--bg2);color:var(--text);padding:10px 16px;border-radius:12px;z-index:90;box-shadow:0 8px 24px rgba(0,0,0,.4)' }, esc(t)); document.body.appendChild(a); setTimeout(() => a.remove(), 2000); }
  const acts = $('.end-actions');
  if (acts) { const bs = el('button', { type: 'button', 'data-nb': 'compartir', class: 'nbx-btn' }, ''); acts.appendChild(bs); bs.addEventListener('click', compartir); }

  // ── M13: ranking con periodo y Login ──────────────────────────────────────────────────────────────────────
  let periodo = 'day';
  const sel = $('[data-nb="periodo"]'), titulo = $('#boardTitle'), lg = $('[data-nb="login"]');
  function renderRanking() {
    if (sel) { sel.innerHTML = `<option value="day">${esc(tx('period_day'))}</option><option value="all">${esc(tx('period_all'))}</option>`; sel.value = periodo; }
    if (titulo) titulo.textContent = tx(periodo === 'all' ? 'ranking_all' : 'ranking_day');
    if (lg) lg.textContent = (window.nebllaLang && window.nebllaLang.t && window.nebllaLang.t('login')) || 'Login';
  }
  if (sel) sel.addEventListener('change', () => { periodo = sel.value === 'all' ? 'all' : 'day'; renderRanking(); window.dispatchEvent(new Event('nbx:periodo')); });
  if (lg) lg.addEventListener('click', () => { try { neblla.auth.login({ scopes: ['friends'] }).catch(() => {}); } catch (_) { /* sin SDK todavía */ } });
  function loginVisible() { if (!lg) return; let ok = false; try { ok = !!(neblla && neblla.auth && neblla.auth.me && neblla.auth.me.loggedIn); } catch (_) { /* aún no */ } lg.classList.toggle('nbx-hide', ok); }

  // ── Textos al cambiar de idioma y sincronía con Login ─────────────────────────────────────────────────────
  function textos() { renderRanking(); bAj.setAttribute('aria-label', tx('settings')); bRe.setAttribute('aria-label', tx('rules')); if (!tut.classList.contains('nbx-hide')) renderTutorial(); const bs = $('[data-nb="compartir"]'); if (bs) bs.textContent = tx('share'); if (!pAj.o.classList.contains('nbx-hide')) renderAjustes(); if (!pRe.o.classList.contains('nbx-hide')) renderReglas(); }
  function trae() { // con Login gana lo más reciente (settings por `at`, stats por partidas jugadas)
    try {
      const d = neblla.db.data || {}, local = read(KEY);
      if (d.settings && (!local || (d.settings.at || 0) > (local.at || 0))) { write(KEY, d.settings); applyTheme(); renderControls(); }
      if (d.stats && (d.stats.jugadas || 0) > stats().jugadas) write(SKEY, d.stats);
    } catch (_) { /* sin datos */ }
  }
  applyTheme(); textos();
  if (window.nebllaLang && nebllaLang.on) nebllaLang.on(textos);
  if (window.nebllaLang && nebllaLang.ready) nebllaLang.ready.then(textos);
  window.NBX = {
    init(n) { neblla = n; loginVisible(); trae(); try { n.auth.on('login', () => { loginVisible(); trae(); }); n.auth.on('logout', loginVisible); } catch (_) { /* sin eventos */ } },
    sfx, tap, partida, logroHtml, periodo: () => periodo, settings,
  };
})();
