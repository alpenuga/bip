// ==========================================
// 1. СОСТОЯНИЕ И ПЕРЕМЕННЫЕ
// ==========================================
let apiKey = localStorage.getItem('gemini_api_key') || '';
let userState = JSON.parse(localStorage.getItem('amir_state')) || {
  level: 1,
  stars: 0,
  streak: 0,
  battery: 100,
  lastSession: Date.now()
};

function saveState() {
  localStorage.setItem('amir_state', JSON.stringify(userState));
  updateUI();
}

function updateUI() {
  const sc = document.getElementById('starCount');
  const lb = document.getElementById('levelBadge');
  const bp = document.getElementById('batteryPercent');
  const bb = document.getElementById('batteryBadge');
  
  if (sc) sc.innerText = userState.stars;
  if (lb) lb.innerText = "Ранг: " + userState.level;
  if (bp) bp.innerText = userState.battery;
  if (bb) {
    bb.style.color = userState.battery <= 20 ? '#ef4444' : '#10b981';
  }
}

const robotScreen = document.getElementById('robotScreen');
const robotText = document.getElementById('robotText');
const gameArea = document.getElementById('gameArea');
const eyeL = document.getElementById('eyeLeft');
const eyeR = document.getElementById('eyeRight');
const cheeks = document.querySelectorAll('.cheek');

// ==========================================
// 2. ЗВУКИ РОБОТА (Web Audio API)
// ==========================================
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function playSfx(type) {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);

    if (type === 'listen') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(1000, now + 0.12);
      gain.gain.setValueAtTime(0.2, now); gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
      osc.start(now); osc.stop(now + 0.12);
    } else if (type === 'success') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'triangle'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.15, now + i * 0.08);
        g.gain.linearRampToValueAtTime(0.01, now + i * 0.08 + 0.18);
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.18);
      });
    } else if (type === 'virus') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.3);
      gain.gain.setValueAtTime(0.3, now); gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
      osc.start(now); osc.stop(now + 0.3);
    }
  } catch(e) {}
}

// ==========================================
// 3. ЭМОЦИИ И ГОЛОС
// ==========================================
function setMood(mood) {
  if (!robotScreen || !eyeL || !eyeR) return;
  robotScreen.classList.remove('listen', 'shake', 'jump');
  eyeL.className = 'eye'; eyeR.className = 'eye';
  cheeks.forEach(c => c.classList.remove('show'));

  if (mood === 'listen') robotScreen.classList.add('listen');
  else if (mood === 'think') { eyeL.classList.add('think'); eyeR.classList.add('think'); }
  else if (mood === 'happy') {
    robotScreen.classList.add('jump'); eyeL.classList.add('happy'); eyeR.classList.add('happy');
    cheeks.forEach(c => c.classList.add('show'));
  } else if (mood === 'virus') {
    robotScreen.classList.add('shake'); eyeL.classList.add('virus'); eyeR.classList.add('virus');
  } else if (mood === 'sleep') {
    eyeL.classList.add('sleep'); eyeR.classList.add('sleep');
  } else if (mood === 'blink') {
    eyeL.classList.add('blink'); eyeR.classList.add('blink');
  }
}

setInterval(() => {
  if (userState.battery > 0 && robotScreen && !robotScreen.classList.contains('listen')) {
    setMood('blink'); setTimeout(() => setMood('normal'), 200);
  }
}, 4500);

function speak(text, callback) {
  window.speechSynthesis.cancel();
  if (robotText) robotText.innerText = text;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU'; utter.pitch = 1.35; utter.rate = 0.95;
  utter.onstart = () => { if (robotScreen && !robotScreen.classList.contains('shake')) setMood('happy'); };
  utter.onend = () => { setMood('normal'); if (callback) callback(); };
  window.speechSynthesis.speak(utter);
}

// ==========================================
// 4. МИКРОФОН И ДИАЛОГ С ИИ (GEMINI)
// ==========================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
  recognition.lang = 'ru-RU';
  recognition.continuous = false;
}

let cachedWorkingModel = null;

// КНОПКА РАЗГОВОРА
const talkBtn = document.getElementById('talkBtn');
if (talkBtn) {
  talkBtn.onclick = () => {
    if (!apiKey) {
      alert("Взрослым: зажмите шестеренку на 3 сек в правом углу для настройки ключа!");
      return;
    }
    if (!recognition) {
      alert("Распознавание речи не поддерживается. Откройте в браузере Google Chrome!");
      return;
    }
    playSfx('listen');
    setMood('listen');
    if (gameArea) gameArea.innerHTML = '';
    if (robotText) robotText.innerText = "Капитан Амир, я слушаю тебя...";
    try {
      recognition.start();
    } catch(e) {
      console.log("Распознавание уже запущено");
    }
  };
}

if (recognition) {
  recognition.onresult = async (event) => {
    const text = event.results[0][0].transcript;
    setMood('think'); 
    if (robotText) robotText.innerText = "Связываюсь со спутником...";

    const prompt = `Ты Бип — добрый робот-исследователь, верный друг и наставник мальчика АМИРА (родился 30 ноября 2020 г.).
КОНТЕКСТ: Амир сейчас на Ранге ${userState.level} обучения, собрал ${userState.stars} звезд.
СЕМЬЯ: У Амира любимая БАБУЛЯ и СЕСТРЕНКА. НИКОГДА не упоминай маму! Амир — рыцарь и защитник дома.
ПЛОХИЕ СЛОВА: Если говорит мат/грубости — не ругай, назови это "ржавым вирусом" и предложи космическую замену ("Тысяча комет!").
ДЛИНА: 1-2 коротких простых предложения, по-детски восторженно.
Амир сказал: "${text}"`;

    try {
      const cleanKey = apiKey.trim();

      // Автоматический перебор моделей, пока одна не ответит
      const candidateModels = cachedWorkingModel ? [cachedWorkingModel] : [
        'gemini-2.0-flash',
        'gemini-1.5-flash-latest',
        'gemini-1.5-flash-002',
        'gemini-1.5-flash',
        'gemini-pro'
      ];

      let reply = null;
      let lastErr = null;

      for (let m of candidateModels) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': cleanKey
            },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
          });

          const data = await res.json();
          if (data.candidates && data.candidates[0].content.parts[0].text) {
            reply = data.candidates[0].content.parts[0].text;
            cachedWorkingModel = m; // Запоминаем рабочую модель
            break;
          } else if (data.error) {
            lastErr = data.error.message;
          }
        } catch(e) {
          lastErr = e.message;
        }
      }

      if (!reply) throw new Error(lastErr || "Сервер Google не ответил");

      if (reply.toLowerCase().includes("вирус") || reply.toLowerCase().includes("комет")) {
        playSfx('virus'); setMood('virus');
      }
      speak(reply);

    } catch(e) {
      if (robotText) robotText.innerText = "Ошибка: " + e.message;
      playSfx('virus'); setMood('virus');
      speak("Ой, ошибка: " + e.message);
    }
  };

  recognition.onerror = () => {
    setMood('normal');
    if (robotText) robotText.innerText = "Я не расслышал, повтори еще раз!";
  };
}

// ==========================================
// 5. БАЗА ЗАДАНИЙ И ОБУЧЕНИЕ
// ==========================================
const database = {
  letters: ['А', 'Б', 'О', 'У', 'М', 'К', 'И', 'С'],
  syllables: ['МА', 'БА', 'МУ', 'КО', 'СА', 'ПА'],
  words: ['КОТ', 'ДОМ', 'ШАР', 'МАК', 'СОК'],
  english: [
    { word: 'RED', ru: 'КРАСНЫЙ' },
    { word: 'STAR', ru: 'ЗВЕЗДА' },
    { word: 'CAT', ru: 'КОТ' },
    { word: 'ROCKET', ru: 'РАКЕТА' }
  ],
  speech: [
    { phrase: "Ра-ра-ра — во дворе гора!", target: "ра", prompt: "Заведи мотор ракеты язычком: Ра-ра-ра!" },
    { phrase: "Ша-ша-ша — наша каша хороша!", target: "ша", prompt: "Шипи, как космо-ветерок: Ша-ша-ша!" }
  ],
  quests: [
    "Секретная миссия! Найди бабулю, крепко обними её и скажи: «Бабуля, ты самая лучшая!»",
    "Приказ Капитана: отнеси 3 игрушки на их космическую станцию!",
    "Задание защитника: рассмеши сестренку или покажи ей забавную рожицу!"
  ],
  phonics: [
    { word: "АРБУЗ", emoji: "🍉", sound: "А" },
    { word: "КОТ", emoji: "🐱", sound: "К" },
    { word: "ОБЛАКО", emoji: "☁️", sound: "О" },
    { word: "БАНАН", emoji: "🍌", sound: "Б" },
    { word: "МАШИНА", emoji: "🚗", sound: "М" }
  ],
  logic: [
    { items: ["🍎", "🍌", "🍇", "🥕"], odd: "🥕", hint: "Морковь — это овощ, а остальное — фрукты!" },
    { items: ["🚗", "✈️", "🚀", "🐶"], odd: "🐶", hint: "Собака — живое животное, а остальное — транспорт!" },
    { items: ["🐱", "🐻", "🦁", "⚽"], odd: "⚽", hint: "Мячик — игрушка, а остальные — звери!" }
  ],
  world: [
    { q: "Загорелся КРАСНЫЙ сигнал светофора 🔴! Что делает Капитан?", choices: ["СТОИТ 🛑", "БЕЖИТ 🏃"], correct: "СТОИТ 🛑" },
    { q: "На небе светит Луна и сияют звезды 🌙. Что делают космонавты?", choices: ["СПЯТ 😴", "КРИЧАТ 📢"], correct: "СПЯТ 😴" },
    { q: "Покажи стрелочку, которая смотрит НАПРАВО 👉", choices: ["👈", "👉"], correct: "👉" }
  ]
};

// КНОПКА МИССИИ
const advBtn = document.getElementById('adventureBtn');
if (advBtn) advBtn.onclick = nextMission;

function nextMission() {
  if (userState.battery <= 0) {
    setMood('sleep');
    speak("Капитан Амир, мои батареи разрядились! Мне нужно поспать на зарядке. А ты пока помоги бабуле или отдохни!");
    return;
  }

  userState.battery = Math.max(0, userState.battery - 4);
  saveState();

  playSfx('listen');
  if (gameArea) gameArea.innerHTML = '';

  const roll = Math.random();
  if (roll < 0.12) runEmotionCheck();
  else if (roll < 0.24) runPhonicsTask();
  else if (roll < 0.36) runLogicTask();
  else if (roll < 0.46) runWorldSafetyTask();
  else if (roll < 0.56) runMotorRoute();
  else if (roll < 0.68) runRealQuest();
  else if (roll < 0.78) runSpeechDrill();
  else runLearningTask();
}

function runEmotionCheck() {
  speak("Капитан Амир, как твое настроение в каюте прямо сейчас?", () => {
    if (gameArea) {
      gameArea.innerHTML = `
        <button class="game-btn" onclick="handleEmotion('happy')">😃 Веселое</button>
        <button class="game-btn" onclick="handleEmotion('angry')">😠 Сердитое</button>
        <button class="game-btn" onclick="handleEmotion('tired')">🥺 Устал</button>
      `;
    }
  });
}

function handleEmotion(mood) {
  if (gameArea) gameArea.innerHTML = '';
  if (mood === 'angry') {
    playSfx('virus'); setMood('virus');
    speak("Ого, вулкан злости проснулся! Давай крепко сожмем кулачки... а теперь сильно выдохнем и сдуем тучку: Фу-у-ух! Полегчало? Настоящие рыцари управляют гневом!");
  } else if (mood === 'tired') {
    speak("Понимаю, Капитан! Отдохни немного, обними бабулю или просто полежи — героям тоже нужен отдых!");
  } else {
    playSfx('success'); setMood('happy');
    userState.stars += 1; saveState();
    speak("Отлично! С боевым настроением летим навстречу космическим звездам!");
  }
}

function runPhonicsTask() {
  const item = database.phonics[Math.floor(Math.random() * database.phonics.length)];
  const choices = makeChoices(item.sound, database.letters);
  speak(`Слушай внимательно: ${item.emoji} ${item.word}! С какого звука начинается это слово?`, () => {
    renderButtons(choices, item.sound, `Верно! Слово ${item.word} начинается со звука ${item.sound}!`);
  });
}

function runLogicTask() {
  const puzzle = database.logic[Math.floor(Math.random() * database.logic.length)];
  speak("Радар нашел странный предмет! Капитан, что здесь лишнее?", () => {
    if (gameArea) {
      gameArea.innerHTML = puzzle.items.map(item => 
        `<button class="game-btn" style="font-size:32px; padding:10px 16px;" onclick="checkLogicAnswer('${item}', '${puzzle.odd}', '${puzzle.hint}')">${item}</button>`
      ).join('');
    }
  });
}

function checkLogicAnswer(selected, correct, hint) {
  if (selected === correct) {
    playSfx('success'); setMood('happy'); confetti({ particleCount: 70, spread: 60 });
    userState.stars += 2; saveState(); 
    if (gameArea) gameArea.innerHTML = '';
    speak("Браво, Капитан! Точно в цель! " + hint);
  } else {
    playSfx('virus'); setMood('virus');
    speak("Хм, подумай еще раз: какой предмет отличается от остальных?");
  }
}

function runWorldSafetyTask() {
  const w = database.world[Math.floor(Math.random() * database.world.length)];
  speak(w.q, () => {
    renderButtons(w.choices, w.correct, "Точно! Это правило безопасности космонавтов!");
  });
}

let motorStep = 1;
function runMotorRoute() {
  motorStep = 1;
  speak("Капитан, проведи пальчиком по космическим маячкам по порядку: 1, потом 2, потом 3!", () => {
    renderMotorButtons();
  });
}

function renderMotorButtons() {
  if (gameArea) {
    gameArea.innerHTML = [1, 2, 3].map(num => `
      <button class="game-btn" style="width:65px; height:65px; ${num < motorStep ? 'background:#10b981;' : ''}" onclick="touchMotorStep(${num})">${num} ⭐</button>
    `).join('');
  }
}

function touchMotorStep(step) {
  if (step === motorStep) {
    playSfx('listen');
    motorStep++;
    if (motorStep > 3) {
      playSfx('success'); setMood('happy'); confetti({ particleCount: 70 });
      userState.stars += 1; saveState(); 
      if (gameArea) gameArea.innerHTML = '';
      speak("Отличная моторика! Маршрут проложен пальчиком на 100%!");
    } else {
      renderMotorButtons();
    }
  }
}

function runLearningTask() {
  const lvl = userState.level;

  if (lvl === 1) {
    if (Math.random() > 0.5) {
      const target = database.letters[Math.floor(Math.random() * database.letters.length)];
      const choices = makeChoices(target, database.letters);
      speak(`Капитан Амир, найди букву ${target}!`, () => {
        renderButtons(choices, target, "Буква найдена!");
      });
    } else {
      const count = Math.floor(Math.random() * 5) + 1;
      const starsDisplay = "⭐".repeat(count);
      const choices = makeChoices(count, [1, 2, 3, 4, 5]);
      speak(`Сосчитай, сколько звездочек видит радар? ${starsDisplay}`, () => {
        renderButtons(choices, count, "Правильный счет!");
      });
    }
  } 
  else if (lvl === 2) {
    if (Math.random() > 0.5) {
      const target = database.syllables[Math.floor(Math.random() * database.syllables.length)];
      const choices = makeChoices(target, database.syllables);
      speak(`Капитан, собери слог: ${target}!`, () => {
        renderButtons(choices, target, "Отличный слог!");
      });
    } else {
      const a = Math.floor(Math.random() * 4) + 1;
      const choices = makeChoices(a + 1, [2, 3, 4, 5, 6]);
      speak(`Было ${a} ракеты, прилетела еще 1. Сколько стало?`, () => {
        renderButtons(choices, a + 1, "Верно сосчитал!");
      });
    }
  }
  else if (lvl === 3) {
    const target = database.words[Math.floor(Math.random() * database.words.length)];
    const choices = makeChoices(target, database.words);
    speak(`Прочитай секретное слово: ${target}!`, () => {
      renderButtons(choices, target, "Слово прочитано!");
    });
  }
  else {
    const item = database.english[Math.floor(Math.random() * database.english.length)];
    const choices = makeChoices(item.word, database.english.map(e => e.word));
    speak(`Как по-английски сказать: ${item.ru}? Это ${item.word}!`, () => {
      renderButtons(choices, item.word, "Awesome! Чистый английский!");
    });
  }
}

function makeChoices(correct, pool) {
  const others = pool.filter(x => String(x) !== String(correct)).sort(() => 0.5 - Math.random()).slice(0, 2);
  return [correct, ...others].sort(() => 0.5 - Math.random());
}

function renderButtons(choices, correct, winMsg) {
  if (gameArea) {
    gameArea.innerHTML = choices.map(val => 
      `<button class="game-btn" onclick="checkAnswer('${val}', '${correct}', '${winMsg}')">${val}</button>`
    ).join('');
  }
}

function checkAnswer(selected, correct, winMsg) {
  if (String(selected) === String(correct)) {
    playSfx('success'); setMood('happy'); confetti({ particleCount: 70, spread: 60 });
    userState.stars += 1; userState.streak += 1;

    if (userState.streak >= 6 && userState.level < 4) {
      userState.level += 1; userState.streak = 0; saveState();
      speak(`УРА! Капитан Амир повысил свой ранг до ${userState.level}! Новые знания открыты!`);
      return;
    }
    saveState();
    speak(winMsg + " Держи звезду в награду!");
  } else {
    playSfx('virus'); setMood('virus'); userState.streak = 0; saveState();
    speak("Мимо! Попробуй еще разок, Капитан!");
  }
}

function runRealQuest() {
  const q = database.quests[Math.floor(Math.random() * database.quests.length)];
  speak(q, () => {
    if (gameArea) gameArea.innerHTML = `<button class="action-btn" onclick="finishQuest()">⭐ Выполнено, Бип!</button>`;
  });
}
function finishQuest() {
  playSfx('success'); setMood('happy'); confetti({ particleCount: 90, spread: 70 });
  userState.stars += 2; saveState(); 
  if (gameArea) gameArea.innerHTML = '';
  speak("Настоящий защитник дома! Бабуля и сестренка тобой гордятся!");
}

function runSpeechDrill() {
  const d = database.speech[Math.floor(Math.random() * database.speech.length)];
  speak(d.prompt + " Повтори: " + d.phrase, () => {
    if (gameArea) gameArea.innerHTML = `<button class="action-btn" onclick="testSpeech('${d.target}')">🎤 Повторить чисто!</button>`;
  });
}

function testSpeech(target) {
  if (!recognition) return;
  playSfx('listen'); setMood('listen');
  if (robotText) robotText.innerText = "Слушаю каждую буковку...";
  try { recognition.start(); } catch(e){}
  recognition.onresult = (e) => {
    const text = e.results[0][0].transcript.toLowerCase();
    if (text.includes(target) || text.length > 5) {
      playSfx('success'); setMood('happy'); confetti({ particleCount: 70, spread: 60 });
      userState.stars += 1; saveState(); 
      if (gameArea) gameArea.innerHTML = '';
      speak("Рация звучит кристально чисто! Какая четкая речь!");
    } else {
      playSfx('virus'); setMood('virus');
      speak("Слышу помехи! Давай язычок потренируем еще разок!");
    }
  };
}

// ==========================================
// 6. НАСТРОЙКИ И ЗВЕЗДОЛЕТ
// ==========================================
const shipBtn = document.getElementById('shipBtn');
if (shipBtn) {
  shipBtn.onclick = () => {
    const percent = Math.min(100, (userState.stars / 30) * 100);
    const sb = document.getElementById('shipBar');
    const ss = document.getElementById('shipStatus');
    const sm = document.getElementById('shipModal');
    if (sb) sb.style.width = percent + '%';
    if (ss) ss.innerText = `Собрано: ${userState.stars} ⭐. Звездолет готов на ${Math.round(percent)}%!`;
    if (sm) sm.style.display = 'flex';
  };
}
function closeShipModal() { 
  const sm = document.getElementById('shipModal');
  if (sm) sm.style.display = 'none'; 
}

let pressTimer;
const settingsBtn = document.getElementById('settingsBtn');
if (settingsBtn) {
  settingsBtn.addEventListener('pointerdown', () => {
    pressTimer = setTimeout(() => {
      const ki = document.getElementById('keyInput');
      const sm = document.getElementById('settingsModal');
      if (ki) ki.value = apiKey;
      if (sm) sm.style.display = 'flex';
    }, 3000);
  });
  settingsBtn.addEventListener('pointerup', () => clearTimeout(pressTimer));
}

function saveSettings() {
  const ki = document.getElementById('keyInput');
  const sm = document.getElementById('settingsModal');
  if (ki) {
    apiKey = ki.value.trim();
    localStorage.setItem('gemini_api_key', apiKey);
  }
  if (sm) sm.style.display = 'none';
  playSfx('success'); speak("Настройки сохранены!");
}

function resetBattery() {
  userState.battery = 100; saveState();
  const sm = document.getElementById('settingsModal');
  if (sm) sm.style.display = 'none';
  speak("Бип полностью заряжен и готов к приключениям!");
}

function closeSettings() { 
  const sm = document.getElementById('settingsModal');
  if (sm) sm.style.display = 'none'; 
}

window.addEventListener('load', () => {
  updateUI();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(console.error);
  }
});