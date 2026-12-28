// ==========================================
// СОСТОЯНИЕ АМИРА (Прогресс и настройки)
// ==========================================
let apiKey = localStorage.getItem('gemini_api_key') || '';
let userState = JSON.parse(localStorage.getItem('amir_state')) || {
  level: 1,           // 1: Буквы + счет 1-5; 2: Слоги + счет до 10; 3: Слова + арифметика; 4: Английский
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
  document.getElementById('starCount').innerText = userState.stars;
  document.getElementById('levelBadge').innerText = "Ранг: " + userState.level;
  document.getElementById('batteryPercent').innerText = userState.battery;
  
  const bBadge = document.getElementById('batteryBadge');
  if (userState.battery <= 20) bBadge.style.color = '#ef4444';
  else bBadge.style.color = '#10b981';
}

const robotScreen = document.getElementById('robotScreen');
const robotText = document.getElementById('robotText');
const gameArea = document.getElementById('gameArea');
const eyeL = document.getElementById('eyeLeft');
const eyeR = document.getElementById('eyeRight');
const cheeks = document.querySelectorAll('.cheek');

// ==========================================
// ЗВУКОВОЙ ДВИЖОК РОБОТА (Web Audio API)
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

// Эмоции
function setMood(mood) {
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
  if (userState.battery > 0 && !robotScreen.classList.contains('listen')) {
    setMood('blink'); setTimeout(() => setMood('normal'), 200);
  }
}, 4500);

function speak(text, callback) {
  window.speechSynthesis.cancel();
  robotText.innerText = text;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU'; utter.pitch = 1.35; utter.rate = 0.95;
  utter.onstart = () => { if (!robotScreen.classList.contains('shake')) setMood('happy'); };
  utter.onend = () => { setMood('normal'); if (callback) callback(); };
  window.speechSynthesis.speak(utter);
}

// ==========================================
// БОЛЬШАЯ ОБРАЗОВАТЕЛЬНАЯ БАЗА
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
  // 1. Фонематический слух (Угадай первую букву слова)
  phonics: [
    { word: "АРБУЗ", emoji: "🍉", sound: "А" },
    { word: "КОТ", emoji: "🐱", sound: "К" },
    { word: "ОБЛАКО", emoji: "☁️", sound: "О" },
    { word: "БАНАН", emoji: "🍌", sound: "Б" },
    { word: "МАШИНА", emoji: "🚗", sound: "М" }
  ],
  // 2. Логика (Четвертый лишний)
  logic: [
    { items: ["🍎", "🍌", "🍇", "🥕"], odd: "🥕", hint: "Морковь — это овощ, а остальное — фрукты!" },
    { items: ["🚗", "✈️", "🚀", "🐶"], odd: "🐶", hint: "Собака — живое животное, а остальное — транспорт!" },
    { items: ["🐱", "🐻", "🦁", "⚽"], odd: "⚽", hint: "Мячик — игрушка, а остальные — звери!" }
  ],
  // 3. Безопасность и Мир
  world: [
    { q: "Загорелся КРАСНЫЙ сигнал светофора 🔴! Что делает Капитан?", choices: ["СТОИТ 🛑", "БЕЖИТ 🏃"], correct: "СТОИТ 🛑" },
    { q: "На небе светит Луна и сияют звезды 🌙. Что делают космонавты?", choices: ["СПЯТ 😴", "КРИЧАТ 📢"], correct: "СПЯТ 😴" },
    { q: "Покажи стрелочку, которая смотрит НАПРАВО 👉", choices: ["👈", "👉"], correct: "👉" }
  ]
};

// ==========================================
// ГЛАВНЫЙ ЦЕНТР УПРАВЛЕНИЯ МИССИЯМИ
// ==========================================
document.getElementById('adventureBtn').onclick = nextMission;

function nextMission() {
  if (userState.battery <= 0) {
    setMood('sleep');
    speak("Капитан Амир, мои батареи разрядились! Мне нужно поспать на зарядке. А ты пока помоги бабуле или отдохни!");
    return;
  }

  // Тратим 4% батареи за миссию
  userState.battery = Math.max(0, userState.battery - 4);
  saveState();

  playSfx('listen');
  gameArea.innerHTML = '';

  // Сбалансированный выбор направления:
  const roll = Math.random();

  if (roll < 0.12) {
    runEmotionCheck();     // Эмоциональный термометр
  } else if (roll < 0.24) {
    runPhonicsTask();      // Фонематический слух
  } else if (roll < 0.36) {
    runLogicTask();        // Логика "Четвертый лишний"
  } else if (roll < 0.46) {
    runWorldSafetyTask();  // Окружающий мир и безопасность
  } else if (roll < 0.56) {
    runMotorRoute();       // Пальчиковый маршрут (моторика)
  } else if (roll < 0.68) {
    runRealQuest();        // Забота о семье (бабуля / сестра)
  } else if (roll < 0.78) {
    runSpeechDrill();      // Логопедия
  } else {
    runLearningTask();     // Буквы, счет, слоги
  }
}

// 1. Эмоциональный термометр
function runEmotionCheck() {
  speak("Капитан Амир, как твое настроение в каюте прямо сейчас?", () => {
    gameArea.innerHTML = `
      <button class="game-btn" onclick="handleEmotion('happy')">😃 Веселое</button>
      <button class="game-btn" onclick="handleEmotion('angry')">😠 Сердитое</button>
      <button class="game-btn" onclick="handleEmotion('tired')">🥺 Устал</button>
    `;
  });
}

function handleEmotion(mood) {
  gameArea.innerHTML = '';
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

// 2. Фонематический слух
function runPhonicsTask() {
  const item = database.phonics[Math.floor(Math.random() * database.phonics.length)];
  const choices = makeChoices(item.sound, database.letters);
  speak(`Слушай внимательно: ${item.emoji} ${item.word}! С какого звука начинается это слово?`, () => {
    renderButtons(choices, item.sound, `Верно! Слово ${item.word} начинается со звука ${item.sound}!`);
  });
}

// 3. Логика: Четвертый лишний
function runLogicTask() {
  const puzzle = database.logic[Math.floor(Math.random() * database.logic.length)];
  speak("Радар нашел странный предмет! Капитан, что здесь лишнее?", () => {
    gameArea.innerHTML = puzzle.items.map(item => 
      `<button class="game-btn" style="font-size:32px; padding:10px 16px;" onclick="checkLogicAnswer('${item}', '${puzzle.odd}', '${puzzle.hint}')">${item}</button>`
    ).join('');
  });
}

function checkLogicAnswer(selected, correct, hint) {
  if (selected === correct) {
    playSfx('success'); setMood('happy'); confetti({ particleCount: 70, spread: 60 });
    userState.stars += 2; saveState(); gameArea.innerHTML = '';
    speak("Браво, Капитан! Точно в цель! " + hint);
  } else {
    playSfx('virus'); setMood('virus');
    speak("Хм, подумай еще раз: какой предмет отличается от остальных?");
  }
}

// 4. Окружающий мир и безопасность
function runWorldSafetyTask() {
  const w = database.world[Math.floor(Math.random() * database.world.length)];
  speak(w.q, () => {
    renderButtons(w.choices, w.correct, "Точно! Это правило безопасности космонавтов!");
  });
}

// 5. Моторика: Звездный маршрут
let motorStep = 1;
function runMotorRoute() {
  motorStep = 1;
  speak("Капитан, проведи пальчиком по космическим маячкам по порядку: 1, потом 2, потом 3!", () => {
    renderMotorButtons();
  });
}

function renderMotorButtons() {
  gameArea.innerHTML = [1, 2, 3].map(num => `
    <button id="motorBtn${num}" class="game-btn" style="width:65px; height:65px; ${num < motorStep ? 'background:#10b981;' : ''}" onclick="touchMotorStep(${num})">${num} ⭐</button>
  `).join('');
}

function touchMotorStep(step) {
  if (step === motorStep) {
    playSfx('listen');
    motorStep++;
    if (motorStep > 3) {
      playSfx('success'); setMood('happy'); confetti({ particleCount: 70 });
      userState.stars += 1; saveState(); gameArea.innerHTML = '';
      speak("Отличная моторика! Маршрут проложен пальчиком на 100%!");
    } else {
      renderMotorButtons();
    }
  }
}

// 6. Базовые учебные миссии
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
  gameArea.innerHTML = choices.map(val => 
    `<button class="game-btn" onclick="checkAnswer('${val}', '${correct}', '${winMsg}')">${val}</button>`
  ).join('');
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

// 7. Квесты Семьи
function runRealQuest() {
  const q = database.quests[Math.floor(Math.random() * database.quests.length)];
  speak(q, () => {
    gameArea.innerHTML = `<button class="action-btn" onclick="finishQuest()">⭐ Выполнено, Бип!</button>`;
  });
}
function finishQuest() {
  playSfx('success'); setMood('happy'); confetti({ particleCount: 90, spread: 70 });
  userState.stars += 2; saveState(); gameArea.innerHTML = '';
  speak("Настоящий защитник дома! Бабуля и сестренка тобой гордятся!");
}

// 8. Логопедия
function runSpeechDrill() {
  const d = database.speech[Math.floor(Math.random() * database.speech.length)];
  speak(d.prompt + " Повтори: " + d.phrase, () => {
    gameArea.innerHTML = `<button class="action-btn" onclick="testSpeech('${d.target}')">🎤 Повторить чисто!</button>`;
  });
}

function testSpeech(target) {
  if (!recognition) return;
  playSfx('listen'); setMood('listen');
  robotText.innerText = "Слушаю каждую буковку...";
  try { recognition.start(); } catch(e){}
  recognition.onresult = (e) => {
    const text = e.results[0][0].transcript.toLowerCase();
    if (text.includes(target) || text.length > 5) {
      playSfx('success'); setMood('happy'); confetti({ particleCount: 70, spread: 60 });
      userState.stars += 1; saveState(); gameArea.innerHTML = '';
      speak("Рация звучит кристально чисто! Какая четкая речь!");
    } else {
      playSfx('virus'); setMood('virus');
      speak("Слышу помехи! Давай язычок потренируем еще разок!");
    }
  };
}

// ==========================================
// ДИАЛОГ С ИИ
// ==========================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
// ==========================================
// ДИАЛОГ С ИИ (АВТОМАТИЧЕСКИЙ ПОДБОР МОДЕЛИ)
// ==========================================
let workingModel = null; // Запомнит рабочую модель навсегда

if (recognition) {
  recognition.onresult = async (event) => {
    const text = event.results[0][0].transcript;
    setMood('think'); 
    robotText.innerText = "Связываюсь со спутником...";

    const prompt = `Ты Бип — добрый робот-исследователь, верный друг и наставник мальчика АМИРА (родился 30 ноября 2020 г.).
КОНТЕКСТ: Амир сейчас на Ранге ${userState.level} обучения, собрал ${userState.stars} звезд.
СЕМЬЯ: У Амира любимая БАБУЛЯ и СЕСТРЕНКА. НИКОГДА не упоминай маму! Амир — рыцарь и защитник дома.
ПЛОХИЕ СЛОВА: Если говорит мат/грубости — не ругай, назови это "ржавым вирусом" и предложи космическую замену ("Тысяча комет!").
ДЛИНА: 1-2 коротких простых предложения, по-детски восторженно.
Амир сказал: "${text}"`;

    try {
      const cleanKey = apiKey.trim();

      // ШАГ 1: Если мы еще не знаем точную модель вашего аккаунта — спрашиваем у Google список
      if (!workingModel) {
        robotText.innerText = "Настраиваю частоту...";
        const listRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
          headers: { 'x-goog-api-key': cleanKey }
        });
        const listData = await listRes.json();
        
        if (listData.models && listData.models.length > 0) {
          // Ищем модель со словом flash или любую умеющую отвечать на текст
          const found = listData.models.find(m => 
            m.supportedGenerationMethods && 
            m.supportedGenerationMethods.includes('generateContent') &&
            m.name.includes('flash')
          ) || listData.models.find(m => 
            m.supportedGenerationMethods && 
            m.supportedGenerationMethods.includes('generateContent')
          );

          if (found) {
            workingModel = found.name; // Например: "models/gemini-2.0-flash" или "models/gemini-1.5-flash-002"
            console.log("Успешно найдена модель:", workingModel);
          }
        }
      }

      // Если список не отдался, берем универсальный запасной вариант
      const modelToUse = workingModel || 'models/gemini-1.5-flash-latest';

      // ШАГ 2: Отправляем сообщение Амира в найденную модель
      robotText.innerText = "Бип думает...";
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelToUse}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      const reply = data.candidates[0].content.parts[0].text;
      
      if (reply.toLowerCase().includes("вирус") || reply.toLowerCase().includes("комет")) {
        playSfx('virus'); setMood('virus');
      }
      speak(reply);

    } catch(e) {
      workingModel = null; // сбрасываем при ошибке для повторного поиска
      robotText.innerText = "Ошибка: " + e.message;
      playSfx('virus'); setMood('virus');
      speak("Ой, ошибка: " + e.message);
    }
  };
}

// Ремонт Звездолета
document.getElementById('shipBtn').onclick = () => {
  const percent = Math.min(100, (userState.stars / 30) * 100);
  document.getElementById('shipBar').style.width = percent + '%';
  document.getElementById('shipStatus').innerText = `Собрано: ${userState.stars} ⭐. Звездолет готов на ${Math.round(percent)}%!`;
  document.getElementById('shipModal').style.display = 'flex';
};
function closeShipModal() { document.getElementById('shipModal').style.display = 'none'; }

// Настройки
let pressTimer;
const settingsBtn = document.getElementById('settingsBtn');
settingsBtn.addEventListener('pointerdown', () => {
  pressTimer = setTimeout(() => {
    document.getElementById('keyInput').value = apiKey;
    document.getElementById('settingsModal').style.display = 'flex';
  }, 3000);
});
settingsBtn.addEventListener('pointerup', () => clearTimeout(pressTimer));

function saveSettings() {
  apiKey = document.getElementById('keyInput').value.trim();
  localStorage.setItem('gemini_api_key', apiKey);
  document.getElementById('settingsModal').style.display = 'none';
  playSfx('success'); speak("Настройки сохранены!");
}
function resetBattery() {
  userState.battery = 100; saveState();
  document.getElementById('settingsModal').style.display = 'none';
  speak("Бип полностью заряжен и готов к приключениям!");
}
function closeSettings() { document.getElementById('settingsModal').style.display = 'none'; }

// Инициализация при старте
window.addEventListener('load', () => {
  updateUI();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
});