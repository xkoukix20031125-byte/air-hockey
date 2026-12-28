
// ==========================================
// AIR HOCKEY
// ARCADE GAME Ver.1.2
// SMART INTERCEPT CPU + 2 PLAYERS
// ==========================================

(() => {
  "use strict";

  // ------------------------------
  // ELEMENTS
  // ------------------------------

  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");
  const rankingScreen = document.getElementById("ranking-screen");

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const cpuButton = document.getElementById("cpu-button");
  const twoButton = document.getElementById("two-button");
  const rankingButton = document.getElementById("ranking-button");

  const backButton = document.getElementById("back-button");
  const rankingBackButton = document.getElementById("ranking-back-button");
  const startButton = document.getElementById("start-button");

  const message = document.getElementById("game-message");
  const score1Element = document.getElementById("score1");
  const score2Element = document.getElementById("score2");
  const modeElement = document.getElementById("game-mode");
  const player2Name = document.getElementById("player2-name");
  const bestScoreElement = document.getElementById("best-score");
  const rankingList = document.getElementById("ranking-list");
  const statusElement = document.getElementById("game-status");

  // ------------------------------
  // GAME SETTINGS
  // ------------------------------

  const W = 800;
  const H = 520;

  const GOAL_WIDTH = 200;
  const GOAL_LEFT = (W - GOAL_WIDTH) / 2;

  const PUCK_RADIUS = 15;
  const MALLET_RADIUS = 34;

  const WIN_SCORE = 7;

  canvas.width = W;
  canvas.height = H;

  let mode = "cpu";
  let playing = false;
  let animationId = null;
  let lastTime = 0;
  let serveTimer = 0;

  let score1 = 0;
  let score2 = 0;

  // CPU AI memory.
  let cpuTargetX = W / 2;
  let cpuTargetY = 85;

  // ------------------------------
  // GAME OBJECTS
  // ------------------------------

  const puck = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    r: PUCK_RADIUS
  };

  const player1 = {
    x: W / 2,
    y: H - 90,
    tx: W / 2,
    ty: H - 90,
    r: MALLET_RADIUS,
    color: "#20caff"
  };

  const player2 = {
    x: W / 2,
    y: 90,
    tx: W / 2,
    ty: 90,
    r: MALLET_RADIUS,
    color: "#ff526c"
  };

  // ------------------------------
  // STORAGE
  // ------------------------------

  const RANKING_KEY = "air_hockey_ranking";
  const BEST_KEY = "air_hockey_best";

  function getRanking() {
    try {
      const data = JSON.parse(localStorage.getItem(RANKING_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveResult(winner, points) {
    const ranking = getRanking();

    ranking.push({
      winner: winner,
      score: points,
      mode: mode === "cpu" ? "VS CPU" : "2 PLAYERS",
      date: new Date().toLocaleDateString("ja-JP")
    });

    ranking.sort((a, b) => b.score - a.score);

    localStorage.setItem(
      RANKING_KEY,
      JSON.stringify(ranking.slice(0, 10))
    );

    const best = Number(localStorage.getItem(BEST_KEY)) || 0;

    if (points > best) {
      localStorage.setItem(BEST_KEY, points);
    }

    updateBestScore();
  }

  function updateBestScore() {
    bestScoreElement.textContent =
      localStorage.getItem(BEST_KEY) || "0";
  }

  // ------------------------------
  // SCREEN MANAGEMENT
  // ------------------------------

  function showScreen(screen) {
    titleScreen.classList.remove("active");
    gameScreen.classList.remove("active");
    rankingScreen.classList.remove("active");

    screen.classList.add("active");
  }

  cpuButton.addEventListener("click", () => {
    startMode("cpu");
  });

  twoButton.addEventListener("click", () => {
    startMode("two");
  });

  rankingButton.addEventListener("click", () => {
    showRanking();
  });

  backButton.addEventListener("click", () => {
    stopGame();
    showScreen(titleScreen);
  });

  rankingBackButton.addEventListener("click", () => {
    showScreen(titleScreen);
  });

  function startMode(selectedMode) {
    mode = selectedMode;

    modeElement.textContent =
      mode === "cpu" ? "VS CPU" : "2 PLAYERS";

    player2Name.textContent =
      mode === "cpu" ? "CPU" : "PLAYER 2";

    score1 = 0;
    score2 = 0;

    updateScores();
    resetObjects();

    message.classList.remove("hidden");
    message.querySelector("h2").textContent = "READY?";
    startButton.textContent = "START GAME";

    statusElement.textContent = "WAITING";

    showScreen(gameScreen);
    draw();
  }

  function stopGame() {
    playing = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  // ------------------------------
  // RESET
  // ------------------------------

  function resetObjects() {
    puck.x = W / 2;
    puck.y = H / 2;
    puck.vx = 0;
    puck.vy = 0;

    player1.x = W / 2;
    player1.y = H - 90;
    player1.tx = player1.x;
    player1.ty = player1.y;

    player2.x = W / 2;
    player2.y = 90;
    player2.tx = player2.x;
    player2.ty = player2.y;

    cpuTargetX = W / 2;
    cpuTargetY = 85;
  }

  function serve() {
    puck.x = W / 2;
    puck.y = H / 2;

    const direction = Math.random() < 0.5 ? -1 : 1;

    puck.vx = (Math.random() - 0.5) * 180;
    puck.vy = direction * 280;

    serveTimer = 0;
  }

  // ------------------------------
  // START GAME
  // ------------------------------

  startButton.addEventListener("click", () => {
    if (playing) return;

    score1 = 0;
    score2 = 0;

    updateScores();
    resetObjects();

    playing = true;
    message.classList.add("hidden");

    statusElement.textContent = "PLAYING";

    serve();
    lastTime = performance.now();

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(gameLoop);
  });

  // ------------------------------
  // SCORE
  // ------------------------------

  function updateScores() {
    score1Element.textContent = score1;
    score2Element.textContent = score2;
  }

  function goal(player) {
    if (!playing) return;

    if (player === 1) {
      score1++;
    } else {
      score2++;
    }

    updateScores();

    if (score1 >= WIN_SCORE || score2 >= WIN_SCORE) {
      finishGame();
      return;
    }

    resetObjects();
    serveTimer = 0.8;

    statusElement.textContent = "GOAL!";
  }

  function finishGame() {
    playing = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    const playerWon = score1 > score2;

    const winner = playerWon
      ? "PLAYER 1"
      : mode === "cpu"
        ? "CPU"
        : "PLAYER 2";

    if (playerWon) {
      saveResult("PLAYER 1", score1);
    }

    if (mode === "two" && !playerWon) {
      saveResult("PLAYER 2", score2);
    }

    message.classList.remove("hidden");

    message.querySelector("h2").textContent =
      playerWon ? "YOU WIN!" : "GAME OVER";

    startButton.textContent = "PLAY AGAIN";

    statusElement.textContent = "FINISHED";
  }

  // ------------------------------
  // INPUT
  // ------------------------------

  function moveMallet(mallet, x, y) {
    mallet.tx = Math.max(
      mallet.r,
      Math.min(W - mallet.r, x)
    );

    mallet.ty = Math.max(
      mallet.r + (mallet === player2 ? 0 : H / 2),
      Math.min(
        H - mallet.r - (mallet === player1 ? 0 : H / 2),
        y
      )
    );
  }

  function getPosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  const pointers = new Map();

  canvas.addEventListener("pointerdown", event => {
    event.preventDefault();

    canvas.setPointerCapture(event.pointerId);

    const pos = getPosition(event);

    pointers.set(event.pointerId, pos);

    if (mode === "two" && pos.y < H / 2) {
      moveMallet(player2, pos.x, pos.y);
    } else {
      moveMallet(player1, pos.x, pos.y);
    }
  });

  canvas.addEventListener("pointermove", event => {
    const pos = getPosition(event);

    if (mode === "two" && pos.y < H / 2) {
      moveMallet(player2, pos.x, pos.y);
    } else {
      moveMallet(player1, pos.x, pos.y);
    }

    pointers.set(event.pointerId, pos);
  });

  function releasePointer(event) {
    pointers.delete(event.pointerId);
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);

  // ------------------------------
  // CPU AI Ver.1.2
  // SMART INTERCEPT AI
  // ------------------------------

  function updateCPU(dt) {
    if (mode !== "cpu") return;

    const centerX = W / 2;
    const homeY = 85;

    let targetX = centerX;
    let targetY = homeY;

    // Predict puck movement.
    const predictionTime = 0.35;

    let predictedX = puck.x + puck.vx * predictionTime;
    let predictedY = puck.y + puck.vy * predictionTime;

    // Simulate side wall bounces.
    const left = PUCK_RADIUS;
    const right = W - PUCK_RADIUS;
    const width = right - left;

    let relativeX = predictedX - left;
    const period = width * 2;

    relativeX = ((relativeX % period) + period) % period;

    if (relativeX > width) {
      relativeX = period - relativeX;
    }

    predictedX = left + relativeX;

    // React when puck approaches CPU.
    const approaching = puck.vy < -30;

    if (approaching && puck.y < H * 0.75) {
      targetX = predictedX;

      targetY = Math.max(
        75,
        Math.min(
          H / 2 - MALLET_RADIUS - 20,
          predictedY - 50
        )
      );
    } else {
      // Defensive positioning.
      targetX = centerX + (puck.x - centerX) * 0.18;
      targetY = homeY;
    }

    // Avoid extreme corners.
    targetX = Math.max(
      90,
      Math.min(W - 90, targetX)
    );

    targetY = Math.max(
      65,
      Math.min(
        H / 2 - MALLET_RADIUS - 15,
        targetY
      )
    );

    // Smooth target movement.
    const targetSmooth = Math.min(1, dt * 4);

    cpuTargetX += (targetX - cpuTargetX) * targetSmooth;
    cpuTargetY += (targetY - cpuTargetY) * targetSmooth;

    // Move toward target.
    const dx = cpuTargetX - player2.x;
    const dy = cpuTargetY - player2.y;

    const distance = Math.hypot(dx, dy);

    const speed = 330;

    if (distance > 1) {
      const move = Math.min(speed * dt, distance);

      player2.x += (dx / distance) * move;
      player2.y += (dy / distance) * move;
    }

    player2.tx = player2.x;
    player2.ty = player2.y;
  }

  // ------------------------------
  // MALLET MOVEMENT
  // ------------------------------

  function updateMallet(mallet, dt) {
    const smooth = Math.min(1, dt * 18);

    mallet.x += (mallet.tx - mallet.x) * smooth;
    mallet.y += (mallet.ty - mallet.y) * smooth;
  }

  // ------------------------------
  // COLLISION
  // ------------------------------

  function collideMallet(mallet) {
    const dx = puck.x - mallet.x;
    const dy = puck.y - mallet.y;

    const distance = Math.hypot(dx, dy);
    const minimum = puck.r + mallet.r;

    if (distance >= minimum || distance === 0) return;

    const nx = dx / distance;
    const ny = dy / distance;

    puck.x = mallet.x + nx * minimum;
    puck.y = mallet.y + ny * minimum;

    const dot = puck.vx * nx + puck.vy * ny;

    if (dot < 0) {
      puck.vx -= 2 * dot * nx;
      puck.vy -= 2 * dot * ny;
    }

    puck.vx += nx * 45;
    puck.vy += ny * 45;

    const speed = Math.hypot(puck.vx, puck.vy);
    const maxSpeed = 850;

    if (speed > maxSpeed) {
      puck.vx = puck.vx / speed * maxSpeed;
      puck.vy = puck.vy / speed * maxSpeed;
    }
  }

  // ------------------------------
  // PHYSICS
  // ------------------------------

  function updatePhysics(dt) {
    if (serveTimer > 0) {
      serveTimer -= dt;

      if (serveTimer <= 0) {
        serve();
      }

      return;
    }

    puck.x += puck.vx * dt;
    puck.y += puck.vy * dt;

    puck.vx *= Math.pow(0.999, dt * 60);
    puck.vy *= Math.pow(0.999, dt * 60);

    // Side walls.
    if (puck.x - puck.r < 0) {
      puck.x = puck.r;
      puck.vx = Math.abs(puck.vx);
    }

    if (puck.x + puck.r > W) {
      puck.x = W - puck.r;
      puck.vx = -Math.abs(puck.vx);
    }

    // Top goal.
    if (puck.y < puck.r) {
      if (
        puck.x > GOAL_LEFT &&
        puck.x < GOAL_LEFT + GOAL_WIDTH
      ) {
        goal(1);
        return;
      } else {
        puck.y = puck.r;
        puck.vy = Math.abs(puck.vy);
      }
    }

    // Bottom goal.
    if (puck.y > H - puck.r) {
      if (
        puck.x > GOAL_LEFT &&
        puck.x < GOAL_LEFT + GOAL_WIDTH
      ) {
        goal(2);
        return;
      } else {
        puck.y = H - puck.r;
        puck.vy = -Math.abs(puck.vy);
      }
    }

    collideMallet(player1);
    collideMallet(player2);
  }

  // ------------------------------
  // DRAW TABLE
  // ------------------------------

  function drawTable() {
    const gradient = ctx.createLinearGradient(0, 0, W, H);

    gradient.addColorStop(0, "#087da8");
    gradient.addColorStop(0.5, "#075b85");
    gradient.addColorStop(1, "#06466d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#c3f2ff";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.strokeStyle = "#a5eaff";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(8, H / 2);
    ctx.lineTo(W - 8, H / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 75, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ff526c";
    ctx.fillRect(GOAL_LEFT, 0, GOAL_WIDTH, 9);

    ctx.fillStyle = "#20caff";
    ctx.fillRect(GOAL_LEFT, H - 9, GOAL_WIDTH, 9);

    ctx.shadowBlur = 18;
    ctx.shadowColor = "#ffffff";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.strokeRect(GOAL_LEFT, 0, GOAL_WIDTH, 9);
    ctx.strokeRect(GOAL_LEFT, H - 9, GOAL_WIDTH, 9);

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffffff12";
    ctx.fillRect(8, 8, W - 16, H / 2 - 8);
    ctx.fillRect(8, H / 2, W - 16, H / 2 - 8);
  }

  // ------------------------------
  // DRAW MALLETS
  // ------------------------------

  function drawMallet(mallet) {
    ctx.save();

    ctx.shadowColor = mallet.color;
    ctx.shadowBlur = 22;

    ctx.fillStyle = mallet.color;
    ctx.beginPath();
    ctx.arc(mallet.x, mallet.y, mallet.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#ffffff55";
    ctx.beginPath();
    ctx.arc(
      mallet.x - 8,
      mallet.y - 9,
      mallet.r * 0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }

  // ------------------------------
  // DRAW PUCK
  // ------------------------------

  function drawPuck() {
    ctx.save();

    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 18;

    const gradient = ctx.createRadialGradient(
      puck.x - 5,
      puck.y - 5,
      2,
      puck.x,
      puck.y,
      puck.r
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.4, "#b8c8d5");
    gradient.addColorStop(1, "#15212c");

    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ------------------------------
  // DRAW GAME
  // ------------------------------

  function draw() {
    ctx.clearRect(0, 0, W, H);

    drawTable();

    drawMallet(player2);
    drawMallet(player1);

    drawPuck();
  }

  // ------------------------------
  // GAME LOOP
  // ------------------------------

  function gameLoop(time) {
    if (!playing) return;

    let dt = (time - lastTime) / 1000;
    lastTime = time;

    dt = Math.min(dt, 0.033);

    updateCPU(dt);

    updateMallet(player1, dt);

    if (mode === "two") {
      updateMallet(player2, dt);
    }

    updatePhysics(dt);

    draw();

    if (playing) {
      animationId = requestAnimationFrame(gameLoop);
    }
  }

  // ------------------------------
  // RANKING
  // ------------------------------

  function showRanking() {
    const ranking = getRanking();

    rankingList.innerHTML = "";

    if (ranking.length === 0) {
      rankingList.textContent = "NO RECORDS YET.";
    } else {
      ranking.forEach((record, index) => {
        const row = document.createElement("div");

        row.style.cssText = `
          display:flex;
          justify-content:space-between;
          align-items:center;
          padding:15px 5px;
          border-bottom:1px solid #31506c;
          gap:8px;
          font-size:12px;
        `;

        const rank = document.createElement("strong");
        rank.textContent = "#" + (index + 1);
        rank.style.color = "#19caff";

        const name = document.createElement("span");
        name.textContent = record.winner + " / " + record.mode;

        const points = document.createElement("strong");
        points.textContent = record.score + " PT";
        points.style.color = "#ffcf55";

        row.append(rank, name, points);

        rankingList.appendChild(row);
      });
    }

    showScreen(rankingScreen);
  }

  // ------------------------------
  // INITIALIZE
  // ------------------------------

  updateBestScore();

  resetObjects();
  draw();

  console.log("AIR HOCKEY Ver.1.2 initialized!");

})();
