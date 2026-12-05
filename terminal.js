/* =========================================================
   terminal.js — shared behaviour for every powered-on page:
   power button, header clock and sounds.
   ========================================================= */

function playSound(src) {
    const a = new Audio(src);
    a.play().catch(() => {});   // browsers block sound until the user has clicked/typed
}

function powerOff() {
    playSound('sound/button.mp3');
    setTimeout(() => window.location.replace('index.html'), 150);
}

/* ---------------------------------------------------------
   ENTER SELECTION prompt, shared by every page.
   Give it the page's options, e.g.
     setupPrompt([{ key: '0', label: 'MAIN MENU', file: 'home.html' }]);
   The page needs <span id="typed"> and <div id="message">.
   An option with file: null says NOT YET INSTALLED.
   --------------------------------------------------------- */
function setupPrompt(options) {
    const typedBox   = document.getElementById('typed');
    const messageBox = document.getElementById('message');
    let typed = '';

    document.addEventListener('keydown', e => {
        if (e.key >= '0' && e.key <= '9' && typed.length < 2) {
            typed += e.key;                                // type a digit
            playSound('sound/click.wav');
        } else if (e.key === 'Backspace') {
            typed = typed.slice(0, -1);                    // delete a digit
            e.preventDefault();
        } else if (e.key === 'Enter') {
            choose(typed);
            typed = '';
        }
        typedBox.textContent = typed;
    });

    function choose(key) {
        const item = options.find(m => m.key === key);
        if (!item) {
            messageBox.textContent = '?INVALID SELECTION';
        } else if (!item.file) {
            messageBox.textContent = item.label + ' NOT YET INSTALLED';
        } else {
            messageBox.textContent = 'LOADING ' + item.label + '...';
            setTimeout(() => window.location.href = item.file, 800);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // ----- Power button -----
    const power = document.getElementById('power_button');
    if (power) power.addEventListener('click', powerOff);

    // ----- Header clock (Universal Time, as observatories use) -----
    const clock = document.getElementById('clock');
    if (clock) {
        const tick = () => {
            const d = new Date();
            clock.textContent = 'UT ' + pad(d.getUTCHours(), 2) + ':' + pad(d.getUTCMinutes(), 2) + ':' + pad(d.getUTCSeconds(), 2);
        };
        tick(); setInterval(tick, 1000);
    }
});
