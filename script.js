// Debug - check if script runs
console.log("Script starting...");

// Verify elements exist
const canvas = document.getElementById('board');
if (!canvas) {
    alert("Error: Canvas element not found!");
}
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

ctx.canvas.width = COLS * BLOCK_SIZE;
ctx.canvas.height = ROWS * BLOCK_SIZE;
ctx.scale(BLOCK_SIZE, BLOCK_SIZE);

// Next piece canvas setup
nextCtx.canvas.width = 4 * BLOCK_SIZE;
nextCtx.canvas.height = 4 * BLOCK_SIZE;
nextCtx.scale(BLOCK_SIZE, BLOCK_SIZE);



// Sidebar elements
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const linesElement = document.getElementById('lines');
const timeElement = document.getElementById('time-display');

// Buttons
const btnPause = document.getElementById('btn-pause-main');
const btnStart = document.getElementById('btn-start');
const btnRestart = document.getElementById('btn-restart');
const btnResume = document.getElementById('btn-resume');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMessage = document.getElementById('overlay-message');

const mentorToggle = document.getElementById('mentor-toggle');
const mentorStatus = document.getElementById('mentor-status');
let isMentorMode = false;

mentorToggle.addEventListener('change', (e) => {
    isMentorMode = e.target.checked;
    mentorStatus.textContent = isMentorMode ? "開啟" : "關閉";
    mentorStatus.style.color = isMentorMode ? 'var(--color-green)' : 'var(--text-secondary)';

    // Redraw immediately if paused or waiting
    if (!requestId && board) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        board.draw();
        if (isMentorMode && piece) drawGhostPiece();
        if (piece) piece.draw();
    }
});

let board = null;
let piece = null;
let nextPiece = null;
let requestId = null;
let timeHelper = {
    start: 0,
    elapsed: 0,
    level: 0,
    lastFrame: 0
};
let isPaused = false;
let isGameOver = false;

// Proxy for reactive UI updates
let accountValues = {
    score: 0,
    lines: 0,
    level: 0
}

let account = new Proxy(accountValues, {
    set: (target, key, value) => {
        target[key] = value;
        updateAccount(key, value);
        return true;
    }
});

function updateAccount(key, value) {
    let element = document.getElementById(key);
    if (element) {
        element.textContent = value;
    }
}

// Game Logic Methods
function resetGame() {
    try {
        console.log("Starting Reset Game");
        account.score = 0;
        account.lines = 0;
        account.level = 0;
        board = new Board(ctx);
        timeHelper = {
            start: Date.now(),
            elapsed: 0,
            level: LEVEL[0],
            lastFrame: 0
        };

        isPaused = false;
        isGameOver = false;

        piece = new Piece(ctx);
        getNextPiece();

        overlay.classList.add('hidden');
        if (requestId) cancelAnimationFrame(requestId);
        animate();
    } catch (e) {
        console.error(e);
        alert("Game Error: " + e.message);
    }
}

function getNextPiece() {
    nextPiece = new Piece(nextCtx);
    // Draw next piece
    nextCtx.clearRect(0, 0, nextCtx.canvas.width, nextCtx.canvas.height);
    nextPiece.x = 0;
    nextPiece.y = 0;
    nextPiece.draw();
}

function play() {
    resetGame();
}

function pause() {
    if (isGameOver) return;
    isPaused = !isPaused;

    if (isPaused) {
        overlayTitle.textContent = "PAUSED";
        overlayMessage.textContent = "按 P 繼續";
        btnResume.style.display = 'block';
        overlay.classList.remove('hidden');
        cancelAnimationFrame(requestId);
    } else {
        overlay.classList.add('hidden');
        timeHelper.lastFrame = Date.now(); // Reset delta tracking
        animate();
    }
}

function gameOver() {
    isGameOver = true;
    cancelAnimationFrame(requestId);
    overlayTitle.textContent = "GAME OVER";
    overlayMessage.textContent = `得分: ${account.score}`;
    btnResume.style.display = 'none';
    overlay.classList.remove('hidden');
}

function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
}

function animate(now = 0) {
    if (isPaused || isGameOver) return;

    // Time calculation
    const current = Date.now();
    // Initialize lastFrame on first run
    if (!timeHelper.lastFrame) timeHelper.lastFrame = current;

    const delta = current - timeHelper.lastFrame;
    timeHelper.lastFrame = current;

    timeHelper.elapsed += delta;

    // Update Timer Display
    const totalTime = current - timeHelper.start; // Calculate total run time approximation (needs adjustment for pause)
    // Actually for correct pause handling:
    // We should accumulate "active time".
    // For now, let's just show "Game Time" loosely or fix it.
    // Let's use a separate accumulator for display time that respects pause.
    // For simplicity in this step, I'll update timeElement with a simple elapsed since start minus pause duration logic?
    // Easiest is to not rely on Date.now() - start, but accumulate frame deltas.
    // Re-calculating totalTime based on accumulated deltas is safer if we want to support pause properly.
    // Let's use a global accumulator for display.
    if (!isPaused) {
        // This is redundant with timeHelper.elapsed which resets on drop?
        // Let's add a separate `displayTime` to timeHelper or global
        if (!timeHelper.displayTime) timeHelper.displayTime = 0;
        timeHelper.displayTime += delta;
        timeElement.textContent = formatTime(timeHelper.displayTime);
    }

    // Gravity
    if (timeHelper.elapsed > timeHelper.level) {
        timeHelper.elapsed = 0;
        drop();
    }

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    board.draw();
    piece.draw();

    requestId = requestAnimationFrame(animate);
}

function drop() {
    let p = moves[KEY.DOWN](piece);
    if (board.valid(p)) {
        piece.move(p);
    } else {
        board.freeze(piece);

        // Clear lines
        const lines = board.clearLines();
        if (lines > 0) {
            account.score += getLineClearPoints(lines, account.level);
            account.lines += lines;

            // Level up logic
            const newLevel = Math.min(20, Math.floor(account.lines / 10));
            if (newLevel > account.level) {
                account.level = newLevel;
                timeHelper.level = LEVEL[account.level];
            }
        }

        // New piece
        piece = nextPiece;
        piece.ctx = ctx; // Switch context to main board
        piece.setStartingPosition(); // Reset position
        getNextPiece(); // Generate new next

        // Check game over
        if (!board.valid(piece)) {
            gameOver();
        }
    }
}

function getLineClearPoints(lines, level) {
    const linePoints = [0, POINTS.SINGLE, POINTS.DOUBLE, POINTS.TRIPLE, POINTS.TETRIS];
    return linePoints[lines] * (level + 1);
}

const moves = {
    [KEY.LEFT]: p => ({ ...p, x: p.x - 1 }),
    [KEY.RIGHT]: p => ({ ...p, x: p.x + 1 }),
    [KEY.DOWN]: p => ({ ...p, y: p.y + 1 }),
    [KEY.SPACE]: p => ({ ...p, y: p.y + 1 }),
    [KEY.UP]: p => board.rotate(p) // Placeholder, rotate logic needs to be on piece or board? Piece.
    // Actually rotate is on Piece in our design, but we need to check validity.
    // So usually: let p = piece.rotate(); if (board.valid(p)) ...
};

// Fix moves object to return new state candidates
moves[KEY.UP] = (p) => {
    // We need to call the rotate method on the piece prototype or instance?
    // Since 'p' here is the piece instance passed in handledInput
    // But 'p' in handleInput (below) is the Piece instance.
    // Wait, the moves map above tries to return a NEW object for x/y, but for rotate it's complex using JSON clone in piece.js
    // Let's refactor handleInput to be cleaner.
    return p; // Handled specially
}


function handleInput(event) {
    if (isGameOver) return;

    // Pause mapping
    if (event.key === KEY.PAUSE || event.key === KEY.ESC || event.key.toLowerCase() === 'p') {
        pause();
        return;
    }

    if (isPaused) return;

    if (event.key === KEY.SPACE) {
        // Hard drop
        while (board.valid(moves[KEY.DOWN](piece))) {
            account.score += POINTS.HARD_DROP;
            piece.move(moves[KEY.DOWN](piece));
        }
        drop(); // Lock it
        return;
    }

    if (moves[event.key] || ALIAS[event.key]) {
        // Stop default scrolling
        event.preventDefault();

        let key = event.key;
        if (ALIAS[key]) key = ALIAS[key]; // Map WASD to arrows

        let p = moves[key](piece);

        if (key === KEY.UP) {
            // Special rotation handling
            let rotatedShape = piece.rotate(piece);
            // Check validity of rotated shape at current x,y
            let candidate = { ...piece, shape: rotatedShape };
            if (board.valid(candidate)) {
                piece.shape = rotatedShape;
            }
        } else {
            if (board.valid(p)) {
                piece.move(p);
                if (key === KEY.DOWN) {
                    account.score += POINTS.SOFT_DROP;
                }
            }
        }
    }
}

document.addEventListener('keydown', handleInput);

// Button Listeners
if (btnStart) {
    btnStart.addEventListener('click', () => {
        console.log("Start button clicked");
        // alert("Start Clicked"); // User can enable this if needed, but console log is safer first
        resetGame();
        canvas.focus();
    });
} else {
    console.error("Start button not found!");
}

if (btnRestart) {
    btnRestart.addEventListener('click', () => {
        resetGame();
        canvas.focus();
    });
}

if (btnResume) {
    btnResume.addEventListener('click', () => {
        pause();
    });
}

if (btnPause) {
    btnPause.addEventListener('click', () => {
        pause();
    });
}

// Initial Setup
// Don't auto-start. Show start screen.
board = new Board(ctx); // Draw empty board
board.draw();
overlayTitle.textContent = "現代俄羅斯方塊";
overlayMessage.textContent = "準備開始挑戰了嗎？";
btnStart.classList.remove('hidden');
btnRestart.classList.add('hidden');
btnResume.classList.add('hidden');
overlay.classList.remove('hidden');

console.log("Game Script Loaded");
