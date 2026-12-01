/* 猜拳快手 · 主程式
   使用 Teachable Machine 圖片模型（TensorFlow.js）辨識手勢。
   影像只在瀏覽器內處理，不會上傳到任何伺服器。 */
(function () {
  "use strict";

  var MODEL_URL = "./model/model.json";
  var METADATA_URL = "./model/metadata.json";
  var CONFIDENCE_MIN = 0.8; // 低於 80% 不計分
  var ROUND_SECONDS = 3;
  var SNAPSHOT_SIZE = 480;
  var MODEL_TIMEOUT_MS = 60000;

  // 合併計算時使用的標籤別名；若模型標籤不同，只要調整這裡即可。
  var FORCED_CPU_ALIASES = {
    scissors: "scissors", "剪刀": "scissors", "剪": "scissors",
    rock: "rock", "石頭": "rock", "石头": "rock", "石": "rock",
    paper: "paper", "布": "paper"
  };

  var RPS = window.RPS;
  var MOVE_INFO = RPS.MOVE_INFO;

  var el = {
    statusPill: document.getElementById("statusPill"),
    statusText: document.getElementById("statusText"),
    testPill: document.getElementById("testPill"),
    video: document.getElementById("video"),
    snapshot: document.getElementById("snapshot"),
    placeholder: document.getElementById("placeholder"),
    phTitle: document.getElementById("phTitle"),
    phSub: document.getElementById("phSub"),
    stageBadge: document.getElementById("stageBadge"),
    countdown: document.getElementById("countdown"),
    flash: document.getElementById("flash"),
    openCamBtn: document.getElementById("openCamBtn"),
    throwBtn: document.getElementById("throwBtn"),
    againBtn: document.getElementById("againBtn"),
    endBtn: document.getElementById("endBtn"),
    errorCard: document.getElementById("errorCard"),
    errorTitle: document.getElementById("errorTitle"),
    errorDesc: document.getElementById("errorDesc"),
    errorSteps: document.getElementById("errorSteps"),
    errorRetryBtn: document.getElementById("errorRetryBtn"),
    youScore: document.getElementById("youScore"),
    cpuScore: document.getElementById("cpuScore"),
    drawScore: document.getElementById("drawScore"),
    roundNum: document.getElementById("roundNum"),
    resetBtn: document.getElementById("resetBtn"),
    resultCard: document.getElementById("resultCard"),
    confidenceLabel: document.getElementById("confidenceLabel"),
    youEmoji: document.getElementById("youEmoji"),
    youName: document.getElementById("youName"),
    cpuEmoji: document.getElementById("cpuEmoji"),
    cpuName: document.getElementById("cpuName"),
    verdictMain: document.getElementById("verdictMain"),
    verdictSub: document.getElementById("verdictSub"),
    topLabel: document.getElementById("topLabel"),
    topScore: document.getElementById("topScore"),
    meterFill: document.getElementById("meterFill"),
    probDetail: document.getElementById("probDetail"),
    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty"),
    historyCount: document.getElementById("historyCount"),
    modelInfo: document.getElementById("modelInfo")
  };

  var state = {
    model: null,
    labels: [],
    labelMap: {},
    stream: null,
    busy: false,
    settled: false,
    ended: true,
    round: 0,
    roundGen: 0,
    score: { win: 0, lose: 0, draw: 0 },
    history: [],
    forcedCpu: null
  };

  var loadSeq = 0;
  var snapshotCtx = el.snapshot.getContext("2d");

  /* ---------------- 工具函式 ---------------- */

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function formatPct(value) {
    return Math.round(value * 100) + "%";
  }

  function withTimeout(promise, ms, message) {
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () { reject(new Error(message)); }, ms);
    });
    return Promise.race([promise, timeout]).finally(function () {
      clearTimeout(timer);
    });
  }

  function setStatus(text, mode) {
    el.statusText.textContent = text;
    el.statusPill.dataset.state = mode || "idle";
  }

  function setBadge(text) {
    el.stageBadge.textContent = text;
  }

  function setCountdown(text) {
    el.countdown.textContent = text || "";
    el.countdown.classList.remove("pop");
    if (text) {
      // 強制重新觸發動畫
      void el.countdown.offsetWidth;
      el.countdown.classList.add("pop");
    }
  }

  function flashStage() {
    el.flash.classList.remove("on");
    void el.flash.offsetWidth;
    el.flash.classList.add("on");
    setTimeout(function () { el.flash.classList.remove("on"); }, 520);
  }

  /* ---------------- 模型 ---------------- */

  function buildLabelMap(labels) {
    var map = {};
    labels.forEach(function (label) {
      var move = matchMove(label);
      if (move && Object.keys(map).every(function (key) { return map[key] !== move; })) {
        map[label] = move;
      }
    });
    return map;
  }

  function matchMove(label) {
    var text = String(label).trim().toLowerCase();
    if (/剪刀|剪|scissor/.test(text)) return "scissors";
    if (/石頭|石头|石|rock|stone/.test(text)) return "rock";
    if (/布|paper/.test(text)) return "paper";
    return null;
  }

  function renderModelInfo() {
    el.modelInfo.textContent = "模型標籤：" + state.labels.join("、");
  }

  function styleActionButtons() {
    var cameraOpen = !!state.stream;
    el.openCamBtn.classList.toggle("btn-primary", !cameraOpen);
    el.openCamBtn.classList.toggle("btn-ghost", cameraOpen);
    el.throwBtn.classList.toggle("btn-primary", cameraOpen);
    el.throwBtn.classList.toggle("btn-ghost", !cameraOpen);
  }

  async function loadModel() {
    var seq = ++loadSeq;
    hideError();
    state.model = null;
    setStatus("正在載入模型…", "loading");
    el.openCamBtn.disabled = true;
    el.throwBtn.disabled = true;
    el.phTitle.textContent = "正在載入模型…";
    el.phSub.textContent = "第一次開啟需要讀取 TensorFlow.js 模型，請稍候。";

    try {
      if (!window.tf) throw new Error("TensorFlow.js 沒有載入，請確認 vendor/tf.min.js 存在。");
      if (!window.tmImage) throw new Error("Teachable Machine 圖片函式庫沒有載入，請確認 vendor/teachablemachine-image.min.js 存在。");
      await tf.ready();

      var model = await withTimeout(
        tmImage.load(MODEL_URL, METADATA_URL),
        MODEL_TIMEOUT_MS,
        "模型載入逾時，請確認 model/ 內的檔案是否完整。"
      );
      if (seq !== loadSeq) return;

      var labels = model.getClassLabels();
      var labelMap = buildLabelMap(labels);
      var mapped = Object.keys(labelMap).map(function (key) { return labelMap[key]; });
      var missing = ["scissors", "rock", "paper"].filter(function (move) {
        return mapped.indexOf(move) === -1;
      });

      if (missing.length) {
        throw new Error(
          "模型標籤無法對應到遊戲手勢，缺少：" +
          missing.map(function (move) { return MOVE_INFO[move].label; }).join("、") +
          "。目前標籤為：" + labels.join("、")
        );
      }

      state.model = model;
      state.labels = labels;
      state.labelMap = labelMap;

      renderModelInfo();
      el.openCamBtn.disabled = false;
      el.throwBtn.disabled = true;
      el.phTitle.textContent = "鏡頭尚未開啟";
      el.phSub.textContent = "按「開啟鏡頭」並允許攝影機權限，就能開始出拳。";
      setBadge("待機");
      setStatus("模型就緒", "idle");
      setCountdown("");
    } catch (error) {
      if (seq !== loadSeq) return;
      console.error(error);
      state.model = null;
      setStatus("模型載入失敗", "error");
      setBadge("模型錯誤");
      el.phTitle.textContent = "模型載入失敗";
      el.phSub.textContent = "請依照下方步驟檢查，修正後按「重新載入模型」。";
      el.openCamBtn.disabled = true;
      el.throwBtn.disabled = true;
      showModelError(error);
    }
  }

  function showModelError(error) {
    showError({
      title: "無法載入猜拳模型",
      desc: "錯誤訊息：" + (error && error.message ? error.message : String(error)),
      steps: [
        "請用 http://localhost 開啟本頁，不要直接雙擊 index.html（file:// 會被瀏覽器安全限制擋住）。",
        "確認 model/ 資料夾與 index.html 在同一層，且包含 model.json、weights.bin、metadata.json。",
        "開啟開發者工具（F12）的 Console 與 Network，確認模型檔案回傳 200 而不是 404 或 CORS 錯誤。",
        "確認網路可正常載入頁面中的 vendor/ 函式庫，或重新整理頁面再試一次。"
      ],
      retryLabel: "重新載入模型",
      onRetry: loadModel
    });
  }

  /* ---------------- 相機 ---------------- */

  async function openCamera() {
    if (state.stream) return true;
    hideError();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError({ name: "SecurityError", message: "此瀏覽器不支援 getUserMedia，或目前不是安全來源。" });
      setStatus("鏡頭無法開啟", "error");
      return false;
    }

    setStatus("正在開啟鏡頭…", "loading");
    el.openCamBtn.disabled = true;

    try {
      var stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 }
        }
      });

      state.stream = stream;
      el.video.srcObject = stream;
      await waitForVideo();

      el.video.hidden = false;
      el.snapshot.hidden = true;
      el.placeholder.hidden = true;
      el.errorCard.hidden = true;
      styleActionButtons();
      el.openCamBtn.disabled = true;
      el.endBtn.disabled = false;
      el.throwBtn.disabled = false;
      el.throwBtn.hidden = false;
      el.throwBtn.textContent = "✊ 出拳";
      el.againBtn.hidden = true;
      state.ended = false;
      setBadge("鏡頭已開啟");
      setStatus("鏡頭已開啟", "live");
      return true;
    } catch (error) {
      console.error(error);
      stopCamera();
      if (state.model) el.openCamBtn.disabled = false;
      setStatus("鏡頭無法開啟", "error");
      setBadge("鏡頭錯誤");
      showCameraError(error);
      return false;
    }
  }

  function waitForVideo() {
    return new Promise(function (resolve, reject) {
      var video = el.video;
      var timer = null;

      function cleanup() {
        clearTimeout(timer);
        video.removeEventListener("loadeddata", onReady);
        video.removeEventListener("error", onError);
      }

      function onReady() {
        cleanup();
        resolve();
      }

      function onError() {
        cleanup();
        reject(new Error("無法播放鏡頭畫面，請確認攝影機沒有被其他程式占用。"));
      }

      if (video.readyState >= 2 && video.videoWidth) {
        resolve();
        return;
      }

      video.addEventListener("loadeddata", onReady);
      video.addEventListener("error", onError);
      timer = setTimeout(function () {
        cleanup();
        reject(new Error("等待鏡頭畫面逾時，請確認攝影機是否正常。"));
      }, 12000);

      var playing = video.play();
      if (playing && typeof playing.catch === "function") {
        playing.catch(function () { /* 由 loadeddata / timeout 處理 */ });
      }
    });
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach(function (track) { track.stop(); });
    }
    state.stream = null;
    if (el.video.srcObject) el.video.srcObject = null;
    el.video.pause();
  }

  function showCameraError(error) {
    var name = (error && error.name) || "";
    var isPermission = name === "NotAllowedError" || name === "PermissionDeniedError";
    var isMissing = name === "NotFoundError" || name === "DevicesNotFoundError";
    var isBusy = name === "NotReadableError" || name === "TrackStartError";
    var isSecurity = name === "SecurityError" || !window.isSecureContext;

    var title = "無法開啟鏡頭";
    var desc = error && error.message ? "錯誤訊息：" + error.message : "";
    var first = "點網址列左側的鎖頭或相機圖示，把「攝影機」改成「允許」，然後重新整理頁面。";

    if (isMissing) {
      title = "找不到可用的鏡頭";
      first = "確認電腦有連接視訊鏡頭且沒有被停用（Windows：設定 → 隱私權 → 相機）。";
    } else if (isBusy) {
      title = "鏡頭正被其他程式使用";
      first = "關閉 Zoom、Teams、OBS 或相機 App 等正在使用鏡頭的程式，再按「重新開啟鏡頭」。";
    } else if (isSecurity) {
      title = "瀏覽器阻擋了鏡頭";
      desc = "目前環境不允許使用攝影機，通常是因為直接用 file:// 開啟，或不是 localhost。";
      first = "改用 http://localhost:連接埠/ 開啟，例如在資料夾執行 python -m http.server 8000。";
    } else if (isPermission) {
      title = "鏡頭權限被拒絕";
    }

    showError({
      title: title,
      desc: desc,
      steps: [
        first,
        "確認網址是 http://localhost:連接埠/（file:// 或區網 IP 可能無法取得鏡頭權限）。",
        "關閉其他正在使用鏡頭的程式，或重新插拔視訊鏡頭。",
        "使用最新版 Chrome、Edge 或 Firefox；必要時重新整理頁面再試一次。"
      ],
      retryLabel: "重新開啟鏡頭",
      onRetry: handleOpenCamera
    });

    el.placeholder.hidden = false;
    el.phTitle.textContent = "鏡頭無法開啟";
    el.phSub.textContent = "請依照下方提示檢查攝影機權限，修正後再試一次。";
    styleActionButtons();
    el.openCamBtn.disabled = false;
  }

  /* ---------------- 錯誤卡片 ---------------- */

  function showError(options) {
    el.errorTitle.textContent = options.title || "發生錯誤";
    el.errorDesc.textContent = options.desc || "";
    el.errorSteps.innerHTML = "";
    (options.steps || []).forEach(function (step) {
      var li = document.createElement("li");
      li.textContent = step;
      el.errorSteps.appendChild(li);
    });
    el.errorRetryBtn.textContent = options.retryLabel || "重試";
    el.errorRetryBtn.onclick = function () {
      if (typeof options.onRetry === "function") options.onRetry();
    };
    el.errorCard.hidden = false;
  }

  function hideError() {
    el.errorCard.hidden = true;
    el.errorRetryBtn.onclick = null;
  }

  /* ---------------- 回合流程 ---------------- */

  async function handleOpenCamera() {
    if (!state.model || state.busy) return;
    var ok = await openCamera();
    if (!ok) return;
    resetRoundUI();
  }

  function resetRoundUI() {
    state.busy = false;
    state.settled = false;

    el.resultCard.dataset.outcome = "";
    el.countdown.textContent = "";
    el.countdown.classList.remove("pop");
    el.snapshot.hidden = true;
    el.video.hidden = false;
    el.placeholder.hidden = !!state.stream;

    el.throwBtn.textContent = "✊ 出拳";
    el.throwBtn.hidden = false;
    el.throwBtn.disabled = !state.stream;
    el.againBtn.hidden = true;
    el.againBtn.textContent = "🔁 再玩一局";
    styleActionButtons();
    el.openCamBtn.disabled = !!state.stream;
    el.endBtn.disabled = !state.stream;

    el.confidenceLabel.textContent = "等待出拳";
    el.youEmoji.textContent = "❔";
    el.youName.textContent = "—";
    el.cpuEmoji.textContent = "❔";
    el.cpuName.textContent = "—";

    el.verdictMain.textContent = state.stream ? "這一局，誰贏？" : "鏡頭尚未開啟";
    el.verdictSub.textContent = state.stream
      ? "按「出拳」，倒數三秒結束時會擷取一張影像辨識。"
      : "按「開啟鏡頭」並允許攝影機權限，就能開始出拳。";

    el.topLabel.textContent = "—";
    el.topScore.textContent = "—";
    el.meterFill.style.width = "0%";
    el.meterFill.classList.remove("low");
    el.probDetail.textContent = "";

    if (state.stream) {
      setBadge("鏡頭已開啟");
      setStatus("鏡頭已開啟", "live");
    } else {
      setBadge("待機");
    }
  }

  function captureFrame() {
    var video = el.video;
    var width = video.videoWidth;
    var height = video.videoHeight;

    if (!width || !height) {
      throw new Error("鏡頭畫面尚未就緒，請稍候再試。");
    }

    var side = Math.min(width, height);
    var sx = (width - side) / 2;
    var sy = (height - side) / 2;

    el.snapshot.width = SNAPSHOT_SIZE;
    el.snapshot.height = SNAPSHOT_SIZE;
    snapshotCtx.drawImage(video, sx, sy, side, side, 0, 0, SNAPSHOT_SIZE, SNAPSHOT_SIZE);
    return el.snapshot;
  }

  async function playRound() {
    if (state.busy || !state.model) return;

    if (!state.stream) {
      var opened = await openCamera();
      if (!opened) return;
      resetRoundUI();
    } else if (!el.video.videoWidth) {
      try {
        await waitForVideo();
      } catch (error) {
        showCameraError(error);
        setStatus("鏡頭無法開啟", "error");
        return;
      }
    }

    state.busy = true;
    state.settled = false;
    state.ended = false;
    var gen = ++state.roundGen;

    hideError();
    el.resultCard.dataset.outcome = "";
    el.confidenceLabel.textContent = "辨識中…";
    el.snapshot.hidden = true;
    el.video.hidden = false;
    el.throwBtn.hidden = false;
    el.throwBtn.disabled = true;
    el.throwBtn.textContent = "✊ 出拳";
    el.againBtn.hidden = true;
    el.openCamBtn.disabled = true;
    el.endBtn.disabled = false;
    el.verdictMain.textContent = "預備…";
    el.verdictSub.textContent = "倒數結束時會擷取一張影像。";
    el.topLabel.textContent = "—";
    el.topScore.textContent = "—";
    el.meterFill.style.width = "0%";
    el.meterFill.classList.remove("low");
    el.probDetail.textContent = "";
    setStatus("倒數中…", "live");

    try {
      for (var n = ROUND_SECONDS; n >= 1; n -= 1) {
        if (gen !== state.roundGen) return;
        setCountdown(String(n));
        setBadge("倒數 " + n);
        await sleep(1000);
      }
      if (gen !== state.roundGen) return;

      setBadge("擷取畫面");
      setStatus("辨識中…", "live");
      var frame = captureFrame();
      el.video.hidden = true;
      el.snapshot.hidden = false;
      setCountdown("出拳！");
      flashStage();

      await sleep(420);
      if (gen !== state.roundGen) return;
      setCountdown("");

      var predictions = await state.model.predict(frame);
      if (gen !== state.roundGen) return;

      renderConfidence(predictions);
      handlePredictions(predictions);
    } catch (error) {
      if (gen !== state.roundGen) return;
      console.error(error);
      state.busy = false;
      state.settled = false;
      setCountdown("");
      setBadge("發生錯誤");
      setStatus("辨識失敗", "error");
      el.throwBtn.hidden = false;
      el.throwBtn.disabled = false;
      el.throwBtn.textContent = "✊ 重新出拳";
      el.againBtn.hidden = true;
      el.openCamBtn.disabled = false;
      el.endBtn.disabled = false;
      el.verdictMain.textContent = "辨識時發生錯誤";
      el.verdictSub.textContent = (error && error.message) || "請確認鏡頭畫面正常後再試一次。";
    }
  }

  function renderConfidence(predictions) {
    var sorted = predictions.slice().sort(function (a, b) {
      return b.probability - a.probability;
    });
    var top = sorted[0];

    el.topLabel.textContent = top.className;
    el.topScore.textContent = formatPct(top.probability);
    el.meterFill.style.width = Math.round(top.probability * 100) + "%";
    el.meterFill.classList.toggle("low", top.probability < CONFIDENCE_MIN);
    el.probDetail.textContent = sorted.map(function (prediction) {
      return prediction.className + " " + formatPct(prediction.probability);
    }).join(" · ");
  }

  function handlePredictions(predictions) {
    var top = predictions.reduce(function (best, item) {
      return item.probability > best.probability ? item : best;
    }, predictions[0]);
    var move = state.labelMap[top.className] || null;
    var pct = top.probability;
    var moveLabel = move ? MOVE_INFO[move].label : top.className;

    if (!move) {
      state.busy = false;
      state.settled = false;
      el.confidenceLabel.textContent = "沒有手勢";
      setRetryState(
        "最高分標籤是「" + moveLabel + "」（" + formatPct(pct) + "），沒有對應到剪刀、石頭或布。" +
        "請把手勢放在畫面中央，再出一次拳。"
      );
      return;
    }

    if (pct < CONFIDENCE_MIN) {
      state.busy = false;
      state.settled = false;
      el.confidenceLabel.textContent = "信心不足";
      setRetryState(
        "「" + moveLabel + "」只有 " + formatPct(pct) + "，低於 80% 信心門檻，這次不計分。" +
        "請把手勢對準鏡頭、光線充足，再重新出拳。"
      );
      return;
    }

    settleRound(move);
  }

  function setRetryState(message) {
    el.resultCard.dataset.outcome = "retry";
    el.youEmoji.textContent = "❔";
    el.youName.textContent = "未計分";
    el.cpuEmoji.textContent = "❔";
    el.cpuName.textContent = "—";
    el.verdictMain.textContent = "這次不算，請重新出拳";
    el.verdictSub.textContent = message;

    el.throwBtn.hidden = false;
    el.throwBtn.disabled = false;
    el.throwBtn.textContent = "✊ 重新出拳";
    el.againBtn.hidden = true;
    el.againBtn.textContent = "🔁 再玩一局";
    el.openCamBtn.disabled = false;
    el.endBtn.disabled = false;
    setBadge("未計分");
    setStatus("請重新出拳", "warn");
  }

  function settleRound(playerMove) {
    if (state.settled) return; // 每回合只結算一次
    state.settled = true;

    var computerMove = state.forcedCpu || RPS.randomMove();
    var outcome = RPS.judge(playerMove, computerMove);

    state.round += 1;
    state.score[outcome] += 1;
    state.busy = false;

    renderMoves(playerMove, computerMove);
    renderVerdict(playerMove, computerMove, outcome);
    renderScore();

    state.history.unshift({
      round: state.round,
      player: playerMove,
      computer: computerMove,
      outcome: outcome
    });
    if (state.history.length > 30) state.history.pop();
    renderHistory();

    el.resultCard.dataset.outcome = outcome;
    el.confidenceLabel.textContent = "本回合已結算";
    el.throwBtn.hidden = true;
    el.throwBtn.disabled = false;
    el.throwBtn.textContent = "✊ 出拳";
    el.againBtn.hidden = false;
    el.againBtn.disabled = false;
    el.openCamBtn.disabled = false;
    el.endBtn.disabled = false;
    el.stageBadge.textContent = "本回合影像";

    if (outcome === "win") {
      setStatus("這一局你贏了", "win");
    } else if (outcome === "lose") {
      setStatus("這一局電腦贏了", "lose");
    } else {
      setStatus("這一局平手", "warn");
    }
  }

  function renderMoves(playerMove, computerMove) {
    var player = MOVE_INFO[playerMove];
    var computer = MOVE_INFO[computerMove];
    el.youEmoji.textContent = player.emoji;
    el.youName.textContent = player.label;
    el.cpuEmoji.textContent = computer.emoji;
    el.cpuName.textContent = computer.label;
  }

  function renderVerdict(playerMove, computerMove, outcome) {
    var player = MOVE_INFO[playerMove];
    var computer = MOVE_INFO[computerMove];

    if (outcome === "win") {
      el.verdictMain.textContent = "你贏了！🎉";
      el.verdictSub.textContent = player.label + "勝" + computer.label + "，這回合記你一分。";
    } else if (outcome === "lose") {
      el.verdictMain.textContent = "電腦贏了";
      el.verdictSub.textContent = "電腦的" + computer.label + "勝過你的" + player.label + "，這回合記電腦一分。";
    } else {
      el.verdictMain.textContent = "平手！";
      el.verdictSub.textContent = "雙方都出" + player.label + "，這回合各記 0 分。";
    }
  }

  function renderScore() {
    el.youScore.textContent = state.score.win;
    el.cpuScore.textContent = state.score.lose;
    el.drawScore.textContent = state.score.draw;
    el.roundNum.textContent = state.round;
    el.historyCount.textContent = state.round + " 回合";
  }

  function renderHistory() {
    el.historyList.querySelectorAll("li:not(.empty)").forEach(function (item) { item.remove(); });
    el.historyEmpty.hidden = state.history.length > 0;

    state.history.forEach(function (entry) {
      var player = MOVE_INFO[entry.player];
      var computer = MOVE_INFO[entry.computer];
      var li = document.createElement("li");

      var index = document.createElement("span");
      index.className = "h-index";
      index.textContent = "#" + entry.round;

      var playerSide = document.createElement("span");
      playerSide.className = "h-move";
      playerSide.textContent = "你 " + player.emoji + " " + player.label;

      var vs = document.createElement("span");
      vs.className = "h-vs";
      vs.textContent = "vs";

      var cpuSide = document.createElement("span");
      cpuSide.className = "h-move";
      cpuSide.textContent = "電腦 " + computer.emoji + " " + computer.label;

      var result = document.createElement("span");
      result.className = "h-result " + entry.outcome;
      result.textContent = entry.outcome === "win" ? "勝" : entry.outcome === "lose" ? "負" : "和";

      li.appendChild(index);
      li.appendChild(playerSide);
      li.appendChild(vs);
      li.appendChild(cpuSide);
      li.appendChild(result);
      el.historyList.appendChild(li);
    });
  }

  /* ---------------- 再玩一局 / 結束 ---------------- */

  async function handleAgain() {
    if (state.busy) return;
    if (!state.model) return;

    if (!state.stream) {
      var ok = await openCamera();
      if (!ok) return;
    }

    state.ended = false;
    resetRoundUI();
    el.throwBtn.focus({ preventScroll: true });
  }

  function endGame() {
    if (!state.stream && state.ended) return;

    state.roundGen += 1; // 取消仍在等待的倒數
    state.busy = false;
    state.settled = false;
    stopCamera();
    state.ended = true;

    el.video.hidden = true;
    el.snapshot.hidden = true;
    el.countdown.textContent = "";
    el.countdown.classList.remove("pop");
    el.placeholder.hidden = false;
    el.phTitle.textContent = "遊戲結束，鏡頭已關閉";
    el.phSub.textContent =
      "最終比分：你 " + state.score.win +
      " · 電腦 " + state.score.lose +
      " · 平手 " + state.score.draw +
      "。按「再玩一局」即可重新開啟鏡頭。";
    el.stageBadge.textContent = "鏡頭已關閉";

    el.throwBtn.hidden = true;
    el.againBtn.hidden = false;
    el.againBtn.disabled = false;
    el.againBtn.textContent = "🔁 再玩一局";
    el.openCamBtn.disabled = true;
    el.endBtn.disabled = true;
    styleActionButtons();

    el.confidenceLabel.textContent = "遊戲結束";
    el.verdictMain.textContent = "本局結束";
    el.verdictSub.textContent =
      "最終比分 你 " + state.score.win + "：" + state.score.lose + " 電腦" +
      "，平手 " + state.score.draw + " 次。";
    el.resultCard.dataset.outcome = "end";

    setStatus("遊戲結束", "idle");
  }

  function resetGame() {
    if (state.busy) return;

    state.roundGen += 1;
    state.score = { win: 0, lose: 0, draw: 0 };
    state.round = 0;
    state.history = [];
    state.settled = false;

    renderScore();
    renderHistory();
    resetRoundUI();

    if (!state.stream) {
      el.placeholder.hidden = false;
      el.phTitle.textContent = "鏡頭尚未開啟";
      el.phSub.textContent = "按「開啟鏡頭」開始，記得允許瀏覽器使用攝影機。";
      el.stageBadge.textContent = "待機";
      setStatus(state.model ? "模型就緒" : "模型載入失敗", state.model ? "idle" : "error");
    }
  }

  /* ---------------- 初始化 ---------------- */

  function resolveForcedCpu() {
    var raw = new URLSearchParams(window.location.search).get("cpu");
    if (!raw) return null;
    var trimmed = raw.trim();
    var move = FORCED_CPU_ALIASES[trimmed] || FORCED_CPU_ALIASES[trimmed.toLowerCase()] || null;
    if (!move) {
      console.warn("未知的 ?cpu= 參數，已忽略：", raw);
    }
    return move;
  }

  function init() {
    state.forcedCpu = resolveForcedCpu();
    if (state.forcedCpu) {
      el.testPill.hidden = false;
      el.testPill.textContent = "🧪 測試模式：電腦固定出" + MOVE_INFO[state.forcedCpu].label;
    }

    el.openCamBtn.addEventListener("click", handleOpenCamera);
    el.throwBtn.addEventListener("click", playRound);
    el.againBtn.addEventListener("click", handleAgain);
    el.endBtn.addEventListener("click", endGame);
    el.resetBtn.addEventListener("click", resetGame);
    window.addEventListener("pagehide", stopCamera);

    resetRoundUI();
    setStatus("正在載入模型…", "loading");
    loadModel();
  }

  init();
})();
