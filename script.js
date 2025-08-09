const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const emojiTextInput = document.getElementById("emojiText");
const motionSelect = document.getElementById("motionSelect");
const speedRange = document.getElementById("speedRange");
const speedValueLabel = document.getElementById("speedValue");
const colorPaletteDiv = document.getElementById("colorPalette");
const toggleAnimBtn = document.getElementById("toggleAnimBtn");
const downloadBtn = document.getElementById("downloadBtn");

const canvasWidth = canvas.width;
const canvasHeight = canvas.height;

const paletteColors = [
  "#037Ef3", "#F3F4F7", "#CACCD1", "#52565E",
  "#FFC845", "#F48924", "#F85A40", "#00C16E",
  "#0CB9C1", "#7552CC"
];

let animating = true;
let animationStartTime = 0;
let elapsedTime = 0;

const speedLevels = [1200, 800, 500, 300, 150]; // ms per cycle
let currentSpeedIndex = 2;

let currentMotion = "zoomIn";
let currentColor = paletteColors[0];
let currentText = emojiTextInput.value;

let animationFrameId;

// Setup palette UI
paletteColors.forEach((color, idx) => {
  const sq = document.createElement("div");
  sq.className = "colorSquare" + (idx === 0 ? " selected" : "");
  sq.style.backgroundColor = color;
  sq.title = color;
  sq.addEventListener("click", () => {
    document.querySelectorAll(".colorSquare").forEach(el => el.classList.remove("selected"));
    sq.classList.add("selected");
    currentColor = color;
    animationStartTime = performance.now();
  });
  colorPaletteDiv.appendChild(sq);
});

emojiTextInput.addEventListener("input", e => {
  currentText = e.target.value || "😊";
  animationStartTime = performance.now();
});

motionSelect.addEventListener("change", e => {
  currentMotion = e.target.value;
  animationStartTime = performance.now();
});

speedRange.addEventListener("input", e => {
  currentSpeedIndex = parseInt(e.target.value, 10) - 1;
  speedValueLabel.textContent = e.target.value;
  animationStartTime = performance.now();
});

toggleAnimBtn.addEventListener("click", () => {
  animating = !animating;
  toggleAnimBtn.textContent = animating ? "Pause Animation" : "Play Animation";
  animationStartTime = performance.now() - elapsedTime;
  if (animating) {
    startAnimation();
  } else {
    cancelAnimationFrame(animationFrameId);
  }
});

function clearCanvas() {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
}

function drawTextBlock(textLines, x, y, maxWidth, maxHeight, color, scale=1, rotation=0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = color;
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;

  // Calculate max font size to fit in box
  let fontSize = 48;
  ctx.font = `${fontSize}px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif`;
  // measure height by line count
  let lineHeight = fontSize * 1.2;
  let totalHeight = lineHeight * textLines.length;

  while (totalHeight * scale > maxHeight && fontSize > 10) {
    fontSize -= 2;
    lineHeight = fontSize * 1.2;
    totalHeight = lineHeight * textLines.length;
    ctx.font = `${fontSize}px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif`;
  }

  // Draw lines
  textLines.forEach((line, i) => {
    let yPos = (i - (textLines.length -1)/2) * lineHeight;
    ctx.strokeText(line, 0, yPos);
    ctx.fillText(line, 0, yPos);
  });

  ctx.restore();
}

function animate(timestamp) {
  if (!animationStartTime) animationStartTime = timestamp;
  elapsedTime = timestamp - animationStartTime;

  clearCanvas();

  const progress = (elapsedTime % speedLevels[currentSpeedIndex]) / speedLevels[currentSpeedIndex];
  const centerX = canvasWidth/2;
  const centerY = canvasHeight/2;

  // Split text by \n for multiline
  const textLines = currentText.split('\\n');

  switch(currentMotion) {
    case "zoomIn": {
      let scale = 0.8 + 0.4 * Math.abs(Math.sin(progress * 2 * Math.PI));
      drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, scale);
      break;
    }
    case "zoomOut": {
      let scale = 1.2 - 0.4 * Math.abs(Math.sin(progress * 2 * Math.PI));
      drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, scale);
      break;
    }
    case "swingLR": {
      let angle = 0.1 * Math.sin(progress * 2 * Math.PI);
      drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, 1, angle);
      break;
    }
    case "falling": {
      let fallY = (progress * canvasHeight * 1.5) % canvasHeight;
      let swayX = 10 * Math.sin(progress * 4 * Math.PI);
      drawTextBlock(textLines, centerX + swayX, fallY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
      break;
    }
    case "swayVertical": {
      let offsetY = 5 * Math.sin(progress * 2 * Math.PI);
      drawTextBlock(textLines, centerX, centerY + offsetY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
      break;
    }
    case "splitFade": {
      let fadeProgress = Math.min(progress * 2, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, centerX, canvasHeight);
      ctx.clip();
      ctx.globalAlpha = 1 - fadeProgress;
      drawTextBlock(textLines, centerX - fadeProgress * centerX, centerY, canvasWidth*0.45, canvasHeight*0.9, currentColor);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(centerX, 0, centerX, canvasHeight);
      ctx.clip();
      ctx.globalAlpha = 1 - fadeProgress;
      drawTextBlock(textLines, centerX + fadeProgress * centerX, centerY, canvasWidth*0.45, canvasHeight*0.9, currentColor);
      ctx.restore();
      break;
    }
    case "rotate": {
      let angle = progress * 2 * Math.PI;
      drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, 1, angle);
      break;
    }
    default:
      drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
  }

  if(animating) {
    animationFrameId = requestAnimationFrame(animate);
  }
}

function startAnimation() {
  if(!animating) return;
  animationFrameId = requestAnimationFrame(animate);
}

startAnimation();

toggleAnimBtn.addEventListener("click", () => {
  animating = !animating;
  toggleAnimBtn.textContent = animating ? "Pause Animation" : "Play Animation";
  animationStartTime = performance.now() - elapsedTime;
  if(animating) {
    startAnimation();
  } else {
    cancelAnimationFrame(animationFrameId);
  }
});

// Animated GIF download
downloadBtn.addEventListener("click", () => {
  if(animating) {
    alert("Please pause animation before downloading GIF.");
    return;
  }

  const gif = new GIF({
    workers: 2,
    quality: 10,
    width: canvasWidth,
    height: canvasHeight,
    transparent: 0x00000000,
    workerScript: 'https://cdn.jsdelivr.net/npm/gif.js.optimized/dist/gif.worker.js'
  });

  const frames = 20;
  const duration = speedLevels[currentSpeedIndex];
  
  // We generate frames by rendering each frame into the canvas and adding it to gif
  let frameCount = 0;

  function addFrame() {
    if(frameCount >= frames) {
      gif.render();
      return;
    }
    const progress = (frameCount / frames);
    clearCanvas();

    // Reuse animation logic but with fixed progress
    const centerX = canvasWidth/2;
    const centerY = canvasHeight/2;
    const textLines = currentText.split('\\n');

    switch(currentMotion) {
      case "zoomIn": {
        let scale = 0.8 + 0.4 * Math.abs(Math.sin(progress * 2 * Math.PI));
        drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, scale);
        break;
      }
      case "zoomOut": {
        let scale = 1.2 - 0.4 * Math.abs(Math.sin(progress * 2 * Math.PI));
        drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, scale);
        break;
      }
      case "swingLR": {
        let angle = 0.1 * Math.sin(progress * 2 * Math.PI);
        drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, 1, angle);
        break;
      }
      case "falling": {
        let fallY = (progress * canvasHeight * 1.5) % canvasHeight;
        let swayX = 10 * Math.sin(progress * 4 * Math.PI);
        drawTextBlock(textLines, centerX + swayX, fallY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
        break;
      }
      case "swayVertical": {
        let offsetY = 5 * Math.sin(progress * 2 * Math.PI);
        drawTextBlock(textLines, centerX, centerY + offsetY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
        break;
      }
      case "splitFade": {
        let fadeProgress = Math.min(progress * 2, 1);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, centerX, canvasHeight);
        ctx.clip();
        ctx.globalAlpha = 1 - fadeProgress;
        drawTextBlock(textLines, centerX - fadeProgress * centerX, centerY, canvasWidth*0.45, canvasHeight*0.9, currentColor);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.rect(centerX, 0, centerX, canvasHeight);
        ctx.clip();
        ctx.globalAlpha = 1 - fadeProgress;
        drawTextBlock(textLines, centerX + fadeProgress * centerX, centerY, canvasWidth*0.45, canvasHeight*0.9, currentColor);
        ctx.restore();
        break;
      }
      case "rotate": {
        let angle = progress * 2 * Math.PI;
        drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor, 1, angle);
        break;
      }
      default:
        drawTextBlock(textLines, centerX, centerY, canvasWidth*0.9, canvasHeight*0.9, currentColor);
    }

    gif.addFrame(ctx, {copy: true, delay: duration / frames});
    frameCount++;
    setTimeout(addFrame, 10); // slight delay to avoid freezing UI
  }

  gif.on('finished', function(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emoji_animation.gif';
    a.click();
    URL.revokeObjectURL(url);
  });

  addFrame();
});
