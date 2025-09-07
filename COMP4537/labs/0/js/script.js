/**
 * ChatGPT assistance was used to review this code.
 */

import { MSG } from "../lang/messages/en/user.js";

/* ---------- Class: Util ---------- */
class Util {
    static randHex() {
        return Math.floor(Math.random() * 16).toString(16).toUpperCase();
    }

    static uniqueColorFactory() {
        const used = new Set();
        return () => {
            let c;
            do {
                c = "#" + Array.from({ length: 6 }, Util.randHex).join("");
            } while (used.has(c));
            used.add(c);
            return c;
        };
    }
}

/* ---------- Class: MemoryButton ---------- */
class MemoryButton {
    constructor(id, color) {
        this.id = id;
        this.color = color;
        this.el = document.createElement("button");
        this.el.className = "memory-button";
        this.el.style.backgroundColor = color;
        this.el.textContent = String(id);
        this.el.disabled = true;
        this._bound = false;
        this._absolute = false;
    }

    attach(container) { container.appendChild(this.el); }

    showId() { this.el.textContent = String(this.id); }
    hideId() { this.el.textContent = ""; }

    enable() { this.el.disabled = false; }
    disable() { this.el.disabled = true; }

    onClick(handler) {
        if (!this._bound) {
            this.el.addEventListener("click", () => handler(this));
            this._bound = true;
        }
    }

    randomizePosition(containerEl) {
        if (!this._absolute) {
            this.el.style.position = "absolute";
            this._absolute = true;
        }

        const rect = containerEl.getBoundingClientRect();
        const bw = this.el.offsetWidth || 160;
        const bh = this.el.offsetHeight || 80;

        const maxX = Math.max(0, rect.width - bw);
        const maxY = Math.max(0, rect.height - bh);

        const x = Math.random() * maxX;
        const y = Math.random() * maxY;

        this.el.style.left = `${x}px`;
        this.el.style.top = `${y}px`;
    }
}

/* ---------- Class: Scrambler ---------- */
class Scrambler {

    constructor(buttons, containerEl, moves, intervalMs = 2000) {
        this.buttons = buttons;
        this.containerEl = containerEl;
        this.moves = moves;
        this.intervalMs = intervalMs;
        this._interval = null;
        this._stopped = false;
    }

    start(onDone) {
        this.containerEl.classList.add("scrambling");

        let count = 0;
        const doMove = () => {
            this.buttons.forEach(b => b.randomizePosition(this.containerEl));
            count += 1;
            if (count >= this.moves) {
                this.stop();
                if (typeof onDone === "function") onDone();
            }
        };

        doMove();
        this._interval = window.setInterval(doMove, this.intervalMs);
    }

    stop() {
        if (!this._stopped) {
            window.clearInterval(this._interval);
            this._interval = null;
            this._stopped = true;
            this.containerEl.classList.remove("scrambling");
        }
    }
}

/* ---------- Class: MemoryGame ---------- */
class MemoryGame {
    constructor() {
        this.board = document.getElementById("board");
        this.messageEl = document.getElementById("message");
        this.goBtn = document.getElementById("goBtn");
        this.countInput = document.getElementById("countInput");
        this.countLabel = document.getElementById("countLabel");

        this.buttons = [];
        this.buttonCount = 0;
        this.originalOrder = []; 
        this.progress = [];      
        this.scrambler = null;
        this.pauseTimer = null;

        this.countLabel.textContent = MSG.HOW_MANY;

        this._attachHandlers();
    }

    _attachHandlers() {
        this.goBtn.addEventListener("click", () => this.start());
    }

    _reset() {
        if (this.pauseTimer) {
            clearTimeout(this.pauseTimer);
            this.pauseTimer = null;
        }
        if (this.scrambler) {
            this.scrambler.stop();
            this.scrambler = null;
        }

        this.board.innerHTML = "";
        this.messageEl.textContent = "";
        this.buttons = [];
        this.buttonCount = 0;
        this.originalOrder = [];
        this.progress = [];
    }

    start() {
        const n = parseInt(this.countInput.value, 10);
        if (Number.isNaN(n) || n < 3 || n > 7) {
            alert(MSG.ALERT_RANGE);
            return;
        }

        this._reset();

        this.buttonCount = n;
        const colorOf = Util.uniqueColorFactory();

        this.goBtn.disabled = true;

        for (let i = 1; i <= n; i++) {
            const b = new MemoryButton(i, colorOf());
            b.attach(this.board);
            b.disable(); 
            this.buttons.push(b);
            this.originalOrder.push(i);
        }

        this._setMessage(MSG.READY);
        this.pauseTimer = window.setTimeout(() => {
            this._setMessage(MSG.SCRAMBLING);
            this.scrambler = new Scrambler(this.buttons, this.board, n, 2000);
            this.scrambler.start(() => {
                this.buttons.forEach(b => {
                    b.hideId();
                    b.enable();
                    b.onClick(btn => this._handleGuess(btn));
                });
                this._setMessage(MSG.YOUR_TURN);
            });
        }, n * 1000);
    }

    _handleGuess(button) {
        const expected = this.originalOrder[this.progress.length];
        if (button.id === expected) {
            this.progress.push(button.id);
            button.showId();
            button.disable();
            if (this.progress.length === this.buttonCount) {
                this._setMessage(MSG.EXCELLENT);
                this._disableAll();
                this.goBtn.disabled = false; 
            }
        } else {
            this._setMessage(MSG.WRONG);
            this._revealAll();
            this._disableAll();
            this.goBtn.disabled = false; 
        }
    }

    _revealAll() { this.buttons.forEach(b => b.showId()); }
    _disableAll() { this.buttons.forEach(b => b.disable()); }
    _setMessage(text) { this.messageEl.textContent = text; }
}

/* ---------- Boot ---------- */
window.addEventListener("DOMContentLoaded", () => {
    new MemoryGame();
});
