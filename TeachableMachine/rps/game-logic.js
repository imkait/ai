/* 猜拳共用邏輯：讓主遊戲與測試頁使用同一套判定規則 */
(function (global) {
  "use strict";

  var MOVES = ["scissors", "rock", "paper"];

  var MOVE_INFO = {
    scissors: { key: "scissors", label: "剪刀", emoji: "✌️" },
    rock: { key: "rock", label: "石頭", emoji: "✊" },
    paper: { key: "paper", label: "布", emoji: "✋" }
  };

  // 誰剋誰：剪刀勝布、布勝石頭、石頭勝剪刀
  var BEATS = {
    scissors: "paper",
    paper: "rock",
    rock: "scissors"
  };

  /**
   * 判定勝負。
   * @param {"scissors"|"rock"|"paper"} player 玩家出拳
   * @param {"scissors"|"rock"|"paper"} computer 電腦出拳
   * @returns {"win"|"lose"|"draw"} 以玩家視角回傳
   */
  function judge(player, computer) {
    if (MOVES.indexOf(player) === -1 || MOVES.indexOf(computer) === -1) {
      throw new Error("無效的出拳：" + String(player) + " / " + String(computer));
    }
    if (player === computer) return "draw";
    return BEATS[player] === computer ? "win" : "lose";
  }

  /** 每一回合獨立抽一次，不參考上一回合的結果。 */
  function randomMove(rng) {
    var random = typeof rng === "function" ? rng : Math.random;
    return MOVES[Math.floor(random() * MOVES.length)];
  }

  global.RPS = {
    MOVES: MOVES,
    MOVE_INFO: MOVE_INFO,
    judge: judge,
    randomMove: randomMove
  };

  // 方便未來用 Node 做單元測試；瀏覽器環境不影響。
  if (typeof module !== "undefined" && module.exports) {
    module.exports = global.RPS;
  }
})(typeof window !== "undefined" ? window : globalThis);
