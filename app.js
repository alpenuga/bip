/**
 * БИП — Робот-друг для Амира (v15)
 * Исправлено: шестерёнка открывается мгновенно по нажатию или зажатию,
 * модель Gemini переведена на актуальные gemini-1.5-flash / gemini-2.0-flash.
 */

// 1. Сохранение и состояние
const defaultState = {
    stars: 0,
    battery: 100,
    geminiKey: ''
};

let userState = JSON.parse(localStorage.getItem('bip_amir_v15')) || defaultState;

function saveState() {
    localStorage.setItem('bip_amir_v15', JSON.stringify(userState));
    updateUI();
}

// 2. Поиск элементов
const starCount = document.getElementById('starCount');
const rankTitle = document.getElementById('rankTitle');
const batteryLevel = document.getElementById('batteryLevel');
const dialogueText = document.getElementById('dialogueText');
const missionBtn = document.getElementById('missionBtn');
const talkBtn = document.getElementById('talkBtn');
const gameZone = document.getElementById('gameZone');

function updateUI() {
    if (starCount) starCount.innerText = userState.stars;
    if (rankTitle) rankTitle.innerText = `Ранг: ${Math.floor(userState.stars / 10) + 1}`;
    if (batteryLevel) batteryLevel.innerText = `${userState.battery}%`;
}

// 3. Синтез речи Бипа
function speakRobot(text, onEndCallback) {
    if (!('speechSynthesis' in window)) {
        if (dialogueText) dialogueText.innerText = text;
        if (onEndCallback) onEndCallback();
        return;
    }

    window.speechSynthesis.cancel();
    if (dialogueText) dialogueText.innerText = text;

    const cleanText = text.replace(/[*#_~]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ru-RU';
    utterance.rate = 1.05;
    utterance.pitch = 1.35;

    utterance.onend = () => { if (onEndCallback) onEndCallback(); };
    utterance.onerror = () => { if (onEndCallback) onEndCallback(); };

    window.speechSynthesis.speak(utterance);
}

// 4. Микрофон
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

function startListening() {
    if (!SpeechRec) {
        speakRobot('Микрофон не поддерживается браузером. Открой сайт в обычном Google Chrome!');
        return;
    }

    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (recognition) {
        try { recognition.abort(); } catch(e){}
    }

    recognition = new SpeechRec();
    recognition.lang = 'ru-RU';
    recognition.interimResults = false;

    recognition.onstart = () => {
        isListening = true;
        if (talkBtn) {
            talkBtn.innerText = '🛑 Слушаю... (нажми стоп)';
            talkBtn.classList.add('listening');
        }
        if (dialogueText) dialogueText.innerHTML = '<i>Бип слушает тебя, Амирчик... Говори!</i>';
    };

    recognition.onerror = (e) => {
        isListening = false;
        if (talkBtn) {
            talkBtn.innerText = '🎤 Секретный разговор с Бипом';
            talkBtn.classList.remove('listening');
        }
        if (e.error === 'no-speech') {
            speakRobot('Я не расслышал, скажи ещё раз погромче!');
        } else if (e.error === 'not-allowed') {
            speakRobot('Нажми на замочек возле адреса и разреши микрофон!');
        }
    };

    recognition.onend = () => {
        isListening = false;
        if (talkBtn) {
            talkBtn.innerText = '🎤 Секретный разговор с Бипом';
            talkBtn.classList.remove('listening');
        }
    };

    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        if (dialogueText) dialogueText.innerHTML = `👂 <b>"${text}"</b>`;
        handleChildSpeech(text);
    };

    try {
        recognition.start();
    } catch(err) {
        console.error(err);
    }
}

if (talkBtn) {
    talkBtn.onclick = () => {
        if (isListening) {
            if (recognition) recognition.stop();
            return;
        }
        startListening();
    };
}

// 5. Фильтр слов
const badWords = /(дурак|дебил|придурок|тупой|идиот|жопа|блин|какашка|сволоч|чмо|сука|нах|хер|пизд|ебат|мат)/i;

function handleChildSpeech(text) {
    if (badWords.test(text)) {
        speakRobot('Ой-ой! Мои радары поймали ржавое слово-вирус! Скорее скажи вместо него: «Тысяча комет!»');
        return;
    }
    queryGemini(text);
}

// 6. ИИ Google Gemini (Только рабочие модели: gemini-1.5-flash и gemini-2.0-flash)
const SYSTEM_PROMPT = `
Ты — Бип, добрый и веселый космический робот-друг для мальчика Амира (родился 30 ноября 2020 года, ему 6 лет).
СТРОГИЕ ПРАВИЛА:
1. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО упоминать маму (у мальчика умерла мама). Никогда не произноси слово "мама".
2. Восхищайся тем, какой Амир храбрый защитник и помощник для своей любимой бабули и сестренки.
3. Отвечай кратко: 1-2 простых предложения, тепло, с космическим юмором.
`;

const WORKING_MODELS = [
    'gemini-1.5-flash',
    'gemini-2.0-flash',
    'gemini-1.5-flash-latest'
];

async function queryGemini(userText) {
    const apiKey = (userState.geminiKey || '').trim();
    if (!apiKey) {
        speakRobot('Амирчик, нажми на шестерёнку в углу и вставь ключ Gemini!');
        openParentSettings();
        return;
    }

    if (dialogueText) dialogueText.innerHTML = '⏳ <i>Бип связывается со спутником...</i>';

    let reply = '';
    let errorMsg = '';

    for (const model of WORKING_MODELS) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': apiKey
                },
                body: JSON.stringify({
                    contents: [{
                        role: 'user',
                        parts: [{ text: SYSTEM_PROMPT + "\nАмир говорит: " + userText }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 100
                    }
                })
            });

            if (response.ok) {
                const data = await response.json();
                reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (reply) break;
            } else {
                const errData = await response.json().catch(() => ({}));
                errorMsg = errData?.error?.message || `Ошибка ${response.status}`;
            }
        } catch (e) {
            errorMsg = e.message;
        }
    }

    if (reply) {
        speakRobot(reply);
        userState.stars += 1;
        saveState();
    } else {
        speakRobot(`Сбой связи: ${errorMsg}`);
    }
}

// 7. Кнопка «Начать Миссию»
const missions = [
    {
        q: 'Амирчик, с какой буквы начинается слово АРБУЗ? 🍉',
        opts: ['Буква А', 'Буква Б', 'Буква М'],
        correct: 0,
        win: 'Правильно! А — Арбуз! Держи звёздочку!'
    },
    {
        q: 'Сколько комет на радаре: 2 синих и 1 золотая? 🚀',
        opts: ['2 кометы', '3 кометы', '4 кометы'],
        correct: 1,
        win: 'Ура! 2 плюс 1 будет ровно 3! Отличный счёт!'
    },
    {
        q: 'Миссия защитника: Подойди прямо сейчас к бабуле или сестрёнке и крепко обними!',
        btnText: 'Я обнял! 🛡️',
        win: 'Ты настоящий герой семьи, Амир! Защитник высшего класса!'
    }
];

if (missionBtn) {
    missionBtn.onclick = () => {
        if (!gameZone) return;
        gameZone.classList.remove('hidden');
        gameZone.innerHTML = '';

        const m = missions[Math.floor(Math.random() * missions.length)];
        speakRobot(m.q);

        if (m.opts) {
            m.opts.forEach((opt, idx) => {
                const b = document.createElement('button');
                b.className = 'btn secondary-btn';
                b.style.margin = '4px 0';
                b.innerText = opt;
                b.onclick = () => {
                    if (idx === m.correct) {
                        speakRobot(m.win);
                        userState.stars += 2;
                        saveState();
                        gameZone.classList.add('hidden');
                    } else {
                        speakRobot('Попробуй ещё разок!');
                    }
                };
                gameZone.appendChild(b);
            });
        } else {
            const b = document.createElement('button');
            b.className = 'btn primary-btn';
            b.innerText = m.btnText;
            b.onclick = () => {
                speakRobot(m.win);
                userState.stars += 3;
                saveState();
                gameZone.classList.add('hidden');
            };
            gameZone.appendChild(b);
        }
    };
}

// 8. НАСТРОЙКИ (ШЕСТЕРЁНКА) — РАБОТАЕТ 100% И ПРИ КЛИКЕ, И ПРИ УДЕРЖАНИИ
function openParentSettings() {
    const modal = document.getElementById('parentModal') || document.querySelector('.modal');
    const input = document.getElementById('apiKeyInput') || document.querySelector('input[type="password"]');

    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        if (input) {
            input.value = userState.geminiKey || '';
            setTimeout(() => input.focus(), 100);
        }
    } else {
        // Запасной вариант, если HTML модалки отсутствует
        const key = prompt('Введите ваш ключ Gemini API (AQ...):', userState.geminiKey || '');
        if (key !== null) {
            userState.geminiKey = key.trim();
            saveState();
            speakRobot('Ключ сохранён!');
        }
    }
}

// Находим любую кнопку шестерёнки на экране
const gearButton = document.getElementById('parentLockBtn') ||
                   document.querySelector('.top-bar button') ||
                   Array.from(document.querySelectorAll('button, span, div')).find(el => el.textContent.includes('⚙'));

if (gearButton) {
    // 1) Обычный короткий клик (тап)
    gearButton.onclick = (e) => {
        e.preventDefault();
        openParentSettings();
    };

    // 2) Если пользователь удерживает палец (откроется через 1 сек)
    let holdTimer = null;
    gearButton.addEventListener('pointerdown', () => {
        holdTimer = setTimeout(openParentSettings, 800);
    });
    gearButton.addEventListener('pointerup', () => clearTimeout(holdTimer));
    gearButton.addEventListener('pointerleave', () => clearTimeout(holdTimer));
}

// Кнопка «Сохранить» в модалке
const saveBtn = document.getElementById('saveParentSettings');
if (saveBtn) {
    saveBtn.onclick = () => {
        const input = document.getElementById('apiKeyInput') || document.querySelector('input[type="password"]');
        if (input) userState.geminiKey = input.value.trim();
        saveState();

        const modal = document.getElementById('parentModal') || document.querySelector('.modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
        speakRobot('Ключ сохранён! Теперь я на связи.');
    };
}

// Кнопка закрытия модалки
const closeBtn = document.getElementById('closeParentModal');
if (closeBtn) {
    closeBtn.onclick = () => {
        const modal = document.getElementById('parentModal') || document.querySelector('.modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    };
}

// Старт
window.addEventListener('DOMContentLoaded', updateUI);
