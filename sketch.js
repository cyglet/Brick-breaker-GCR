// Paletka
const PADDLE_BASE_WIDTH = 120;
let paddleWidth = PADDLE_BASE_WIDTH;
const paddleHeight = 20;
const paddleSpeed = 8;
let paddleX;

// Piłki
let balls = [];
const ballSize = 16;
let baseBallSpeed = 4;

// Cegiełki
let bricks = [];
let brickRows = 5;
let brickCols = 8;
let brickWidth = 80;
const brickHeight = 25;
let totalBricks = 0;

// Stan gry
let score = 0;
let lives = 3;
let gameState = "playing";

// Poziomy trudności
const levelConfigs = [
  { id: 1, rows: 4, cols: 7, speed: 4 },
  { id: 2, rows: 5, cols: 8, speed: 5 },
  { id: 3, rows: 6, cols: 9, speed: 5.5 },
];

let currentLevel = 1;

// Bonusy
let powerUps = [];
const POWER_UP_CHANCE = 0.25;
const POWER_UP_SIZE = 20;
const POWER_UP_SPEED = 3;

let powerUpTimer = 0;
const POWER_UP_DURATION = 10 * 60; // ok. 10 sekund

// HTML
let levelSelectElement;
let restartButton;

// Setup
function setup() {
  let canvas = createCanvas(640, 480);
  canvas.parent("game-container");

  levelSelectElement = document.getElementById("levelSelect");
  restartButton = document.getElementById("restartBtn");

  levelSelectElement.addEventListener("change", () => {
    currentLevel = parseInt(levelSelectElement.value);
    applyLevelConfig();
    resetGame();
  });

  restartButton.addEventListener("click", () => {
    resetGame();
  });

  applyLevelConfig();
  resetGame();
}

// Ustawienia dla poziomu
function applyLevelConfig() {
  const level = levelConfigs.find((lvl) => lvl.id === currentLevel);
  const cfg = level || levelConfigs[0];

  brickRows = cfg.rows;
  brickCols = cfg.cols;
  baseBallSpeed = cfg.speed;

  brickWidth = width / brickCols;
}

// Reset gry
function resetGame() {
  paddleWidth = PADDLE_BASE_WIDTH;
  paddleX = width / 2 - paddleWidth / 2;

  resetBalls();
  initBricks();

  score = 0;
  lives = 3;
  gameState = "playing";

  powerUps = [];
  powerUpTimer = 0;
}

function resetBalls() {
  balls = [createBall()];
}

function createBall(x = width / 2, y = height / 2) {
  const dir = random() < 0.5 ? 1 : -1;
  return {
    x,
    y,
    vx: baseBallSpeed * dir,
    vy: -baseBallSpeed,
  };
}

// Tworzenie cegiełek
function initBricks() {
  bricks = [];
  totalBricks = 0;

  for (let row = 0; row < brickRows; row++) {
    bricks[row] = [];
    for (let col = 0; col < brickCols; col++) {
      bricks[row][col] = true;
      totalBricks++;
    }
  }
}

// Główna pętla
function draw() {
  // Tło z prostym gradientem
  background(10, 15, 35);
  noStroke();
  for (let i = 0; i < height; i++) {
    let inter = map(i, 0, height, 0, 1);
    let c = lerpColor(color(15, 20, 60), color(5, 5, 20), inter);
    stroke(c);
    line(0, i, width, i);
  }
  noStroke();

  drawHUD();

  if (gameState === "playing") {
    handleInput();
    moveBalls();
    checkCollisions();
    updatePowerUps();
  }

  drawPaddle();
  drawBalls();
  drawBricks();
  drawPowerUps();
  drawMessages();

  if (powerUpTimer > 0) {
    powerUpTimer--;
    if (powerUpTimer === 0) {
      paddleWidth = PADDLE_BASE_WIDTH;
    }
  }
}

// HUD
function drawHUD() {
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text("Punkty: " + score, 10, 10);
  text("Życia: " + lives, 10, 30);
  text("Poziom: " + currentLevel, 10, 50);

  if (powerUpTimer > 0) {
    textAlign(RIGHT, TOP);
    text("BONUS: szeroka paletka", width - 10, 10);
  }
}

// Sterowanie
function handleInput() {
  if (keyIsDown(LEFT_ARROW)) {
    paddleX -= paddleSpeed;
  }
  if (keyIsDown(RIGHT_ARROW)) {
    paddleX += paddleSpeed;
  }
  paddleX = constrain(paddleX, 0, width - paddleWidth);
}

// Ruch piłek
function moveBalls() {
  const r = ballSize / 2;
  let ballsToRemove = [];

  for (let i = 0; i < balls.length; i++) {
    let b = balls[i];
    b.x += b.vx;
    b.y += b.vy;

    // Boki
    if (b.x - r <= 0 || b.x + r >= width) {
      b.vx *= -1;
    }

    // Góra
    if (b.y - r <= 0) {
      b.vy *= -1;
    }

    // Spadnięcie poniżej ekranu
    if (b.y - r > height) {
      ballsToRemove.push(i);
    }
  }

  // Usuwamy piłki, które spadły
  for (let i = ballsToRemove.length - 1; i >= 0; i--) {
    balls.splice(ballsToRemove[i], 1);
  }

  // Jeśli żadnej piłki nie ma – tracimy życie
  if (balls.length === 0) {
    lives--;
    if (lives > 0) {
      resetBalls();
    } else {
      gameState = "gameover";
    }
  }
}

// Kolizje
function checkCollisions() {
  const r = ballSize / 2;

  // Piłki vs paletka
  for (let b of balls) {
    if (
      b.y + r >= height - paddleHeight &&
      b.y + r <= height &&
      b.x >= paddleX &&
      b.x <= paddleX + paddleWidth &&
      b.vy > 0
    ) {
      b.vy *= -1;
      let hitPos = (b.x - (paddleX + paddleWidth / 2)) / (paddleWidth / 2);
      b.vx = baseBallSpeed * 1.25 * hitPos;
    }
  }

  // Piłki vs cegiełki (prosty wariant – pierwsza kolizja w klatce)
  for (let b of balls) {
    for (let row = 0; row < brickRows; row++) {
      for (let col = 0; col < brickCols; col++) {
        if (bricks[row][col]) {
          let brickX = col * brickWidth;
          let brickY = 80 + row * brickHeight;

          if (
            b.x + r > brickX &&
            b.x - r < brickX + brickWidth &&
            b.y + r > brickY &&
            b.y - r < brickY + brickHeight
          ) {
            bricks[row][col] = false;
            score += 10;
            totalBricks--;
            b.vy *= -1;

            maybeSpawnPowerUp(brickX, brickY);

            if (totalBricks === 0) {
              gameState = "win";
            }
            return;
          }
        }
      }
    }
  }
}

// Rysowanie
function drawPaddle() {
  fill(0, 170, 255);
  rect(paddleX, height - paddleHeight, paddleWidth, paddleHeight, 5);
}

function drawBalls() {
  fill(255, 210, 0);
  for (let b of balls) {
    circle(b.x, b.y, ballSize);
  }
}

function drawBricks() {
  for (let row = 0; row < brickRows; row++) {
    for (let col = 0; col < brickCols; col++) {
      if (bricks[row][col]) {
        let brickX = col * brickWidth;
        let brickY = 80 + row * brickHeight;

        fill(200 - row * 20, 80 + col * 8, 160);
        rect(brickX + 2, brickY + 2, brickWidth - 4, brickHeight - 4, 4);
      }
    }
  }
}

// Bonusy
function maybeSpawnPowerUp(brickX, brickY) {
  if (random() < POWER_UP_CHANCE) {
    // losowo: szeroka paletka lub multiball
    const type = random() < 0.5 ? "widen" : "multi";

    powerUps.push({
      x: brickX + brickWidth / 2,
      y: brickY + brickHeight / 2,
      type,
      active: true,
    });
  }
}

function updatePowerUps() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    let p = powerUps[i];
    if (!p.active) continue;

    p.y += POWER_UP_SPEED;

    // poza ekranem
    if (p.y - POWER_UP_SIZE / 2 > height) {
      powerUps.splice(i, 1);
      continue;
    }

    // złapany przez paletkę
    if (
      p.y + POWER_UP_SIZE / 2 >= height - paddleHeight &&
      p.y - POWER_UP_SIZE / 2 <= height &&
      p.x >= paddleX &&
      p.x <= paddleX + paddleWidth
    ) {
      applyPowerUp(p);
      powerUps.splice(i, 1);
    }
  }
}

function drawPowerUps() {
  for (let p of powerUps) {
    if (!p.active) continue;

    if (p.type === "widen") {
      fill(120, 255, 120);
    } else if (p.type === "multi") {
      fill(255, 140, 0);
    } else {
      fill(255);
    }

    ellipse(p.x, p.y, POWER_UP_SIZE);
    fill(20);
    textAlign(CENTER, CENTER);
    textSize(12);

    if (p.type === "widen") {
      text("W", p.x, p.y); // wide
    } else if (p.type === "multi") {
      text("M", p.x, p.y); // multiball
    }
  }
}

function applyPowerUp(powerUp) {
  if (powerUp.type === "widen") {
    paddleWidth = PADDLE_BASE_WIDTH * 1.7;
    powerUpTimer = POWER_UP_DURATION;
  } else if (powerUp.type === "multi") {
    // multiball – dodajemy nowe piłki na podstawie istniejących
    let newBalls = [];
    for (let b of balls) {
      // dwie dodatkowe piłki z różnymi prędkościami
      newBalls.push({
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
      });
      newBalls.push({
        x: b.x,
        y: b.y,
        vx: -b.vx || baseBallSpeed,
        vy: b.vy,
      });
    }
    balls = balls.concat(newBalls);
  }
}

// Komunikaty
function drawMessages() {
  textAlign(CENTER, CENTER);
  if (gameState === "gameover") {
    fill(255, 80, 80);
    textSize(32);
    text("KONIEC GRY", width / 2, height / 2 - 20);
    textSize(18);
    text(
      "Wciśnij R lub 'Nowa gra', aby zagrać ponownie",
      width / 2,
      height / 2 + 20,
    );
  } else if (gameState === "win") {
    fill(80, 255, 80);
    textSize(32);
    text("WYGRAŁEŚ POZIOM " + currentLevel + "!", width / 2, height / 2 - 20);
    textSize(18);
    text("Zmień poziom lub wciśnij R / 'Nowa gra'", width / 2, height / 2 + 20);
  }
}

// Klawisze
function keyPressed() {
  if (key === "r" || key === "R") {
    resetGame();
  }
}
