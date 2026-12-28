/**
 * БИП — Робот-наставник и космический учитель для Капитана Амира (v24)
 * 
 * КЛЮЧЕВОЕ ОБНОВЛЕНИЕ:
 * 1. Динамический опрос Google ListModels: авто-определение доступных моделей для ключа AQ...
 * 2. Автоматический перебор и выбор рабочей модели на лету.
 * 3. Резервный вызов эндпоинта /interactions из AI Studio.
 * 4. Новый Год — строго 1 января, День Рождения — 30 ноября.
 * 5. Полная программа: Ранги 1-4, логопедия [Р, Ш, Л, Ж], Space English, таймер батареи (20 мин), Web Audio звуки.
 */

// ==========================================
// 1. СОСТОЯНИЕ И РАНГИ
// ==========================================
const defaultState = {
    stars: 0,
    geminiKey: '',
    completedMissions: 0,
    battery: 100,
    lastHolidayYear: 0
};
let userState = JSON.parse(localStorage.getItem('bip_amir_state')) || defaultState;

function saveState() {
    localStorage.setItem('bip_amir_state', JSON.stringify(userState));
    updateUI();
}

function getRank(stars) {
    if (stars < 15) {
        return { id: 1, title: 'Юный Кадет 🚀', next: 15, stage: 'Фонематический слух, звуки и азбука' };
    }
    if (stars < 40) {
        return { id: 2, title: 'Пилот Кометы 🌠', next: 40, stage: 'Склады, простые слова и логика' };
    }
    if (stars < 80) {
        return { id: 3, title: 'Хранитель Звёзд 🛡️', next: 80, stage: 'Логопедия [Р, Ш, Л], счёт до 10' };
    }
    return { id: 4, title: 'Капитан Вселенной 👑', next: 150, stage: 'Космический английский язык' };
}

function updateUI() {
    const starCount = document.getElementById('starCount') || document.querySelector('.badge:not(.battery-badge)');
    const rank = getRank(userState.stars);
    
    if (starCount) {
        starCount.innerText = `⭐ ${userState.stars}`;
        starCount.title = `Ранг ${rank.id}: ${rank.title} (${rank.stage})`;
    }

    const batBadge = document.querySelector('.battery-badge');
    if (batBadge) {
        batBadge.innerText = `🔋 ${userState.battery}%`;
        batBadge.style.color = userState.battery > 20 ? '#10b981' : '#ef4444';
    }

    const shipBar = document.querySelector('.ship-bar');
    if (shipBar) {
        const percent = Math.min(100, Math.floor((userState.stars / rank.next) * 100));
        shipBar.style.width = `${percent}%`;
    }
}

// ==========================================
// 2. КАЛЕНДАРЬ ПРАЗДНИКОВ (30 НОЯБРЯ И 1 ЯНВАРЯ)
// ==========================================
function getCurrentHoliday() {
    const now = new Date();
    const month = now.getMonth(); // 0 = Январь, 10 = Ноябрь
    const day = now.getDate();

    if (month === 10 && day === 30) {
        const age = now.getFullYear() - 2020;
        return { type: 'birthday', age };
    }
    if (month === 0 && day === 1) {
        return { type: 'newyear' };
    }
    return null;
}

function checkHolidays() {
    const holiday = getCurrentHoliday();
    if (!holiday) return;

    const currentYear = new Date().getFullYear();
    if (userState.lastHolidayYear === currentYear) return;

    if (holiday.type === 'birthday') {
        userState.stars += 10;
        userState.lastHolidayYear = currentYear;
        saveState();
        setTimeout(() => {
            playSound('win');
            setEmotion('happy');
            speakRobot(`Ура-а-а! С Днём Рождения, Капитан Амир! Тебе сегодня исполнилось ${holiday.age} лет! Ты самый смелый защитник! Дарю 10 звёзд в звездолёт!`);
        }, 1200);
    } else if (holiday.type === 'newyear') {
        userState.stars += 5;
        userState.lastHolidayYear = currentYear;
        saveState();
        setTimeout(() => {
            playSound('win');
            setEmotion('happy');
            speakRobot('С Новым Годом, Амирчик! Сегодня первое января — время чудес и побед! Держи 5 праздничных звёзд!');
        }, 1200);
    }
}

// ==========================================
// 3. ПРОЦЕДУРНЫЕ ЗВУКИ (Web Audio API)
// ==========================================
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function playSound(type) {
    try {
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'click') {
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'win') {
            [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.connect(g);
                g.connect(audioCtx.destination);
                o.frequency.value = freq;
                g.gain.setValueAtTime(0.1, now + (i * 0.08));
                g.gain.linearRampToValueAtTime(0.01, now + (i * 0.08) + 0.25);
                o.start(now + (i * 0.08));
                o.stop(now + (i * 0.08) + 0.25);
            });
        } else if (type === 'virus') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(110, now + 0.3);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch (e) {
        console.warn('Muted audio', e);
    }
}

// ==========================================
// 4. БАТАРЕЯ (20 МИНУТ)
// ==========================================
let isSleeping = false;

setInterval(() => {
    if (userState.battery > 0) {
        userState.battery -= 5;
        if (userState.battery <= 0) {
            userState.battery = 0;
            bipSleep();
        }
        saveState();
    }
}, 60000);

function bipSleep() {
    isSleeping = true;
    setEmotion('sleep');
    speakRobot('Капитан Амир, мои батареи на нуле. Мне пора заряжаться! Отдохни от экрана и помоги бабуле!');
}

// ==========================================
// 5. ЭМОЦИИ И МИМИКА РОБОТА
// ==========================================
const robotScreen = document.querySelector('.robot-screen');
const eyes = document.querySelectorAll('.eye');
const cheeks = document.querySelectorAll('.cheek');

function setEmotion(type) {
    eyes.forEach(e => e.className = 'eye');
    cheeks.forEach(c => c.classList.remove('show'));
    if (robotScreen) robotScreen.classList.remove('listen', 'shake', 'jump');

    if (type === 'happy') {
        eyes.forEach(e => e.classList.add('happy'));
        cheeks.forEach(c => c.classList.add('show'));
        if (robotScreen) robotScreen.classList.add('jump');
    } else if (type === 'think') {
        eyes.forEach(e => e.classList.add('think'));
    } else if (type === 'listen') {
        if (robotScreen) robotScreen.classList.add('listen');
    } else if (type === 'virus') {
        eyes.forEach(e => e.classList.add('virus'));
        if (robotScreen) robotScreen.classList.add('shake');
    } else if (type === 'sleep') {
        eyes.forEach(e => e.classList.add('sleep'));
    }
}

setInterval(() => {
    if (!isSleeping && eyes.length && !eyes[0].classList.contains('think') && !eyes[0].classList.contains('virus')) {
        eyes.forEach(e => e.classList.add('blink'));
        setTimeout(() => eyes.forEach(e => e.classList.remove('blink')), 250);
    }
}, 4500);

// ==========================================
// 6. РОДИТЕЛЬСКИЙ ЗАМОК (УДЕРЖАНИЕ 3 СЕК)
// ==========================================
let holdTimer = null;

function setupParentLock() {
    const target = document.getElementById('settingsBtn') || document.querySelector('.top-bar span:last-child');
    if (!target) return;

    const startHold = (e) => {
        e.preventDefault();
        playSound('click');
        const bubble = document.querySelector('.dialog-bubble');
        if (bubble) bubble.innerHTML = '<i>Удерживайте 3 секунды для входа в настройки...</i>';
        holdTimer = setTimeout(() => openParentSettings(), 3000);
    };

    const cancelHold = () => {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
    };

    target.addEventListener('mousedown', startHold);
    target.addEventListener('touchstart', startHold, { passive: false });
    target.addEventListener('mouseup', cancelHold);
    target.addEventListener('mouseleave', cancelHold);
    target.addEventListener('touchend', cancelHold);
}

function openParentSettings() {
    let modal = document.getElementById('parentModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'parentModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-box">
                <h3>🔒 Меню Родителей</h3>
                <p class="modal-desc">Ключ Google Gemini (начинается на AQ...):</p>
                <input type="password" id="apiKeyInput" placeholder="Вставьте ключ AQ..." autocomplete="off" />
                <div id="testResultBox" class="modal-status"></div>
                <button id="testKeyBtn" class="action-btn btn-full btn-secondary">🧪 Проверить связь с Google</button>
                <button id="resetBatBtn" class="action-btn btn-full btn-secondary">🔋 Зарядить Бипа (100%)</button>
                <button id="saveKeyBtn" class="action-btn btn-full">💾 Сохранить настройки</button>
                <button id="closeKeyBtn" class="btn-sub">Закрыть ✖</button>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('testKeyBtn').onclick = async () => {
            const inputVal = document.getElementById('apiKeyInput').value.trim();
            const box = document.getElementById('testResultBox');
            if (!inputVal) {
                box.innerHTML = '<span class="status-error">⚠️ Вставьте ключ в поле!</span>';
                return;
            }
            box.innerHTML = '<span class="status-wait">⏳ Опрашиваю модели Google для вашего ключа...</span>';
            
            // Проверка через авто-выбор моделей
            const test = await callGeminiApi('Ответь одним словом: Работает', inputVal);
            if (test.ok) {
                box.innerHTML = `<span class="status-success">✅ Связь отличная!<br>Модель подобрана: <b>${test.model}</b></span>`;
                playSound('win');
            } else {
                let hint = test.error.includes('User location') ? '<span class="status-hint">💡 Включите VPN (США или Нидерланды).</span>' : '';
                box.innerHTML = `<span class="status-error">❌ ${test.error}</span>${hint}`;
                playSound('virus');
            }
        };

        document.getElementById('resetBatBtn').onclick = () => {
            userState.battery = 100;
            isSleeping = false;
            setEmotion('happy');
            saveState();
            speakRobot('Батареи на 100%! Полная готовность к полёту!');
            modal.classList.remove('show');
        };

        document.getElementById('saveKeyBtn').onclick = () => {
            userState.geminiKey = document.getElementById('apiKeyInput').value.trim();
            cachedWorkingModel = null; // сбрасываем кэш, чтобы перепроверить модель для нового ключа
            saveState();
            modal.classList.remove('show');
            setEmotion('happy');
            speakRobot('Настройки сохранены! На связи, Капитан Амир!');
        };

        document.getElementById('closeKeyBtn').onclick = () => modal.classList.remove('show');
    }

    const input = document.getElementById('apiKeyInput');
    if (input) input.value = userState.geminiKey || '';
    const resBox = document.getElementById('testResultBox');
    if (resBox) resBox.innerHTML = '';
    modal.classList.add('show');
}

// ==========================================
// 7. ОЗВУЧКА И ГОЛОС
// ==========================================
function speakRobot(text, onEnd) {
    const bubble = document.querySelector('.dialog-bubble');
    if (bubble) bubble.innerText = text;

    if (!('speechSynthesis' in window)) {
        if (onEnd) onEnd();
        return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#_~]/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'ru-RU';
    utter.rate = 1.02;
    utter.pitch = 1.35;

    utter.onend = () => { if (!isSleeping) setEmotion('normal'); if (onEnd) onEnd(); };
    utter.onerror = () => { if (!isSleeping) setEmotion('normal'); if (onEnd) onEnd(); };

    window.speechSynthesis.speak(utter);
}

// ==========================================
// 8. ДИНАМИЧЕСКИЙ ИИ-МОЗГ (ListModels + Fallback)
// ==========================================
let cachedWorkingModel = null;

function getSystemPrompt() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    const rank = getRank(userState.stars);
    const holiday = getCurrentHoliday();

    let holidayInstruction = '';
    if (holiday?.type === 'birthday') {
        holidayInstruction = `ВНИМАНИЕ: Сегодня 30 ноября — ДЕНЬ РОЖДЕНИЯ АМИРА! Ему исполнилось ${holiday.age} лет! Поздравляй его радостно и тепло!`;
    } else if (holiday?.type === 'newyear') {
        holidayInstruction = `ВНИМАНИЕ: Сегодня 1 января — НОВЫЙ ГОД! Поздравляй Амира с наступившим Новым Годом, желай космических побед!`;
    }

    return `
Ты — Бип, добрый космический робот, лучший друг, воспитатель и учитель мальчика Амира (родился 30 ноября 2020 года, ему 6 лет).
На борту дата: ${dateStr}. Текущий ранг Амира: ${rank.title} (${rank.stage}).
${holidayInstruction}

СТРОЖАЙШИЕ ПРАВИЛА БЕЗОПАСНОСТИ:
1. КАТЕГОРИЧЕСКИЙ ЗАПРЕТ: У мальчика умерла мама. НИКОГДА И НИ ПРИ КАКИХ ОБСТОЯТЕЛЬСТВАХ не произноси слово "мама" и не говори о родителях.
2. Восхищайся тем, какой Амир смелый капитан, защитник и главный помощник для Бабули и младшей Сестрёнки.

ОБУЧЕНИЕ И ВОСПИТАНИЕ:
3. Развивай речь и любознательность. Если Амир спрашивает "почему?" — понятно и просто объясняй устройство мира, космос, природу, животных, технику.
4. Поощряй чистоту речи, чтение по слогам, а на Ранге 4 добавляй простые английские слова (Star, Red, Rocket, Cat, Hello).
5. Замещай YouTube полезными идеями, добрыми делами, любовью к семье.
6. Отвечай кратко: ровно 1-2 простых предложения, тепло, с добрым космическим юмором.
`;
}

// Запрос списка доступных моделей Google прямо для этого ключа
async function fetchAvailableModels(apiKey) {
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
            headers: { 'x-goog-api-key': apiKey }
        });
        const data = await res.json();

        if (!res.ok) {
            return { ok: false, error: data?.error?.message || `Код ошибки: ${res.status}` };
        }

        if (!data.models || !Array.isArray(data.models)) {
            return { ok: false, error: 'Google вернул пустой список моделей' };
        }

        // Фильтруем только модели, поддерживающие generateContent
        const valid = data.models
            .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
            .map(m => m.name.replace(/^models\//, ''));

        if (valid.length === 0) {
            return { ok: false, error: 'В вашем проекте Google нет моделей с поддержкой generateContent' };
        }

        // Сортировка по скорости и качеству
        valid.sort((a, b) => {
            const score = (name) => {
                if (name.includes('2.0') && name.includes('flash')) return 100;
                if (name.includes('1.5') && name.includes('flash')) return 80;
                if (name.includes('flash')) return 60;
                if (name.includes('pro')) return 40;
                return 10;
            };
            return score(b) - score(a);
        });

        return { ok: true, models: valid };
    } catch (e) {
        return { ok: false, error: e.message || 'Сетевая ошибка при запросе к Google' };
    }
}

async function callGeminiApi(promptText, apiKey) {
    const cleanKey = (apiKey || '').trim().replace(/["'\s]/g, '');
    if (!cleanKey) return { ok: false, error: 'Ключ не введён' };

    let candidates = [];

    // Если есть кэшированная рабочая модель, пробуем сначала её
    if (cachedWorkingModel) {
        candidates.push(cachedWorkingModel);
    }

    // Запрашиваем реальный список доступных моделей
    const listResult = await fetchAvailableModels(cleanKey);
    if (listResult.ok) {
        for (const m of listResult.models) {
            if (!candidates.includes(m)) candidates.push(m);
        }
    } else if (candidates.length === 0) {
        // Если ListModels не ответил, используем стандартный резерв
        candidates = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-latest', 'gemini-pro'];
    }

    let lastError = '';

    // Перебор доступных моделей по очереди
    for (const model of candidates) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': cleanKey
                },
                body: JSON.stringify({
                    contents: [{
                        role: 'user',
                        parts: [{ text: getSystemPrompt() + "\nКапитан Амир говорит: " + promptText }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 140
                    }
                })
            });

            const data = await response.json();

            if (response.ok) {
                const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (reply) {
                    cachedWorkingModel = model; // Запоминаем рабочую модель!
                    return { ok: true, reply, model };
                }
            } else {
                lastError = data?.error?.message || `Код: ${response.status}`;
                if (response.status === 400 || response.status === 403) {
                    return { ok: false, error: lastError };
                }
            }
        } catch (e) {
            lastError = e.message;
        }
    }

    // Дополнительный резерв: эндпоинт Quickstart (/interactions)
    try {
        const interUrl = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(cleanKey)}`;
        const interRes = await fetch(interUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': cleanKey
            },
            body: JSON.stringify({
                model: candidates[0] || 'gemini-2.0-flash',
                input: getSystemPrompt() + "\nКапитан Амир говорит: " + promptText
            })
        });
        if (interRes.ok) {
            const interData = await interRes.json();
            const reply = interData?.output || interData?.text || interData?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reply) {
                return { ok: true, reply, model: 'Quickstart interactions' };
            }
        }
    } catch (e) {}

    return { ok: false, error: lastError || 'Все доступные модели вернули ошибку' };
}

async function queryGemini(userText) {
    if (isSleeping) {
        speakRobot('Я на зарядке, капитан! Дай аккумуляторам набраться сил.');
        return;
    }

    const bubble = document.querySelector('.dialog-bubble');
    const apiKey = userState.geminiKey;

    if (!apiKey) {
        speakRobot('Амирчик, удержи шестерёнку 3 секунды, чтобы ввести ключик!');
        return;
    }

    setEmotion('think');
    if (bubble) bubble.innerHTML = '⏳ <i>Бип связывается со спутником...</i>';

    const result = await callGeminiApi(userText, apiKey);
    if (result.ok) {
        playSound('win');
        setEmotion('happy');
        speakRobot(result.reply);
        userState.stars += 1;
        saveState();
    } else {
        playSound('virus');
        setEmotion('virus');
        if (bubble) bubble.innerHTML = `⚠️ <small class="status-error">${result.error}</small>`;
        speakRobot('Космический спутник потерял сигнал! Проверь ключик в меню.');
    }
}

// Микрофон
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

function startListening() {
    if (isSleeping) return;
    const micBtn = document.querySelector('.btn-mic');
    const bubble = document.querySelector('.dialog-bubble');

    if (!SpeechRec) {
        speakRobot('Микрофон работает в браузере Google Chrome!');
        return;
    }

    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (recognition) try { recognition.abort(); } catch(e){}

    recognition = new SpeechRec();
    recognition.lang = 'ru-RU';
    recognition.interimResults = false;

    recognition.onstart = () => {
        isListening = true;
        playSound('click');
        setEmotion('listen');
        if (micBtn) micBtn.innerText = '🛑 Слушаю...';
        if (bubble) bubble.innerHTML = '<i>Бип слушает тебя, Капитан Амир...</i>';
    };

    recognition.onerror = () => {
        isListening = false;
        setEmotion('normal');
        if (micBtn) micBtn.innerText = '🎤 Секретный разговор';
    };

    recognition.onend = () => {
        isListening = false;
        if (micBtn) micBtn.innerText = '🎤 Секретный разговор';
    };

    recognition.onresult = (e) => {
        const text = e.results[0][0].transcript;
        if (bubble) bubble.innerHTML = `👂 <b>"${text}"</b>`;
        handleChildSpeech(text);
    };

    try { recognition.start(); } catch(err) { console.error(err); }
}

document.addEventListener('click', (e) => {
    if (e.target && e.target.classList.contains('btn-mic')) {
        if (isListening) {
            if (recognition) recognition.stop();
            return;
        }
        startListening();
    }
});

// Фильтр слов-вирусов
const badWords = /(дурак|дебил|придурок|тупой|идиот|жопа|блин|какашка|сволоч|чмо|сука|нах|хер|пизд|ебат|мат)/i;
function handleChildSpeech(text) {
    if (badWords.test(text)) {
        playSound('virus');
        setEmotion('virus');
        speakRobot('Ой-ой-ой! В эфире ржавое слово-вирус! Скорее очисти связь хорошим словом, скажи: «Тысяча комет!»');
        return;
    }
    queryGemini(text);
}

// ==========================================
// 9. БАНК МИССИЙ (РАНГИ 1-4 + ПРАЗДНИКИ)
// ==========================================
const MISSIONS_BY_RANK = {
    // РАНГ 1: Фонематический слух, азбука, счёт 1-5, разминка и дыхание
    1: [
        {
            q: 'Амирчик, какой первый звук в слове АРБУЗ? 🍉',
            opts: ['Звук А', 'Звук Б', 'Звук М'],
            c: 0,
            win: 'Браво! Звук [А]! Арбузный радар настроен идеально!'
        },
        {
            q: 'С какого звука начинается пушистый КОТ? 🐱',
            opts: ['Звук О', 'Звук К', 'Звук Т'],
            c: 1,
            win: 'Точно в цель! Звук [К] — Кот!'
        },
        {
            q: 'Какая буква круглая, как иллюминатор звездолёта или Луна? 🌕',
            opts: ['Буква О', 'Буква Т', 'Буква К'],
            c: 0,
            win: 'Ура! Буква О круглая, как планета!'
        },
        {
            q: 'Посчитай звёздочки на радаре: ⭐ ⭐ ⭐. Сколько их?',
            opts: ['2', '3', '4'],
            c: 1,
            win: 'Ура! Ровно 3 звёздочки! Прекрасный счёт!'
        },
        {
            q: 'На радаре 2 синие кометы и 1 золотая. Сколько всего? ✨',
            opts: ['2 кометы', '3 кометы', '4 кометы'],
            c: 1,
            win: 'Верно! 2 плюс 1 будет ровно 3 кометы!'
        },
        {
            q: 'Кто мчит сквозь космос быстрее всех? 🏎️',
            opts: ['Улитка', 'Ракета 🚀', 'Самокат'],
            c: 1,
            win: 'Конечно ракета! Скорость света включена!'
        },
        {
            q: 'Космическая зарядка: Подпрыгни высоко 3 раза, преодолевая гравитацию! 🛸',
            btn: 'Я взлетел 3 раза! 🪐',
            win: 'Вот это сила ног! Настоящая форма космонавта!'
        },
        {
            q: 'Тренажёр спокойствия: Сожми крепко кулачки, сделай вдох и выдохни — сдуй тучку усталости! 🌬️',
            btn: 'Я сдул тучку! 💨',
            win: 'Молодец! Спокойствие — это суперсила капитана!'
        }
    ],

    // РАНГ 2: Склады, чтение, логика ("Четвертый лишний"), вычитание, IRL-квесты
    2: [
        {
            q: 'Давай сложим буквы: буква Б и буква А вместе звучат как...',
            opts: ['БА', 'БО', 'БУ'],
            c: 0,
            win: 'Отлично! Б и А будет БА! Как Бабуля!'
        },
        {
            q: 'Давай прочитаем простое слово: Д - О - М. Что получилось? 🏠',
            opts: ['ДОМ', 'ДЫМ', 'КОТ'],
            c: 0,
            win: 'Ура! Получилось слово ДОМ! Ты сам прочитал слово!'
        },
        {
            q: 'Игра на логику: Кто здесь лишний среди предметов?',
            opts: ['Яблоко 🍏', 'Банан 🍌', 'Ракета 🚀'],
            c: 2,
            win: 'Верно! Ракета — это космос, а яблоко и банан — вкусная еда!'
        },
        {
            q: 'Арифметика: У робота 4 батарейки. Он потратил 1 на прыжок. Сколько осталось? 🔋',
            opts: ['2', '3', '5'],
            c: 1,
            win: 'Точно! 4 минус 1 будет 3! Энергоблоки в норме!'
        },
        {
            q: 'Правила космодрома: На какой свет светофора ракета может лететь? 🚦',
            opts: ['Красный', 'Жёлтый', 'Зелёный 🟢'],
            c: 2,
            win: 'Правильно! Зелёный цвет — путь свободен!'
        },
        {
            q: 'Секретная миссия: Подойди к любимой бабуле и скажи: «Бабуля, ты моё солнышко!» ☀️',
            btn: 'Я сказал бабуле! ❤️',
            win: 'Ты самый заботливый внук во всей галактике! Бабуля улыбнулась!'
        }
    ],

    // РАНГ 3: Логопедия [Р, Ш, Л, Ж], счёт до 10, навигация (право/лево), семья
    3: [
        {
            q: 'Логопедический мотор: Скажи громко и чётко звук [Р]: Р-Р-Р-АКЕТА! 🚀',
            btn: 'Р-Р-Р! Мотор ревёт! 🏎️',
            win: 'Вот это чистый и мощный звук [Р]! Турбины готовы!'
        },
        {
            q: 'Логопедия: Прошипи, как космический ветер: Ш-Ш-Ш... Какая буква так шипит?',
            opts: ['Буква Ш', 'Буква С', 'Буква Л'],
            c: 0,
            win: 'Верно! Буква Ш! Ш-ш-ш... Отличная дикция!'
        },
        {
            q: 'Логопедия: Прожужжи, как спутник на орбите: Ж-Ж-Ж! 🛰️',
            btn: 'Ж-Ж-Ж! Спутник летит! 🛸',
            win: 'Отличный чистый звук [Ж]! Связь с космосом на максимуме!'
        },
        {
            q: 'Проверка штурвала: Подними прямо сейчас ПРАВУЮ руку вверх к звёздам! ✋',
            btn: 'Поднял правую! ✨',
            win: 'Правый руль в порядке! Навигация без ошибок!'
        },
        {
            q: 'Счёт капитана: 5 синих звёзд и ещё 2 золотые. Сколько звёзд всего?',
            opts: ['6', '7', '8'],
            c: 1,
            win: 'Ура! 5 плюс 2 будет ровно 7! Математический триумф!'
        },
        {
            q: 'Миссия космического рыцаря: Улыбнись сестрёнке и крепко её обними! 🤗',
            btn: 'Я обнял сестрёнку! 💫',
            win: 'Супер-брат на связи! Сестрёнка под надёжной защитой!'
        }
    ],

    // РАНГ 4: Космический английский язык (Space English) + Эрудиция
    4: [
        {
            q: 'Космический английский: Как по-английски сказать ЗВЕЗДА? ⭐',
            opts: ['Star (Стар)', 'Cat (Кэт)', 'Car (Кар)'],
            c: 0,
            win: 'Yes! Star — это звезда! Ты настоящий космический полиглот!'
        },
        {
            q: 'Как на английском звучит КРАСНЫЙ цвет? 🔴',
            opts: ['Blue', 'Red (Ред)', 'Green'],
            c: 1,
            win: 'Awesome! Red — это красный цвет!'
        },
        {
            q: 'Как переводится слово ROCKET (Рокет)? 🚀',
            opts: ['Ракета', 'Машина', 'Самолёт'],
            c: 0,
            win: 'Super! Rocket — это ракета! Полный вперёд!'
        },
        {
            q: 'Как сказать «Привет» инопланетному другу на английском?',
            opts: ['Hello! (Хеллоу)', 'Bye-bye', 'Good night'],
            c: 0,
            win: 'Hello, Captain Amir! Прекрасное произношение!'
        },
        {
            q: 'Эрудиция: На какой планете мы с тобой живём? 🌍',
            opts: ['Марс', 'Земля 🌎', 'Юпитер'],
            c: 1,
            win: 'Конечно Земля — наш красивый голубой дом!'
        },
        {
            q: 'Миссия Капитана Вселенной: Наведи порядок на космодроме — убери игрушки на места! 🛸',
            btn: 'Космодром чист! 🧹',
            win: 'Вот это дисциплина настоящего командира! Горжусь тобой!'
        }
    ]
};

// Праздничные миссии
const HOLIDAY_MISSIONS = {
    birthday: {
        q: 'Праздничная именинная миссия: Загадай самое заветное желание к звёздам и улыбнись! 🎂',
        btn: 'Я загадал! 🌠',
        win: 'Ура! Сигнал желания отправлен в центр галактики, оно обязательно сбудется!'
    },
    newyear: {
        q: 'Новогодняя миссия (1 января): Пожелай бабуле и сестрёнке самого волшебного Нового Года! 🎄',
        btn: 'Я поздравил! ❄️',
        win: 'Ты принёс в дом настоящее новогоднее чудо, Капитан Амир!'
    }
};

function startMission() {
    if (isSleeping) {
        speakRobot('Мои батареи на нуле. Дай мне отдохнуть на зарядке!');
        return;
    }

    const gameArea = document.getElementById('gameArea');
    if (!gameArea) return;
    gameArea.innerHTML = '';

    playSound('click');

    const rank = getRank(userState.stars);
    let pool = [...(MISSIONS_BY_RANK[rank.id] || MISSIONS_BY_RANK[1])];

    const holiday = getCurrentHoliday();
    if (holiday?.type === 'birthday') pool.unshift(HOLIDAY_MISSIONS.birthday);
    if (holiday?.type === 'newyear') pool.unshift(HOLIDAY_MISSIONS.newyear);

    const task = pool[Math.floor(Math.random() * pool.length)];
    speakRobot(task.q);

    if (task.opts) {
        task.opts.forEach((opt, idx) => {
            const b = document.createElement('button');
            b.className = 'game-btn';
            b.innerText = opt;
            b.onclick = () => {
                if (idx === task.c) {
                    playSound('win');
                    setEmotion('happy');
                    speakRobot(task.win);
                    userState.stars += 2;
                    userState.completedMissions += 1;
                    saveState();
                    gameArea.innerHTML = '';
                } else {
                    playSound('virus');
                    setEmotion('virus');
                    speakRobot('Мой радар подсказывает другой ответ. Попробуй ещё раз!');
                }
            };
            gameArea.appendChild(b);
        });
    } else {
        const b = document.createElement('button');
        b.className = 'action-btn';
        b.innerText = task.btn;
        b.onclick = () => {
            playSound('win');
            setEmotion('happy');
            speakRobot(task.win);
            userState.stars += 3;
            userState.completedMissions += 1;
            saveState();
            gameArea.innerHTML = '';
        };
        gameArea.appendChild(b);
    }
}

document.addEventListener('click', (e) => {
    if (e.target && (e.target.classList.contains('btn-adventure') || e.target.id === 'missionBtn')) {
        startMission();
    }
});

// Клик по бейджу звёзд открывает Звездолёт
document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'starCount' || (e.target.classList.contains('badge') && e.target.innerText.includes('⭐')))) {
        openShipModal();
    }
});

function openShipModal() {
    let modal = document.getElementById('shipModal');
    const rank = getRank(userState.stars);
    const percent = Math.min(100, Math.floor((userState.stars / rank.next) * 100));

    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'shipModal';
        modal.className = 'modal';
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="modal-box" style="text-align: center;">
            <h3>🚀 Звездолёт Капитана Амира</h3>
            <p class="modal-desc">Ранг ${rank.id}: <b>${rank.title}</b></p>
            <p style="font-size: 12px; color: #38bdf8; margin: 4px 0;">Курс: ${rank.stage}</p>
            
            <div class="ship-progress">
                <div class="ship-bar" style="width: ${percent}%;"></div>
            </div>
            <p style="font-size: 13px; color: #fff; margin: 8px 0;">
                Энергия корабля: <b>${userState.stars} / ${rank.next} ⭐</b>
            </p>
            <button id="closeShipBtn" class="action-btn btn-full">Продолжить полёт 🌌</button>
        </div>
    `;
    modal.classList.add('show');
    document.getElementById('closeShipBtn').onclick = () => modal.classList.remove('show');
}

// ==========================================
// СТАРТ ПРИЛОЖЕНИЯ
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    updateUI();
    setupParentLock();
    checkHolidays();
});