/* 九種勝負組合的自我檢查（不需要鏡頭、不需要模型） */
(function () {
  "use strict";

  var RPS = window.RPS;
  var MOVES = RPS.MOVES;
  var MOVE_INFO = RPS.MOVE_INFO;

  // 以規則獨立寫死的預期結果（玩家視角）
  var EXPECTED = {
    scissors: { scissors: "draw", rock: "lose", paper: "win" },
    rock: { scissors: "win", rock: "draw", paper: "lose" },
    paper: { scissors: "lose", rock: "win", paper: "draw" }
  };

  var OUTCOME_TEXT = { win: "你贏", lose: "電腦贏", draw: "平手" };

  var table = document.getElementById("matrix");
  var summary = document.getElementById("summary");
  var checks = document.getElementById("checks");

  function expect(condition) {
    return condition ? "pass" : "fail";
  }

  function buildTable() {
    table.innerHTML = "";

    var thead = document.createElement("thead");
    var headRow = document.createElement("tr");
    var corner = document.createElement("th");
    corner.scope = "col";
    corner.textContent = "你 ＼ 電腦";
    headRow.appendChild(corner);

    MOVES.forEach(function (move) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = MOVE_INFO[move].emoji + " " + MOVE_INFO[move].label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = document.createElement("tbody");
    var passed = 0;
    var reversePassed = 0;

    MOVES.forEach(function (player) {
      var row = document.createElement("tr");
      var rowHead = document.createElement("th");
      rowHead.scope = "row";
      rowHead.textContent = MOVE_INFO[player].emoji + " " + MOVE_INFO[player].label;
      row.appendChild(rowHead);

      MOVES.forEach(function (computer) {
        var cell = document.createElement("td");
        var box = document.createElement("div");
        box.className = "cell";

        var actual = RPS.judge(player, computer);
        var expected = EXPECTED[player][computer];
        var ok = actual === expected;
        if (ok) passed += 1;
        box.classList.add(ok ? "pass" : "failed", expected);

        var reverseExpected = expected === "win" ? "lose" : expected === "lose" ? "win" : "draw";
        if (RPS.judge(computer, player) === reverseExpected) reversePassed += 1;

        var moves = document.createElement("div");
        moves.className = "cell-moves";
        moves.textContent = MOVE_INFO[player].emoji + " " + MOVE_INFO[computer].emoji;

        var result = document.createElement("div");
        result.className = "cell-result";
        result.textContent = OUTCOME_TEXT[actual];

        var status = document.createElement("div");
        status.className = "cell-status";
        status.textContent = ok
          ? "✓ 通過"
          : "✗ 應為「" + OUTCOME_TEXT[expected] + "」";

        box.appendChild(moves);
        box.appendChild(result);
        box.appendChild(status);
        cell.appendChild(box);
        row.appendChild(cell);
      });

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    return { passed: passed, reversePassed: reversePassed };
  }

  function makeCheck(ok, text) {
    var li = document.createElement("li");
    if (!ok) li.className = "failed";

    var icon = document.createElement("span");
    icon.className = "check-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = ok ? "✓" : "!";

    var body = document.createElement("span");
    body.textContent = text;

    li.appendChild(icon);
    li.appendChild(body);
    checks.appendChild(li);
    return li;
  }

  function run() {
    checks.innerHTML = "";

    var matrix = buildTable();
    var matrixOk = matrix.passed === 9;
    var reverseOk = matrix.reversePassed === 9;

    // 隨機出拳：每一回合都獨立呼叫一次，這裡檢查三種都可能出現且分佈合理。
    var draws = 3000;
    var counts = { scissors: 0, rock: 0, paper: 0 };
    var allValid = true;
    for (var i = 0; i < draws; i += 1) {
      var move = RPS.randomMove();
      if (MOVES.indexOf(move) === -1) {
        allValid = false;
        break;
      }
      counts[move] += 1;
    }
    var allSeen = MOVES.every(function (key) { return counts[key] > 0; });
    var balanced = MOVES.every(function (key) {
      return counts[key] >= 800 && counts[key] <= 1200;
    });
    var randomOk = allValid && allSeen && balanced;

    // 非法輸入必須丟出錯誤，避免誤判成勝負。
    var invalidCases = [
      ["scissors", "lizard"],
      ["rock", null],
      ["paper", "rocket"]
    ];
    var thrown = 0;
    invalidCases.forEach(function (pair) {
      try {
        RPS.judge(pair[0], pair[1]);
      } catch (error) {
        thrown += 1;
      }
    });
    var invalidOk = thrown === invalidCases.length;

    // 出拳種類必須剛好是三種且不重複。
    var uniqueMoves = MOVES.filter(function (item, index) {
      return MOVES.indexOf(item) === index;
    });
    var movesOk = MOVES.length === 3 && uniqueMoves.length === 3;

    makeCheck(
      matrixOk,
      "主矩陣：9 種「你 × 電腦」組合全部符合規則（" + matrix.passed + "/9）。"
    );
    makeCheck(
      reverseOk,
      "反向判定：交換玩家與電腦後，勝負完全相反、平手仍平手（" + matrix.reversePassed + "/9）。"
    );
    makeCheck(
      randomOk,
      "隨機出拳：抽 " + draws + " 次 → 剪刀 " + counts.scissors +
      "、石頭 " + counts.rock + "、布 " + counts.paper +
      "，三種都出現且分佈落在合理範圍。"
    );
    makeCheck(
      invalidOk,
      "防呆：3 組非法輸入都正確拋出錯誤（" + thrown + "/" + invalidCases.length + "）。"
    );
    makeCheck(
      movesOk,
      "手勢清單：剛好三種不重複的出拳（剪刀、石頭、布）。"
    );

    var allOk = matrixOk && reverseOk && randomOk && invalidOk && movesOk;
    summary.textContent = allOk
      ? "✓ 九種組合全部通過 · 其他檢查也通過"
      : "✗ 有檢查未通過，請看下方標記";
    summary.classList.toggle("pass", allOk);
    summary.classList.toggle("fail", !allOk);
  }

  document.getElementById("rerunBtn").addEventListener("click", run);
  run();
})();
