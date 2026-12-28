// ==========================================
// СОСТОЯНИЕ АМИРА (Адаптивный профиль)
// ==========================================
let apiKey = localStorage.getItem('gemini_api_key') || '';
let userState = JSON.parse(localStorage.getItem('amir_state')) || {
  level: 1,           // 1: Буквы + счет 1-5; 2: Слоги + счет до 10; 3: Слова + арифметика; 4: Английский
  stars: 0,           // Звезды на ремонт корабля
  streak: 0,          // Подряд правильных ответов для повышения уровня
  battery: 100,       // Заряд энергии Бипа (%)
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
// ЗВУКОВОЙ ДВИЖОК РОБОТА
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
// ГЕНЕРАТОР ЗАДАНИЙ (АДАПТИВНЫЙ УЧИТЕЛЬ)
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
  ]
};

// Главная кнопка "Начать Миссию"
document.getElementById('adventureBtn').onclick = nextMission;

function nextMission() {
  // Проверка заряда батареи
  if (userState.battery <= 0) {
    setMood('sleep');
    speak("Капитан Амир, мои батареи разрядились! Мне нужно поспать на зарядке. А ты пока помоги бабуле или отдохни!");
    return;
  }

  // Расходуем 4% батареи за миссию
  userState.battery = Math.max(0, userState.battery - 4);
  saveState();

  playSfx('listen');
  gameArea.innerHTML = '';

  // Случайный выбор: Обучение (75%) или Квест/Логопедия (25%)
  const roll = Math.random();
  if (roll < 0.15) {
    runRealQuest();
  } else if (roll < 0.3) {
    runSpeechDrill();
  } else {
    runLearningTask();
  }
}

// 1. Учебные миссии по уровню Амира
function runLearningTask() {
  const lvl = userState.level;

  if (lvl === 1) {
    // УРОВЕНЬ 1: Буквы ИЛИ Счет предметов (1-5)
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
    // УРОВЕНЬ 2: Слоги ИЛИ Счет до 10
    if (Math.random() > 0.5) {
      const target = database.syllables[Math.floor(Math.random() * database.syllables.length)];
      const choices = makeChoices(target, database.syllables);
      speak(`Капитан, собери слог: ${target}!`, () => {
        renderButtons(choices, target, "Отличный слог!");
      });
    } else {
      const a = Math.floor(Math.random() * 4) + 1;
      const b = 1;
      const ans = a + b;
      const choices = makeChoices(ans, [2, 3, 4, 5, 6]);
      speak(`Было ${a} ракеты, прилетела еще ${b}. Сколько стало?`, () => {
        renderButtons(choices, ans, "Верно сосчитал!");
      });
    }
  }
  else if (lvl === 3) {
    // УРОВЕНЬ 3: Слова
    const target = database.words[Math.floor(Math.random() * database.words.length)];
    const choices = makeChoices(target, database.words);
    speak(`Прочитай секретное слово: ${target}!`, () => {
      renderButtons(choices, target, "Слово прочитано!");
    });
  }
  else {
    // УРОВЕНЬ 4: Английский язык
    const item = database.english[Math.floor(Math.random() * database.english.length)];
    const choices = makeChoices(item.word, database.english.map(e => e.word));
    speak(`Как на языке пришельцев сказать: ${item.ru}? Это ${item.word}!`, () => {
      renderButtons(choices, item.word, "Awesome! По-английски чисто!");
    });
  }
}

function makeChoices(correct, pool) {
  const others = pool.filter(x => x !== correct).sort(() => 0.5 - Math.random()).slice(0, 2);
  return [correct, ...others].sort(() => 0.5 - Math.random());
}

function renderButtons(choices, correct, winMsg) {
  gameArea.innerHTML = choices.map(val => 
    `<button class="game-btn" onclick="checkAnswer('${val}', '${correct}', '${winMsg}')">${val}</button>`
  ).join('');
}

function checkAnswer(selected, correct, winMsg) {
  if (String(selected) === String(correct)) {
    playSfx('success');
    setMood('happy');
    confetti({ particleCount: 70, spread: 60 });
    userState.stars += 1;
    userState.streak += 1;

    // Автоматическое повышение ранга за 6 правильных ответов подряд!
    if (userState.streak >= 6 && userState.level < 4) {
      userState.level += 1;
      userState.streak = 0;
      saveState();
      speak(`УРА! Капитан Амир повысил свой ранг до ${userState.level}! Открыты новые космические знания!`);
      return;
    }
    saveState();
    speak(winMsg + " Держи звезду в награду!");
  } else {
    playSfx('virus');
    setMood('virus');
    userState.streak = 0;
    saveState();
    speak("Мимо! Попробуй еще разок, Капитан!");
  }
}

// 2. Квесты
function runRealQuest() {
  const q = database.quests[Math.floor(Math.random() * database.quests.length)];
  speak(q, () => {
    gameArea.innerHTML = `<button class="action-btn" onclick="finishQuest()">⭐ Выполнено, Бип!</button>`;
  });
}
function finishQuest() {
  playSfx('success'); setMood('happy');
  confetti({ particleCount: 90, spread: 70 });
  userState.stars += 2;
  saveState();
  gameArea.innerHTML = '';
  speak("Настоящий защитник семьи! Бабуля и сестренка тобой гордятся!");
}

// 3. Логопедия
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
      playSfx('success'); setMood('happy');
      confetti({ particleCount: 70, spread: 60 });
      userState.stars += 1; saveState();
      gameArea.innerHTML = '';
      speak("Рация звучит кристально чисто! Какая четкая речь!");
    } else {
      playSfx('virus'); setMood('virus');
      speak("Слышу помехи! Давай язычок потренируем еще разок!");
    }
  };
}

// ==========================================
// ДИАЛОГ С ИИ (С учетом уровня и ранга Амира)
// ==========================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) recognition.lang = 'ru-RU';

document.getElementById('talkBtn').onclick = () => {
  if (!apiKey) {
    alert("Взрослым: зажмите шестеренку на 3 сек для настройки ключа!");
    return;
  }
  playSfx('listen'); setMood('listen');
  gameArea.innerHTML = '';
  robotText.innerText = "Слушаю тебя, Капитан Амир...";
  try { recognition.start(); } catch(e){}
};

if (recognition) {
  recognition.onresult = async (event) => {
    const text = event.results[0][0].transcript;
    setMood('think'); robotText.innerText = "Думаю...";

    const prompt = `Ты Бип — добрый робот-исследователь, верный друг и наставник мальчика АМИРА (родился 30 ноября 2020 г.).
КОНТЕКСТ: Амир сейчас на Ранге ${userState.level} обучения, собрал ${userState.stars} звезд.
СЕМЬЯ: У Амира любимая БАБУЛЯ и СЕСТРЕНКА. НИКОГДА не упоминай маму! Амир — рыцарь и защитник дома.
ПЛОХИЕ СЛОВА: Если говорит мат/грубости — не ругай, назови это "ржавым вирусом" и предложи космическую замену ("Тысяча комет!").
ДЛИНА: 1-2 коротких предложения, по-детски восторженно.
Амир сказал: "${text}"`;

    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await res.json();
      const reply = data.candidates[0].content.parts[0].text;
      if (reply.toLowerCase().includes("вирус") || reply.toLowerCase().includes("комет")) {
        playSfx('virus'); setMood('virus');
      }
      speak(reply);
    } catch(e) {
      robotText.innerText = "Ошибка: " + e.message;
      playSfx('virus'); setMood('virus');
      speak("Ой, сбой связи, проверь API-ключ!");
    }
  };
}

// Ремонт Корабля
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

// Инициализация при загрузке
window.addEventListener('load', () => {
  updateUI();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
});