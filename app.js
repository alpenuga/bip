// Память устройства
let apiKey = localStorage.getItem('gemini_api_key') || '';

// ДЕНЬ РОЖДЕНИЯ КАПИТАНА АМИРА: 30 ноября 2020
const AMIR_BIRTH_YEAR = 2020;
const AMIR_BIRTH_MONTH = 11;
const AMIR_BIRTH_DAY = 30;

const robotText = document.getElementById('robotText');
const gameArea = document.getElementById('gameArea');
const eyeL = document.getElementById('eyeLeft');
const eyeR = document.getElementById('eyeRight');

// 1. Квесты для реального мира (семья, забота)
const heroQuests = [
  "Секретная миссия! Найди бабулю, крепко обними её и скажи: «Бабуля, ты самая лучшая!»",
  "Приказ Капитана Амира: отнеси 3 разбросанные вещи на их космическую базу!",
  "Задание по защите дома: сделай сестренке приятный сюрприз или рассмеши её!",
  "Операция «Чистая тарелка»: помоги бабуле, отнеси посуду в раковину после еды!",
  "Миссия силы: улыбнись в зеркало и покажи свои сильные мышцы защитника семьи!"
];

// 2. Логопедические чистоговорки
const speechDrills = [
  { sound: "Р", phrase: "Ра-ра-ра — во дворе гора!", prompt: "Заведи мотор ракеты язычком: Ра-ра-ра!" },
  { sound: "Р", phrase: "Ры-ры-ры — у Амира есть шары!", prompt: "Тянем язычок к небу: Ры-ры-ры!" },
  { sound: "Ш", phrase: "Ша-ша-ша — наша каша хороша!", prompt: "Шипи красиво, как космо-ветерок: Ша-ша-ша!" },
  { sound: "Л", phrase: "Ла-ла-ла — наша лодочка плыла!", prompt: "Прижми язычок к верхним зубкам: Ла-ла-ла!" },
  { sound: "Ж", phrase: "Жу-жу-жу — я на солнышке лежу!", prompt: "Пожужжи, как космический шмель: Жу-жу-жу!" }
];

// Проверка праздников при старте
window.addEventListener('load', () => {
  checkSpecialDates();
  // Регистрация PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(console.error);
  }
});

function checkSpecialDates() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();

  // Новый Год
  if ((currentMonth === 12 && currentDay === 31) || (currentMonth === 1 && currentDay === 1)) {
    celebrateHoliday("С Новым Годом, Капитан Амир! Ты стал сильнее и храбрее! Пусть этот год принесет тебе много космических побед! Обними скорее бабулю и сестренку!");
    return;
  }

  // День Рождения
  if (currentMonth === AMIR_BIRTH_MONTH && currentDay === AMIR_BIRTH_DAY) {
    const age = currentYear - AMIR_BIRTH_YEAR;
    celebrateHoliday(`УРА-А-А! Капитан Амир, сегодня 30 ноября — твой ДЕНЬ РОЖДЕНИЯ! Тебе исполнилось ${age} лет! Ты стал таким взрослым, сильным и умным! Бабуля и сестренка гордятся тобой, а я счастлив быть твоим верным роботом!`);
  }
}

function celebrateHoliday(message) {
  confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 } });
  setTimeout(() => confetti({ particleCount: 100, spread: 100, origin: { y: 0.4 } }), 1000);
  speak(message);
}

// Меню настроек для родителей (удержание 3 сек)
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
  speak("Настройки сохранены! Я готов служить Капитану Амиру!");
}

function closeSettings() {
  document.getElementById('settingsModal').style.display = 'none';
}

// Голос робота
function speak(text, callback) {
  window.speechSynthesis.cancel();
  robotText.innerText = text;
  
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU';
  utter.pitch = 1.35;
  utter.rate = 0.95;

  utter.onstart = () => setEyes('happy');
  utter.onend = () => {
    setEyes('normal');
    if (callback) callback();
  };
  window.speechSynthesis.speak(utter);
}

function setEyes(mode) {
  eyeL.className = 'eye';
  eyeR.className = 'eye';
  if(mode === 'happy') { eyeL.classList.add('happy'); eyeR.classList.add('happy'); }
  if(mode === 'blink') { eyeL.classList.add('blink'); eyeR.classList.add('blink'); }
  if(mode === 'virus') { eyeL.classList.add('virus'); eyeR.classList.add('virus'); }
}

setInterval(() => {
  setEyes('blink');
  setTimeout(() => setEyes('normal'), 200);
}, 4500);

// Диалог через микрофон (ИИ)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if(recognition) recognition.lang = 'ru-RU';

document.getElementById('talkBtn').onclick = () => {
  if(!apiKey) {
    alert("Взрослым: зажмите шестеренку на 3 сек в правом углу для настройки ключа!");
    return;
  }
  gameArea.innerHTML = '';
  robotText.innerText = "Капитан Амир, я слушаю тебя...";
  try { recognition.start(); } catch(e){}
};

if(recognition) {
  recognition.onresult = async (event) => {
    const text = event.results[0][0].transcript;
    robotText.innerText = "Думаю...";

    const prompt = `Ты Бип — добрый робот-исследователь, лучший друг мальчика по имени АМИР (он родился 30 ноября 2020 года). 
Обращайся к нему: "Капитан Амир" или "Амир".
ПРАВИЛА СЕМЬИ: У Амира есть любимая БАБУЛЯ и СЕСТРЕНКА. НИКОГДА и ни при каких обстоятельствах не упоминай маму! 
- Амир — главный рыцарь и защитник дома. Хвали его за помощь бабуле и заботу о сестре ("Бабуля будет тобой гордиться!", "Сестренка за таким братом как за стеной!").
ПЛОХИЕ СЛОВА ИЗ ЮТУБА: Если Амир произносит мат или грубые слова, НЕ ругай. Скажи, что это ржавые слова-вирусы, от них твои микросхемы искрят, и предложи космическую замену ("Тысяча комет!").
УПРЯМСТВО: Не читай нотаций. Превращай дела в испытания на скорость ("А сможешь со скоростью ракеты помочь бабуле?").
ФОРМАТ: 1-2 простых предложения. Говори по-детски восторженно.
Амир сказал: "${text}"`;

    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await res.json();
      
      if (data.error) throw new Error(data.error.message);

      const reply = data.candidates[0].content.parts[0].text;
      if(reply.toLowerCase().includes("вирус") || reply.toLowerCase().includes("комет")) {
        setEyes('virus');
      }
      speak(reply);
    } catch (e) {
      robotText.innerText = "Ошибка: " + e.message;
      speak("Ой, сбой связи, проверь API-ключ!");
    }
  };
}

// Квесты
document.getElementById('questBtn').onclick = () => {
  const q = heroQuests[Math.floor(Math.random() * heroQuests.length)];
  speak(q, () => {
    gameArea.innerHTML = `<button class="action-btn" onclick="completeQuest()">⭐ Выполнено, Бип!</button>`;
  });
};

function completeQuest() {
  confetti({ particleCount: 90, spread: 70 });
  gameArea.innerHTML = '';
  speak("Отличная работа, Капитан Амир! Бабуля и сестренка счастливы, что у них есть ты!");
}

// Логопедия
let currentDrill = null;
document.getElementById('speechBtn').onclick = () => {
  currentDrill = speechDrills[Math.floor(Math.random() * speechDrills.length)];
  speak(currentDrill.prompt + " Повтори: " + currentDrill.phrase, () => {
    gameArea.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size: 20px; color: #facc15; margin-bottom: 8px;">«${currentDrill.phrase}»</div>
        <button class="action-btn" style="background:#0284c7;" onclick="listenAmirSpeech()">🎤 Повторить чисто!</button>
      </div>
    `;
  });
};

function listenAmirSpeech() {
  if(!recognition) return;
  robotText.innerText = "Слушаю каждую буковку...";
  try { recognition.start(); } catch(e){}

  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript.toLowerCase();
    const target = currentDrill.sound.toLowerCase();

    if (spoken.includes(target) || spoken.length > 4) {
      confetti({ particleCount: 70, spread: 60 });
      gameArea.innerHTML = '';
      speak("Браво, Амир! Твоя космическая рация звучит кристально чисто!");
    } else {
      speak("Слышу помехи! Давай язычок потренируем еще разок, скажи четко!");
    }
  };
}

// Буквы
const letters = ['А', 'Б', 'О', 'У', 'М', 'К', 'И', 'С'];
document.getElementById('gameBtn').onclick = startLetterGame;

function startLetterGame() {
  const target = letters[Math.floor(Math.random() * letters.length)];
  const others = letters.filter(l => l !== target).sort(() => 0.5 - Math.random()).slice(0, 2);
  const choices = [target, ...others].sort(() => 0.5 - Math.random());

  speak(`Капитан Амир, найди букву ${target}?`, () => {
    gameArea.innerHTML = choices.map(char => 
      `<button class="letter-btn" onclick="checkLetter('${char}', '${target}')">${char}</button>`
    ).join('');
  });
}

function checkLetter(selected, target) {
  if(selected === target) {
    confetti({ particleCount: 60, spread: 60 });
    speak("Точно в цель! Это буква " + target + "! Ты молодец!", () => {
      setTimeout(startLetterGame, 1200);
    });
  } else {
    speak("Мимо! Попробуй другую букву!");
  }
}