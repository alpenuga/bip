/**
 * БИП — Робот-друг для Амира (v18)
 * Стили полностью отделены в style.css.
 * Исправлена модель Gemini 2.0 Flash и поддержка ключей AQ...
 */

// ==========================================
// 1. СОСТОЯНИЕ И ХРАНИЛИЩЕ
// ==========================================
const defaultState = {
    stars: 0,
    geminiKey: ''
};
let userState = JSON.parse(localStorage.getItem('bip_amir_state')) || defaultState;

function saveState() {
    localStorage.setItem('bip_amir_state', JSON.stringify(userState));
    updateUI();
}

function updateUI() {
    const starCount = document.getElementById('starCount') || document.querySelector('.badge');
    if (starCount && starCount.innerText.includes('⭐')) {
        starCount.innerText = `⭐ ${userState.stars}`;
    } else if (starCount) {
        starCount.innerText = userState.stars;
    }
}

// ==========================================
// 2. УПРАВЛЕНИЕ ЭМОЦИЯМИ РОБОТА (через style.css)
// ==========================================
const robotScreen = document.querySelector('.robot-screen');
const eyes = document.querySelectorAll('.eye');
const cheeks = document.querySelectorAll('.cheek');

function setEmotion(type) {
    // Сброс всех анимаций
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
    }
}

// Автоматическое моргание робота
setInterval(() => {
    if (eyes.length && !eyes[0].classList.contains('think') && !eyes[0].classList.contains('virus')) {
        eyes.forEach(e => e.classList.add('blink'));
        setTimeout(() => eyes.forEach(e => e.classList.remove('blink')), 250);
    }
}, 4500);

// ==========================================
// 3. ОКНО НАСТРОЕК КЛЮЧА ИИ (без инлайн-стилей)
// ==========================================
function openParentSettings() {
    let modal = document.getElementById('parentModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'parentModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-box">
                <h3>🔒 Настройка ключа ИИ</h3>
                <p class="modal-desc">Ключ Google Gemini (начинается на AQ...):</p>
                
                <input type="password" id="apiKeyInput" placeholder="Вставьте ключ AQ..." autocomplete="off" />
                
                <div id="testResultBox" class="modal-status"></div>
                
                <button id="testKeyBtn" class="action-btn btn-full btn-secondary">🧪 Проверить связь с Google</button>
                <button id="saveKeyBtn" class="action-btn btn-full">💾 Сохранить ключ</button>
                <button id="closeKeyBtn" class="btn-sub">Закрыть ✖</button>
            </div>
        `;
        document.body.appendChild(modal);

        // Кнопка тестирования связи
        document.getElementById('testKeyBtn').onclick = async () => {
            const inputVal = document.getElementById('apiKeyInput').value.trim();
            const box = document.getElementById('testResultBox');
            if (!inputVal) {
                box.innerHTML = '<span class="status-error">⚠️ Вставьте ключ в поле!</span>';
                return;
            }
            box.innerHTML = '<span class="status-wait">⏳ Проверяю связь с Google Gemini...</span>';
            
            const test = await callGeminiApi('Ответь одним словом: Работает', inputVal);
            if (test.ok) {
                box.innerHTML = `<span class="status-success">✅ Связь отличная!<br>Модель: <b>${test.model}</b></span>`;
                setEmotion('happy');
            } else {
                let hint = '';
                if (test.error.includes('User location')) {
                    hint = '<span class="status-hint">💡 Нужен VPN (Google блокирует запросы из ряда стран).</span>';
                } else if (test.error.includes('Quota') || test.error.includes('429')) {
                    hint = '<span class="status-hint">💡 Лимит запросов в минуту. Подождите минуту.</span>';
                }
                box.innerHTML = `<span class="status-error">❌ ${test.error}</span>${hint}`;
                setEmotion('virus');
            }
        };

        // Кнопка сохранения
        document.getElementById('saveKeyBtn').onclick = () => {
            const val = document.getElementById('apiKeyInput').value.trim();
            userState.geminiKey = val;
            saveState();
            modal.classList.remove('show');
            setEmotion('happy');
            speakRobot('Ключ сохранён! Теперь мы на связи, Амирчик!');
        };

        // Кнопка закрытия
        document.getElementById('closeKeyBtn').onclick = () => {
            modal.classList.remove('show');
            setEmotion('normal');
        };
    }

    const input = document.getElementById('apiKeyInput');
    if (input) input.value = userState.geminiKey || '';
    const resBox = document.getElementById('testResultBox');
    if (resBox) resBox.innerHTML = '';
    
    modal.classList.add('show');
}

// Открытие настроек по клику на шестеренку
document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'settingsBtn' || e.target.innerText.includes('⚙'))) {
        e.preventDefault();
        openParentSettings();
    }
});

// ==========================================
// 4. ОЗВУЧКА ТЕКСТА
// ==========================================
function speakRobot(text, onEnd) {
    const bubble = document.querySelector('.dialog-bubble') || document.getElementById('dialogueText');
    if (bubble) bubble.innerText = text;

    if (!('speechSynthesis' in window)) {
        if (onEnd) onEnd();
        return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#_~]/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'ru-RU';
    utter.rate = 1.05;
    utter.pitch = 1.35;

    utter.onend = () => {
        setEmotion('normal');
        if (onEnd) onEnd();
    };
    utter.onerror = () => {
        setEmotion('normal');
        if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utter);
}

// ==========================================
// 5. МИКРОФОН (Голосовой ввод)
// ==========================================
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

function startListening() {
    const micBtn = document.querySelector('.btn-mic') || document.getElementById('talkBtn');
    const bubble = document.querySelector('.dialog-bubble');

    if (!SpeechRec) {
        speakRobot('Микрофон работает в обычном браузере Google Chrome!');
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
        setEmotion('listen');
        if (micBtn) micBtn.innerText = '🛑 Слушаю тебя...';
        if (bubble) bubble.innerHTML = '<i>Бип слушает... Говори, Амирчик!</i>';
    };

    recognition.onerror = (e) => {
        isListening = false;
        setEmotion('normal');
        if (micBtn) micBtn.innerText = '🎤 Секретный разговор';
        if (e.error === 'no-speech') {
            speakRobot('Я не расслышал, повтори ещё разок погромче!');
        }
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

    try {
        recognition.start();
    } catch(err) {
        console.error(err);
    }
}

document.addEventListener('click', (e) => {
    if (e.target && (e.target.classList.contains('btn-mic') || e.target.id === 'talkBtn')) {
        if (isListening) {
            if (recognition) recognition.stop();
            return;
        }
        startListening();
    }
});

// ==========================================
// 6. ФИЛЬТР СЛОВ-ВИРУСОВ
// ==========================================
const badWords = /(дурак|дебил|придурок|тупой|идиот|жопа|блин|какашка|сволоч|чмо|сука|нах|хер|пизд|ебат|мат)/i;

function handleChildSpeech(text) {
    if (badWords.test(text)) {
        setEmotion('virus');
        speakRobot('Ой-ой! Мои радары поймали ржавое слово-вирус! Скорее скажи вместо него: «Тысяча комет!»');
        return;
    }
    queryGemini(text);
}

// ==========================================
// 7. ЗАПРОС К GOOGLE GEMINI AI
// ==========================================
const SYSTEM_PROMPT = `
Ты — Бип, добрый и веселый космический робот-друг для мальчика Амира (родился 30 ноября 2020 года, ему 6 лет).
ГЛАВНЫЕ ПРАВИЛА:
1. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО упоминать маму (у мальчика умерла мама). Никогда не произноси слово "мама".
2. Восхищайся тем, какой Амир храбрый защитник и помощник для своей любимой бабули и сестренки.
3. Отвечай кратко: 1-2 простых предложения, тепло, с космическим детским юмором.
`;

const CANDIDATE_MODELS = [
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-1.5-flash-8b'
];

async function callGeminiApi(promptText, apiKey) {
    const cleanKey = (apiKey || '').trim().replace(/["'\s]/g, '');
    if (!cleanKey) {
        return { ok: false, error: 'Ключ не введён' };
    }

    let lastError = '';

    for (const model of CANDIDATE_MODELS) {
        try {
            // Передаем ключ и в URL (?key=), и в x-goog-api-key для совместимости с AQ...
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
                        parts: [{ text: SYSTEM_PROMPT + "\nАмир говорит: " + promptText }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 120
                    }
                })
            });

            const data = await response.json();

            if (response.ok) {
                const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (reply) {
                    return { ok: true, reply, model };
                }
            } else {
                lastError = data?.error?.message || `Код ошибки: ${response.status}`;
                if (response.status === 400 || response.status === 403) {
                    return { ok: false, error: lastError };
                }
            }
        } catch (e) {
            lastError = e.message;
        }
    }

    return { ok: false, error: lastError || 'Сервер не отвечает' };
}

async function queryGemini(userText) {
    const bubble = document.querySelector('.dialog-bubble');
    const apiKey = userState.geminiKey;

    if (!apiKey) {
        speakRobot('Амир, нажми на шестерёнку наверху и введи секретный ключ!');
        openParentSettings();
        return;
    }

    setEmotion('think');
    if (bubble) bubble.innerHTML = '⏳ <i>Бип связывается со спутником...</i>';

    const result = await callGeminiApi(userText, apiKey);
    if (result.ok) {
        setEmotion('happy');
        speakRobot(result.reply);
        userState.stars += 1;
        saveState();
    } else {
        setEmotion('virus');
        if (bubble) {
            bubble.innerHTML = `⚠️ <small class="status-error">${result.error}</small>`;
        }
        speakRobot('Ой, мой космический спутник потерял сигнал! Проверь ключик в шестерёнке.');
    }
}

// ==========================================
// 8. КНОПКА МИССИЙ И ИГРОВАЯ ЗОНА
// ==========================================
document.addEventListener('click', (e) => {
    if (e.target && (e.target.classList.contains('btn-adventure') || e.target.id === 'missionBtn')) {
        const gameArea = document.getElementById('gameArea');
        if (!gameArea) return;
        
        gameArea.innerHTML = '';

        const qList = [
            {
                q: 'Амирчик, с какой буквы начинается слово АРБУЗ? 🍉',
                opts: ['А', 'Б', 'М'],
                c: 0,
                win: 'Правильно! А — Арбуз! Держи звёздочку защитника!'
            },
            {
                q: 'Сколько комет на радаре: 2 синих и 1 золотая? 🚀',
                opts: ['2', '3', '4'],
                c: 1,
                win: 'Ура! 2 плюс 1 будет ровно 3! Отличный счёт!'
            },
            {
                q: 'Миссия героя: Подойди к бабуле или сестрёнке и крепко обними!',
                btn: 'Я обнял! 🛡️',
                win: 'Ты настоящий защитник семьи, Амир! Самый лучший!'
            }
        ];

        const m = qList[Math.floor(Math.random() * qList.length)];
        speakRobot(m.q);

        if (m.opts) {
            m.opts.forEach((opt, idx) => {
                const b = document.createElement('button');
                b.className = 'game-btn';
                b.innerText = opt;
                b.onclick = () => {
                    if (idx === m.c) {
                        setEmotion('happy');
                        speakRobot(m.win);
                        userState.stars += 2;
                        saveState();
                        gameArea.innerHTML = '';
                    } else {
                        setEmotion('virus');
                        speakRobot('Попробуй ещё разок!');
                    }
                };
                gameArea.appendChild(b);
            });
        } else {
            const b = document.createElement('button');
            b.className = 'action-btn';
            b.innerText = m.btn;
            b.onclick = () => {
                setEmotion('happy');
                speakRobot(m.win);
                userState.stars += 3;
                saveState();
                gameArea.innerHTML = '';
            };
            gameArea.appendChild(b);
        }
    }
});

// Старт
window.addEventListener('DOMContentLoaded', () => {
    updateUI();
});