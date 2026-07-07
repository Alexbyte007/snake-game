const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const overlay = document.querySelector("#overlay");
const statusLabel = document.querySelector("#statusLabel");
const startBtn = document.querySelector("#startBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const resetBtn = document.querySelector("#resetBtn");
const speedButtons = [...document.querySelectorAll(".speed-btn")];
const padButtons = [...document.querySelectorAll(".pad-btn")];

const grid = 24;
const tile = canvas.width / grid;
const speeds = {
  slow: 150,
  normal: 115,
  fast: 82,
};
const text = {
  ready: "\u51c6\u5907",
  paused: "\u6682\u505c",
  continue: "\u7ee7\u7eed",
  over: "\u7ed3\u675f",
  restart: "\u91cd\u5f00",
  start: "\u5f00\u59cb",
};

let snake;
let food;
let direction;
let queuedDirection;
let score;
let best = Number(localStorage.getItem("snake-best") || 0);
let running = false;
let paused = false;
let finished = false;
let activeSpeed = "slow";
let timer = null;

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

bestEl.textContent = best;
resetGame();
draw();
showOverlay(text.ready, true);

function resetGame() {
  const start = Math.floor(grid / 2);
  snake = [
    { x: start, y: start },
    { x: start - 1, y: start },
    { x: start - 2, y: start },
  ];
  direction = directions.right;
  queuedDirection = directions.right;
  score = 0;
  running = false;
  paused = false;
  finished = false;
  updateScore();
  placeFood();
  stopLoop();
  setPauseIcon(false);
}

function startGame() {
  if (finished) resetGame();
  running = true;
  paused = false;
  finished = false;
  hideOverlay();
  setPauseIcon(false);
  startLoop();
}

function startLoop() {
  stopLoop();
  timer = window.setInterval(step, speeds[activeSpeed]);
}

function stopLoop() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
}

function togglePause() {
  if (!running || finished) return;
  paused = !paused;
  setPauseIcon(paused);
  if (paused) {
    stopLoop();
    showOverlay(text.paused, true);
  } else {
    hideOverlay();
    startLoop();
  }
}

function setPauseIcon(isPaused) {
  pauseBtn.title = isPaused ? text.continue : text.paused;
  pauseBtn.setAttribute("aria-label", isPaused ? text.continue : text.paused);
  pauseBtn.innerHTML = isPaused
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>';
}

function step() {
  direction = queuedDirection;
  const head = snake[0];
  const next = {
    x: head.x + direction.x,
    y: head.y + direction.y,
  };

  const hitWall = next.x < 0 || next.x >= grid || next.y < 0 || next.y >= grid;
  const willGrow = next.x === food.x && next.y === food.y;
  const bodyToCheck = willGrow ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((segment) => segment.x === next.x && segment.y === next.y);

  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  snake.unshift(next);
  if (willGrow) {
    score += activeSpeed === "fast" ? 15 : activeSpeed === "normal" ? 12 : 10;
    updateScore();
    placeFood();
  } else {
    snake.pop();
  }

  draw();
}

function gameOver() {
  finished = true;
  running = false;
  stopLoop();
  if (score > best) {
    best = score;
    localStorage.setItem("snake-best", String(best));
    bestEl.textContent = best;
  }
  draw();
  showOverlay(text.over, true);
}

function updateScore() {
  scoreEl.textContent = score;
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * grid),
      y: Math.floor(Math.random() * grid),
    };
  } while (snake.some((segment) => segment.x === food.x && segment.y === food.y));
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawFood();
  drawSnake();
}

function drawBoard() {
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#dce8dd" : "#cfdecb";
      ctx.fillRect(x * tile, y * tile, tile, tile);
    }
  }

  ctx.strokeStyle = "rgba(20, 35, 29, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= grid; i += 1) {
    const p = i * tile + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, canvas.height);
    ctx.moveTo(0, p);
    ctx.lineTo(canvas.width, p);
    ctx.stroke();
  }
}

function drawFood() {
  const cx = food.x * tile + tile / 2;
  const cy = food.y * tile + tile / 2;
  ctx.fillStyle = "#d34c36";
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0b44c";
  ctx.beginPath();
  ctx.arc(cx - tile * 0.09, cy - tile * 0.1, tile * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const inset = index === 0 ? 2 : 3;
    const radius = index === 0 ? 7 : 6;
    const x = segment.x * tile + inset;
    const y = segment.y * tile + inset;
    const size = tile - inset * 2;
    ctx.fillStyle = index === 0 ? "#0f2f29" : "#213f35";
    roundRect(ctx, x, y, size, size, radius);
    ctx.fill();

    if (index === 0) drawEyes(segment);
  });
}

function drawEyes(head) {
  const centerX = head.x * tile + tile / 2;
  const centerY = head.y * tile + tile / 2;
  const horizontal = direction.x !== 0;
  const eyeOffset = tile * 0.18;
  const forward = tile * 0.16;
  ctx.fillStyle = "#fbfcfa";

  if (horizontal) {
    const eyeX = centerX + Math.sign(direction.x) * forward;
    ctx.beginPath();
    ctx.arc(eyeX, centerY - eyeOffset, tile * 0.08, 0, Math.PI * 2);
    ctx.arc(eyeX, centerY + eyeOffset, tile * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const eyeY = centerY + Math.sign(direction.y) * forward;
    ctx.beginPath();
    ctx.arc(centerX - eyeOffset, eyeY, tile * 0.08, 0, Math.PI * 2);
    ctx.arc(centerX + eyeOffset, eyeY, tile * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function showOverlay(label, showButton) {
  statusLabel.textContent = label;
  startBtn.style.display = showButton ? "inline-flex" : "none";
  startBtn.querySelector("span").textContent =
    label === text.paused ? text.continue : label === text.over ? text.restart : text.start;
  overlay.classList.add("show");
}

function hideOverlay() {
  overlay.classList.remove("show");
}

function requestDirection(nextDirection) {
  const reverse = nextDirection.x + direction.x === 0 && nextDirection.y + direction.y === 0;
  if (!reverse) queuedDirection = nextDirection;
}

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  if (keyMap[event.key]) {
    event.preventDefault();
    requestDirection(directions[keyMap[event.key]]);
    if (!running && !finished) startGame();
  }

  if (event.key === " ") {
    event.preventDefault();
    running ? togglePause() : startGame();
  }
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
resetBtn.addEventListener("click", () => {
  resetGame();
  draw();
  showOverlay(text.ready, true);
});

speedButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeSpeed = button.dataset.speed;
    speedButtons.forEach((item) => item.classList.toggle("active", item === button));
    if (running && !paused) startLoop();
  });
});

padButtons.forEach((button) => {
  button.addEventListener("click", () => {
    requestDirection(directions[button.dataset.dir]);
    if (!running && !finished) startGame();
  });
});

let touchStart = null;

canvas.addEventListener("pointerdown", (event) => {
  touchStart = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    requestDirection(directions[dx > 0 ? "right" : "left"]);
  } else {
    requestDirection(directions[dy > 0 ? "down" : "up"]);
  }

  if (!running && !finished) startGame();
});
