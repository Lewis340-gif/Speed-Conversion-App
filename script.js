// Initial Game Settings
let gameSettings = {
    mode: 'practice',
    duration: 60,
    endsIn: 'both',
    maxSpeed: 100,
    moe: 0.05
};

// State Tracking
let gameState = {
    score: 0,
    highScore: 0,
    timeLeft: 0,
    currentValue: 0,
    currentUnit: 'mph',
    timerInterval: null,
    userInput: "",
    history: []
};

// --- NAVIGATION & TABS ---

function switchTab(tab) {
    const menu = document.getElementById('menu-screen');
    const study = document.getElementById('study-screen');
    const tabPlay = document.getElementById('tab-play');
    const tabStudy = document.getElementById('tab-study');

    if (tab === 'menu') {
        menu.classList.remove('hidden');
        study.classList.add('hidden');
        tabPlay.classList.add('active');
        tabStudy.classList.remove('active');
    } else {
        menu.classList.add('hidden');
        study.classList.remove('hidden');
        tabPlay.classList.remove('active');
        tabStudy.classList.add('active');
        generateStudyTable();
    }
}

// --- SETTINGS HANDLERS ---

function setMode(m) {
    gameSettings.mode = m;
    document.getElementById('timer-options').classList.toggle('hidden', m !== 'timed');
    updateToggleButtons(event);
}

function setDuration(d) { gameSettings.duration = d; updateToggleButtons(event); }
function setEnds(e) { gameSettings.endsIn = e; updateToggleButtons(event); }
function setMax(m) { gameSettings.maxSpeed = m; updateToggleButtons(event); }
function setMoe(m) { gameSettings.moe = m; updateToggleButtons(event); }

function updateToggleButtons(e) {
    const parent = e.target.parentElement;
    parent.querySelectorAll('.toggle').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
}

// --- STUDY GUIDE LOGIC ---

function generateStudyTable() {
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = ""; 

    for (let i = 5; i <= gameSettings.maxSpeed; i += 5) {
        if (gameSettings.endsIn === 0 && i % 10 !== 0) continue;
        if (gameSettings.endsIn === 5 && i % 10 !== 5) continue;

        const mphToKph = (i * 1.60934).toFixed(1);
        const kphToMph = (i * 0.621371).toFixed(1);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${i} <span class="unit-label">mph</span> = ${mphToKph} <span class="unit-label">kph</span></td>
            <td>${i} <span class="unit-label">kph</span> = ${kphToMph} <span class="unit-label">mph</span></td>
        `;
        tbody.appendChild(row);
    }
}

// --- GAMEPLAY ENGINE ---

function startGame() {
    gameState.score = 0;
    gameState.history = [];
    gameState.userInput = "";
    
    document.querySelector('.tab-system').classList.add('hidden');
    document.getElementById('menu-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    document.getElementById('current-score').innerText = "0";
    
    if (gameSettings.mode === 'timed') {
        gameState.timeLeft = gameSettings.duration;
        startTimer();
    } else {
        document.getElementById('timer-display').innerText = "Practice Mode";
    }
    nextQuestion();
}

function nextQuestion() {
    gameState.userInput = "";
    updateInputDisplay();
    
    let speed;
    const ends = gameSettings.endsIn;
    
    // Generate valid random speed
    do {
        speed = Math.floor(Math.random() * gameSettings.maxSpeed) + 5;
    } while (
        (ends === 0 && speed % 10 !== 0) || 
        (ends === 5 && speed % 10 !== 5) ||
        (ends === 'both' && speed % 5 !== 0)
    );

    gameState.currentValue = speed;
    gameState.currentUnit = Math.random() > 0.5 ? 'mph' : 'kph';
    
    document.getElementById('target-speed').innerText = speed;
    document.getElementById('target-unit').innerText = gameState.currentUnit;
}

function pressKey(key) {
    if (key === 'back') {
        gameState.userInput = gameState.userInput.slice(0, -1);
    } else if (key === '.') {
        if (!gameState.userInput.includes('.')) gameState.userInput += '.';
    } else {
        // Prevent typing more than 6 digits
        if (gameState.userInput.length < 6) gameState.userInput += key;
    }
    updateInputDisplay();
}

function updateInputDisplay() {
    document.getElementById('user-input-display').innerText = gameState.userInput || "0";
}

function submitAnswer() {
    const userVal = parseFloat(gameState.userInput);
    if (isNaN(userVal)) return;

    let target;
    const unitIn = gameState.currentUnit;
    const unitOut = unitIn === 'mph' ? 'kph' : 'mph';
    
    // Exact Math
    target = (unitIn === 'mph') ? gameState.currentValue * 1.60934 : gameState.currentValue * 0.621371;

    const errorMargin = target * gameSettings.moe;
    const isCorrect = Math.abs(userVal - target) <= errorMargin;

    // Record to history
    gameState.history.push({
        q: `${gameState.currentValue} ${unitIn}`,
        a: `${userVal} ${unitOut}`,
        correct: target.toFixed(1),
        status: isCorrect
    });

    if (isCorrect) {
        gameState.score++;
        document.getElementById('current-score').innerText = gameState.score;
        showFeedback("Nice!", "var(--success)");
    } else {
        showFeedback(`Target: ~${target.toFixed(1)}`, "var(--error)");
    }
    
    nextQuestion();
}

function showFeedback(msg, color) {
    const fb = document.getElementById('feedback');
    fb.innerText = msg;
    fb.style.color = color;
    setTimeout(() => { if(fb.innerText === msg) fb.innerText = ""; }, 1500);
}

// --- TIMERS & RESULTS ---

function startTimer() {
    document.getElementById('timer-display').innerText = `Time: ${gameState.timeLeft}s`;
    gameState.timerInterval = setInterval(() => {
        gameState.timeLeft--;
        document.getElementById('timer-display').innerText = `Time: ${gameState.timeLeft}s`;
        if (gameState.timeLeft <= 0) {
            clearInterval(gameState.timerInterval);
            endGame();
        }
    }, 1000);
}

function endGame() {
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        document.getElementById('high-score').innerText = gameState.highScore;
    }
    
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.remove('hidden');
    document.getElementById('final-score').innerText = gameState.score;
    
    const acc = gameState.history.length > 0 ? Math.round((gameState.score / gameState.history.length) * 100) : 0;
    document.getElementById('accuracy').innerText = acc + "%";

    const logList = document.getElementById('log-list');
    logList.innerHTML = "";
    gameState.history.reverse().forEach(entry => {
        const div = document.createElement('div');
        div.className = `log-item ${entry.status ? 'correct' : 'wrong'}`;
        div.innerHTML = `<span>${entry.q} → ${entry.a}</span> <span>(Actual: ${entry.correct})</span>`;
        logList.appendChild(div);
    });
}

function exitGame() {
    clearInterval(gameState.timerInterval);
    document.querySelector('.tab-system').classList.remove('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.add('hidden');
    switchTab('menu');
}