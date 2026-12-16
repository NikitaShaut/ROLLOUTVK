import { RollOutGame } from "./game.js";

const canvas = document.getElementById("game-canvas");
if (canvas) {
  window.rollOutGame = new RollOutGame(canvas);
}
