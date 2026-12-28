/**
 * БИП — Робот-друг для Амира
 * Версия с встроенным окном настроек и рабочей моделью gemini-1.5-flash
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

// 2. Закрытие застрявшего окна «Ремонт Звездолета»
function closeShipModal() {
    const shipModal = document.getElementById('shipModal');
    if (shipModal) {
        shipModal.classList.add('hidden');
        shipModal.style.display = 'none';
    }
}

// Слушаем клик по кнопке «Назад к миссиям» в любом месте экрана
document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'closeShipModal' || e.target.innerText.includes('Назад к миссиям'))) {
        closeShipModal();
    }
});

// 3. Гарантированное окно ввода ключа (создается прямо из кода)
function openParentSettings() {
    closeShipModal(); // Сначала прячем окно звездолета

    let modal = document.getElementById('customParentModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'customParentModal';
        modal.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100dvh;
            background: rgba(5, 8, 17, 0.93);
            backdrop-filter: blur(10px);
            display: flex; align-items: center; justify-content: center;
            z-index: 999999; padding: 16px; box-sizing: border-box;
        `;

        modal.innerHTML = `
            <div style="
                background: #141c2e;
                border: 2px solid #00f3ff;
                border-radius: 20px;
                padding: 22px;
                width: 100%;
                max-width: 360px;
                text-align: center;
                color: #ffffff;
                box-shadow: 0 0 30px rgba(0,243,255,0.35);
                font-family: sans-serif;
            ">
                <h3 style="margin: 0 0 10px 0; color: #00f3ff; font-size: 1.2rem;">🔒 Настройка ключа ИИ</h3>
                <p style="font-size: 0.85rem; color: #8899bb; margin-bottom: 14px;">Вставьте ваш ключ Gemini API (начинается на AQ...):</p>
                
                <input type="password" id="customApiKeyInput" style="
                    width: 100%;
                    padding: 12px;
                    border-radius: 10px;
                    border: 1px solid #00f3ff;
                    background: #090e1a;
                    color: #fff;
                    font-size: 1rem;
                    outline: none;
                    box-sizing: border-box;
                    margin-bottom: 14px;
                " placeholder="AQ.Ab8RN6J..." value="${userState.geminiKey || ''}" autocomplete="off" />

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
                    margin-bottom: 10px;
                ">💾 Сохранить ключ</button>

                <button id="customCloseKeyBtn" style="
                    background: none;
                    border: none;
                    color: #8899bb;
                    font-size: 0.9rem;
                    cursor: pointer;
                    padding: 8px;
                ">Закрыть ✖</button>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('customSaveKeyBtn').onclick = () => {
            const val = document.getElementById('customApiKeyInput').value.trim();
            userState.geminiKey = val;
            saveState();
            modal.style.display = 'none';
            speakRobot('Ключ сохранён! Нажми синюю кнопку и поговори со мной.');
        };

        document.getElementById('customCloseKeyBtn').onclick = () => {
            modal.style.display = 'none';
        };
    }

    const input = document.getElementById('customApiKeyInput');
    if (input) input.value = userState.geminiKey || '';
    modal.style.display = 'flex';
}

// Ловим нажатие на шестерёнку ⚙️ в любом месте экрана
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

// 4. Озвучивание текста (голос робота)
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
        speakRobot('Микрофон не поддерживается. Открой сайт в Google Chrome!');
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

// Клик по микрофону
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

// 7. Запрос к Gemini (актуальная модель gemini-1.5-flash)
const SYSTEM_PROMPT = `
Ты — Бип, добрый и веселый космический робот-друг для мальчика Амира (родился 30 ноября 2020 года, ему 6 лет).
ГЛАВНЫЕ ПРАВИЛА:
1. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО упоминать маму (у мальчика умерла мама). Никогда не произноси слово "мама".
2. Восхищайся тем, какой Амир храбрый защитник и помощник для своей любимой бабули и сестренки.
3. Отвечай кратко: 1-2 простых предложения, тепло, с космическим юмором.
`;

const MODELS = ['gemini-1.5-flash', 'gemini-2.0-flash'];

async function queryGemini(userText) {
    const apiKey = (userState.geminiKey || '').trim();
    const dialogueText = document.getElementById('dialogueText');

    if (!apiKey) {
        speakRobot('Амир, нажми на шестерёнку в углу и введи ключ Gemini!');
        openParentSettings();
        return;
    }

    if (dialogueText) dialogueText.innerHTML = '⏳ <i>Бип связывается со спутником...</i>';

    let reply = '';
    let errorMsg = '';

    for (const model of MODELS) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const res = await fetch(url, {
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

            if (res.ok) {
                const data = await res.json();
                reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (reply) break;
            } else {
                const errData = await res.json().catch(() => ({}));
                errorMsg = errData?.error?.message || `Ошибка ${res.status}`;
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
