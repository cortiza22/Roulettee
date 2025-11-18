// --- Elementos del DOM (HTML) ---
const canvas = document.getElementById('ruleta-canvas');
const ctx = canvas.getContext('2d');
const clueTitle = document.getElementById('clue-title');
const clueText = document.getElementById('clue-text');
const clueInstruction = document.getElementById('clue-instruction');
const clueBox = document.getElementById('clue-box'); // <--- NUEVO

// Ajustar para alta densidad de píxeles (mejor calidad en pantallas retina)
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();
canvas.width = rect.width * dpr;
canvas.height = rect.height * dpr;
ctx.scale(dpr, dpr);
const radius = canvas.width / (2 * dpr); 

// --- Datos del Juego ---
const dwarfsData = {
    "Doc": "I'm the leader of the group, I wear glasses, and sometimes I stumble over my words.",
    "Grumpy": "I'm always in a bad mood and sitting around doing nothing, but I have a good heart.",
    "Happy": "I'm the happiest and chubbiest, I'm always laughing.",
    "Sleepy": "I spend the day yawning and wanting to sleep. I'm always looking for a place to take a nap.",
    "Bashful": "I get so embarrassed about everything, I blush easily and hide my face.",
    "Sneezy": "I suffer from very severe allergies and my sneezes are... explosivee!",
    "Dopey": "I'm the youngest, I don't talk, I'm a little clumsy, and I'm always happy..",
    "Turn Again": "¡What bad luck! The pointer landed here. Spin again."
}
const segments = Object.keys(dwarfsData);
const colors = ["#ff3a3ab7", "#3aff4ea8", "#3a9cff96", "#ffdb3a9c", "#3affff9f", "#ff3aff8a", "#ff9c3a96", "#8c3aff80"];
const numSegments = segments.length;
const segmentAngle = (2 * Math.PI) / numSegments;

// --- Sonido ---
const spinSound = new Audio('click.wav');
let playSound = true;

// --- Configuración de Animación (Giro) ---
let currentAngle = 0;
let spinSpeed = 0;
let friction = 0.985;
let isSpinning = false;

// --- Estados del Juego ---
const STATE_IDLE = "IDLE";
const STATE_SPINNING = "SPINNING";
const STATE_SHOW_CLUE = "SHOW_CLUE";
const STATE_REVEAL = "REVEAL";
let gameState = STATE_IDLE;
let currentAnswer = "";

// --- Función para Dibujar la Ruleta ---
function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    ctx.save(); 
    ctx.translate(radius, radius);
    ctx.rotate(currentAngle);
    ctx.translate(-radius, -radius);

    for (let i = 0; i < numSegments; i++) {
        const angle = i * segmentAngle;
        // 1. Dibujar el color del segmento
        ctx.beginPath();
        ctx.moveTo(radius, radius);
        ctx.arc(radius, radius, radius - 5, angle, angle + segmentAngle);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();

        // 2. Dibujar el texto ("????")
        ctx.save();
        ctx.fillStyle = "#000";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        const textAngle = angle + segmentAngle / 2;
        const textRadius = radius * 0.7;
        const x = radius + textRadius * Math.cos(textAngle);
        const y = radius + textRadius * Math.sin(textAngle);
        
        ctx.translate(x, y);
        ctx.rotate(textAngle + Math.PI / 2);
        ctx.fillText("Option " + (i + 1), 0, 0);
        ctx.restore();
    }
    ctx.restore(); 
}

// --- Función Principal de Animación (Bucle del Juego) ---
function animate() {
    if (isSpinning) {
        spinSpeed *= friction;
        currentAngle += spinSpeed;
        
        if (spinSpeed > 0.1 && playSound) {
            spinSound.play().catch(e => {}); 
        }

        if (spinSpeed < 0.01) {
            spinSpeed = 0;
            isSpinning = false;
            handleStop(); // <--- LLAMA A LA LÓGICA DE PARADA
        }
    }
    
    drawWheel();
    requestAnimationFrame(animate); 
}

// --- Función para manejar cuando la ruleta para ---
function handleStop() {
    const finalAngle = (currentAngle - Math.PI / 2) % (2 * Math.PI);
    const winningIndex = Math.floor(numSegments - (finalAngle / (2 * Math.PI)) * numSegments) % numSegments;
    
    currentAnswer = segments[winningIndex];
    const currentClue = dwarfsData[currentAnswer];
    
    if (currentAnswer === "Turn Again") {
        updateUI(STATE_IDLE, "BAD LUCK!", currentClue, "Tap here or press SPACE to rotate");
    } else {
        updateUI(STATE_SHOW_CLUE, "GUESS!", `"${currentClue}"`, "Tap here or press 'R' to reveal");
    }
}

// --- Función para actualizar la interfaz (MODIFICADA) ---
function updateUI(state, title, text, instruction) {
    gameState = state;
    clueTitle.textContent = title;
    clueText.textContent = text;
    clueInstruction.textContent = instruction; // <-- Ahora usamos esta para las instrucciones
}

// --- Manejadores de Eventos (Teclado) ---
window.addEventListener('keydown', (e) => {
    // Presionar ESPACIO
    if (e.code === 'Space') {
        e.preventDefault(); 
        if (gameState === STATE_IDLE || gameState === STATE_REVEAL) {
            spinSpeed = Math.random() * 0.4 + 0.3; 
            isSpinning = true;
            updateUI(STATE_SPINNING, "SPINNING!", "...", "");
        }
    }
    
    // Presionar 'R' para Revelar
    if (e.key === 'r' || e.key === 'R') {
        if (gameState === STATE_SHOW_CLUE) {
            // MODIFICADO: Actualiza el texto de instrucción
            updateUI(STATE_REVEAL, "ANSWER:", currentAnswer, "Click here or press SPACE to rotate");
        }
    }
});

// --- ¡NUEVO! Manejador de Eventos (Click/Touch) ---
clueBox.addEventListener('click', () => {
    // 1. Si está en reposo, un toque HACE GIRAR
    if (gameState === STATE_IDLE || gameState === STATE_REVEAL) {
        if (!isSpinning) {
            spinSpeed = Math.random() * 0.4 + 0.3;
            isSpinning = true;
            updateUI(STATE_SPINNING, "SPINNING!", "...", "");
        }
    }
    // 2. Si está mostrando pista, un toque HACE REVELAR
    else if (gameState === STATE_SHOW_CLUE) {
        updateUI(STATE_REVEAL, "ANSWER:", currentAnswer, "Tap here or press SPACE to rotate");
    }
});


// --- Inicio del juego ---
drawWheel(); 
animate(); 

// --- ¡NUEVO! Establecer estado inicial de la UI ---
updateUI(STATE_IDLE, "GUESS!", "", "Tap here or press SPACE to spin");
// --- ¡NUEVO! Lógica de Pantalla Completa ---

// 1. Obtener el botón y el elemento raíz del documento
const fullscreenBtn = document.getElementById('fullscreen-btn');
const docElement = document.documentElement; // Es la etiqueta <html>

// 2. Añadir el evento de click/touch
fullscreenBtn.addEventListener('click', () => {
    // 3. Comprobar qué función de pantalla completa soporta el navegador
    if (docElement.requestFullscreen) {
        docElement.requestFullscreen();
    } else if (docElement.webkitRequestFullscreen) { // Para Safari (iPad)
        docElement.webkitRequestFullscreen();
    } else if (docElement.msRequestFullscreen) { // Para Internet Explorer (viejo)
        docElement.msRequestFullscreen();
    }
});