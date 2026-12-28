/**
 * БИП — Робот-друг для Амира (v16)
 * Исправлено: чистый заголовок x-goog-api-key для ключей AQ., 
 * кнопка тестирования связи в настройках, блокировка зачитывания тех. ошибок.
 */

// 1. Состояние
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
    const starCount = document.getElementById('starCount');
    const rankTitle = document.getElementById('rankLevel') || document.getElementById('rankTitle');
    if (starCount) starCount.innerText = userState.stars;
    if (rankTitle) rankTitle.innerText = Math.floor(userState.stars / 10) + 1;
}

// 2. Закрытие окон
function closeShipModal() {
    const shipModal = document.getElementById('shipModal');
    if (shipModal) {
        shipModal.classList.add('hidden');
        shipModal.style.display = 'none';
    }
}

document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'closeShipModal' || e.target.innerText.includes('Назад к миссиям'))) {
        closeShipModal();
    }
});

// 3. Окно настроек с кнопкой «🧪 Проверить ключ»
function openParentSettings() {
    closeShipModal();

    let modal = document.getElementById('customParentModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'customParentModal';
        modal.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100dvh;
            background: rgba(5, 8, 17, 0.94);
            backdrop-filter: blur(10px);
            display: flex; align-items: center; justify-content: center;
            z-index: 999999; padding: 16px; box-sizing: border-box;
        `;

        modal.innerHTML = `
            <div style="
                background: #141c2e;
                border: 2px solid #00f3ff;
                border-radius: 20px;
                padding: 20px;
                width: 100%;
                max-width: 360px;
                text-align: center;
                color: #ffffff;
                box-shadow: 0 0 30px rgba(0,243,255,0.35);
                font-family: sans-serif;
            ">
                <h3 style="margin: 0 0 8px 0; color: #00f3ff; font-size: 1.2rem;">🔒 Настройка ключа ИИ</h3>
                <p style="font-size: 0.82rem; color: #8899bb; margin-bottom: 12px;">Ключ Google Gemini (начинается на AQ...):</p>
                
                <input type="password" id="customApiKeyInput" style="
                    width: 100%;
                    padding: 12px;
                    border-radius: 10px;
                    border: 1px solid #00f3ff;
                    background: #090e1a;
                    color: #fff;
                    font-size: 0.95rem;
                    outline: none;
                    box-sizing: border-box;
                    margin-bottom: 10px;
                " placeholder="Вставьте ключ AQ..." value="${userState.geminiKey || ''}" autocomplete="off" />

                <div id="testResultBox" style="font-size: 0.85rem; min-height: 24px; margin-bottom: 10px;"></div>

                <button id="customTestKeyBtn" style="
                    width: 100%;
                    padding: 10px;
                    border-radius: 10px;
                    border: 1px solid #00f3ff;
                    background: #1f2a44;
                    color: #00f3ff;
                    font-weight: bold;
                    font-size: 0.9rem;
                    cursor: pointer;
                    margin-bottom: 8px;
                ">🧪 Проверить связь с Google</button>

                <button id="customSaveKeyBtn" style="
                    width: 100%;
                    padding: 12px;
                    border-radius: 12px;
                    border: none;
                    background: linear-gradient(90deg, #00f3ff, #0066ff);
                    color: #050811;
                    font-weight: bold;
                    font-size: 1rem;
                    cursor: pointer;
                    margin-bottom: 8px;
                ">💾 Сохранить ключ</button>

                <button id="customCloseKeyBtn" style="
                    background: none;
                    border: none;
                    color: #8899bb;
                    font-size: 0.9rem;
                    cursor: pointer;
                    padding: 6px;
                ">Закрыть ✖</button>
            </div>
        `;
        document.body.appendChild(modal);

        // Кнопка тестирования
        document.getElementById('customTestKeyBtn').onclick = async () => {
            const inputVal = document.getElementById('customApiKeyInput').value.trim();
            const box = document.getElementById('testResultBox');
            if (!inputVal) {
                box.innerHTML = '<span style="color:#ff5555">Вставьте ключ в поле выше!</span>';
                return;
            }

            box.innerHTML = '<span style="color:#ffd700">⏳ Проверяю связь с сервером Google...</span>';
            const test = await callGeminiApi('Привет! Ответь одним словом: Работает', inputVal);

            if (test.ok) {
                box.innerHTML = `<span style="color:#00ff66">✅ Связь отличная!<br>Модель: ${test.model}</span>`;
            } else {
                box.innerHTML = `<span style="color:#ff4444">❌ Ошибка: ${test.error}</span>`;
            }
        };

        // Кнопка сохранения
        document.getElementById('customSaveKeyBtn').onclick = () => {
            const val = document.getElementById('customApiKeyInput').value.trim();
            userState.geminiKey = val;
            saveState();
            modal.style.display = 'none';
            speakRobot('Ключ сохранён! Теперь мы на связи.');
        };

        document.getElementById('customCloseKeyBtn').onclick = () => {
            modal.style.display = 'none';
        };
    }

    const input = document.getElementById('customApiKeyInput');
    if (input) input.value = userState.geminiKey || '';
    const resBox = document.getElementById('testResultBox');
    if (resBox) resBox.innerHTML = '';

    modal.style.display = 'flex';
}

document.addEventListener('click', (e) => {
    const isGear = e.target && (
        e.target.id === 'parentLockBtn' || 
        e.target.id === 'parentBtn' || 
        e.target.innerText.includes('⚙')
    );
    if (isGear) {
        e.preventDefault();
        e.stopPropagation();
        openParentSettings();
    }
});

// 4. Озвучивание текста
function speakRobot(text, onEnd) {
    const dialogueText = document.getElementById('dialogueText');
    if (dialogueText) dialogueText.innerText = text;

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

    utter.onend = () => { if (onEnd) onEnd(); };
    utter.onerror = () => { if (onEnd) onEnd(); };

    window.speechSynthesis.speak(utter);
}

// 5. Микрофон
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

function startListening() {
    const talkBtn = document.getElementById('talkBtn');
    const dialogueText = document.getElementById('dialogueText');

    if (!SpeechRec) {
        speakRobot('Микрофон не поддерживается. Открой сайт в обычном Google Chrome!');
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
        if (talkBtn) talkBtn.innerText = '🛑 Слушаю... (нажми стоп)';
        if (dialogueText) dialogueText.innerHTML = '<i>Бип слушает тебя, Амирчик...</i>';
    };

    recognition.onerror = (e) => {
        isListening = false;
        if (talkBtn) talkBtn.innerText = '🎤 Секретный разговор с Бипом';
        if (e.error === 'no-speech') {
            speakRobot('Я не расслышал, повтори ещё раз погромче!');
        }
    };

    recognition.onend = () => {
        isListening = false;
        if (talkBtn) talkBtn.innerText = '🎤 Секретный разговор с Бипом';
    };

    recognition.onresult = (e) => {
        const text = e.results[0][0].transcript;
        if (dialogueText) dialogueText.innerHTML = `👂 <b>"${text}"</b>`;
        handleChildSpeech(text);
    };

    try {
        recognition.start();
    } catch(err) {
        console.error(err);
    }
}

document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'talkBtn') {
        if (isListening) {
            if (recognition) recognition.stop();
            return;
        }
        startListening();
    }
});

// 6. Фильтр слов
const badWords = /(дурак|дебил|придурок|тупой|идиот|жопа|блин|какашка|сволоч|чмо|сука|нах|хер|пизд|ебат|мат)/i;

function handleChildSpeech(text) {
    if (badWords.test(text)) {
        speakRobot('Ой-ой! Мои радары поймали ржавое слово-вирус! Скорее скажи вместо него: «Тысяча комет!»');
        return;
    }
    queryGemini(text);
}

// 7. Функция вызова Google Gemini AI (без ?key=, только чистый x-goog-api-key)
const SYSTEM_PROMPT = `
Ты — Бип, добрый и веселый космический робот-друг для мальчика Амира (родился 30 ноября 2020 года, ему 6 лет).
ГЛАВНЫЕ ПРАВИЛА:
1. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО упоминать маму (у мальчика умерла мама). Никогда не произноси слово "мама".
2. Восхищайся тем, какой Амир храбрый защитник и помощник для своей любимой бабули и сестренки.
3. Отвечай кратко: 1-2 простых предложения, тепло, с космическим юмором.
`;

const CANDIDATE_MODELS = [
    'gemini-1.5-flash',
    'gemini-1.5-flash-latest',
    'gemini-2.0-flash',
    'gemini-2.0-flash-exp'
];

async function callGeminiApi(promptText, apiKey) {
    const cleanKey = (apiKey || '').trim().replace(/["'\s]/g, '');
    if (!cleanKey) {
        return { ok: false, error: 'Ключ не введён' };
    }

    let lastError = '';

    for (const model of CANDIDATE_MODELS) {
        try {
            // ВАЖНО: В адресе НЕТ ?key=, чтобы Google не отклонял ключ формата AQ.
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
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
                        maxOutputTokens: 100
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
                lastError = data?.error?.message || `Код ${response.status}`;
                // Если ключ недействителен, сразу возвращаем ошибку
                if (response.status === 400 || response.status === 403) {
                    return { ok: false, error: lastError };
                }
            }
        } catch (e) {
            lastError = e.message;
        }
    }

    return { ok: false, error: lastError || 'Сервер не ответил' };
}

async function queryGemini(userText) {
    const dialogueText = document.getElementById('dialogueText');
    const apiKey = userState.geminiKey;

    if (!apiKey) {
        speakRobot('Амир, нажми на шестерёнку в углу и введи ключ Gemini!');
        openParentSettings();
        return;
    }

    if (dialogueText) dialogueText.innerHTML = '⏳ <i>Бип связывается со спутником...</i>';

    const result = await callGeminiApi(userText, apiKey);

    if (result.ok) {
        speakRobot(result.reply);
        userState.stars += 1;
        saveState();
    } else {
        // На экран выводим ошибку, а вслух говорим детскую фразу
        if (dialogueText) {
            dialogueText.innerHTML = `⚠️ <small style="color:#ff7777">Ошибка связи: ${result.error}</small>`;
        }
        speakRobot('Ой, мой космический спутник потерял сигнал! Проверь ключик в настройках шестерёнки.');
    }
}

// 8. Кнопка «Начать Миссию»
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'missionBtn') {
        const gameZone = document.getElementById('gameZone');
        if (!gameZone) return;

        gameZone.classList.remove('hidden');
        gameZone.innerHTML = '';

        const qList = [
            {
                q: 'Амирчик, с какой буквы начинается слово АРБУЗ? 🍉',
                opts: ['Буква А', 'Буква Б', 'Буква М'],
                c: 0,
                win: 'Правильно! А — Арбуз! Держи звёздочку!'
            },
            {
                q: 'Сколько комет на радаре: 2 синих и 1 золотая? 🚀',
                opts: ['2 кометы', '3 кометы', '4 кометы'],
                c: 1,
                win: 'Ура! 2 плюс 1 будет ровно 3! Отличный счёт!'
            },
            {
                q: 'Миссия защитника: Подойди прямо сейчас к бабуле или сестрёнке и крепко обними!',
                btn: 'Я обнял! 🛡️',
                win: 'Ты настоящий герой семьи, Амир! Защитник высшего класса!'
            }
        ];

        const m = qList[Math.floor(Math.random() * qList.length)];
        speakRobot(m.q);

        if (m.opts) {
            m.opts.forEach((opt, idx) => {
                const b = document.createElement('button');
                b.className = 'btn secondary-btn';
                b.style.margin = '4px 0';
                b.innerText = opt;
                b.onclick = () => {
                    if (idx === m.c) {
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
            b.innerText = m.btn;
            b.onclick = () => {
                speakRobot(m.win);
                userState.stars += 3;
                saveState();
                gameZone.classList.add('hidden');
            };
            gameZone.appendChild(b);
        }
    }
});

// Старт
window.addEventListener('DOMContentLoaded', () => {
    closeShipModal();
    updateUI();
});
