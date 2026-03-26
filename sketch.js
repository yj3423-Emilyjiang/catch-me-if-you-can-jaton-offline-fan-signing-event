const ELEVEN_API_KEY = "e7c8b5451b126e3caef6cc3eee72e717c35c6734189055157c38334ad96db23a";
const VOICE_ID = "AIO29qP2mp6mI4qZl0J5";
const url = "https://itp-ima-replicate-proxy.web.app/api/create_n_get";

let isBotSpeaking = false;
let finalScore = null; 
let finalComment = "";  // 用于 AI 最终评价
let fanImg;
let systemPrompt;
let conversationHistory = [];
let currentDialogue = "Hi Jaton! It's so nice to meet you! Do you remember me?";

let stage = 1;      
let subRound = 0;   
let isWaiting = false;
let isFinished = false;

let myInput, myButton;

let endingFailMusic, endingSuccessMusic;
let endingMusicPlayed = false; // 控制只播放一次

let introMusic;

// ===== 页面控制 =====
let screen = 0; // 0: cover, 1: intro1, 2: intro2, 3: 游戏, 3.5: 签名页, 4: check score, 5: 结局
let coverImg, introImg1, introImg2, endingFailImg, endingSuccessImg, checkImg, signImg;

// --- 音乐变量 ---
let music1, music2, music3;
let currentMusic = null;

// ===== 签名相关 =====
let signatureGraphics;
let isSigning = false;

let endingSpeechPlayed = false;

function preload() {
  systemPrompt = loadStrings("prompt.txt");
  fanImg = loadImage("interface.png"); 
  
  // 图片资源
  coverImg = loadImage("intro.png");
  introImg1 = loadImage("intro2.png");
  introImg2 = loadImage("intro3.png");
  endingFailImg = loadImage("fail.png");
  endingSuccessImg = loadImage("love.png");
  checkImg = loadImage("check.png");
  signImg = loadImage("sign.png"); // 签名页背景
  introMusic = loadSound("intro.mp3");

  music1 = loadSound("topic1.mp3", () => console.log("Music 1 loaded"), (err) => console.error(err));
  music2 = loadSound("topic2.mp3", () => console.log("Music 2 loaded"), (err) => console.error(err));
  music3 = loadSound("topic3.mp3", () => console.log("Music 3 loaded"), (err) => console.error(err));

  endingFailMusic = loadSound("badending.mp3", () => console.log("Fail music loaded"), (err) => console.error(err));
  endingSuccessMusic = loadSound("happyending.mp3", () => console.log("Happy music loaded"), (err) => console.error(err));
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  userStartAudio();

  signatureGraphics = createGraphics(windowWidth, windowHeight);
  signatureGraphics.clear();

  conversationHistory = [{
    role: "system",
    content: systemPrompt.join(" ")
  }];

  myInput = createInput("");
  myInput.attribute('placeholder', ' type your words here...');
  myInput.position(50, windowHeight - 100); 
  myInput.size(1200, 50);
  myInput.style("font-size", "24px");
  myInput.style("font-family", "Arial");
  myInput.style("color", "#A92411");

  myButton = createButton("SEND");
  myButton.position(1275, windowHeight - 100); 
  myButton.mousePressed(chat);
  myButton.size(190, 50);
  myButton.style("font-size", "24px");
  myButton.style("font-family", "Arial");
  myButton.style("color", "white");
  myButton.style("font-weight", "bold");

  confirmButton = createButton("CONFIRM");
  confirmButton.position(width / 2 , height - 80);
  confirmButton.size(200, 50);
  confirmButton.style("font-size", "20px");
  confirmButton.style("background-color", "#A92411");
  confirmButton.style("color", "white");
  confirmButton.style("border", "none");

// 点击按钮触发
confirmButton.mousePressed(confirmSignature);

// 默认隐藏
confirmButton.hide();
}

function draw() {
  background(20);

  if (screen === 0) { // Cover
    image(coverImg, 0, 0, width, height);
    myInput.hide();
    myButton.hide();
    return;
  }
  if (screen === 1) { // Intro1
    image(introImg1, 0, 0, width, height);
    return;
  }
  if (screen === 2) { // Intro2
    image(introImg2, 0, 0, width, height);
    return;
  }

  if (screen === 3) { // 游戏
    myInput.show();
    myButton.show();
    image(fanImg, 0, 0, width, height);

    fill("#A92411");
    textSize(30);
    textAlign(LEFT, TOP);
    textWrap(WORD);
    text(currentDialogue, 70, 600, width - 140, 200);
    return;
  }

  if (screen === 3.5) { // 签名页
  image(signImg, 0, 0, width, height);
  image(signatureGraphics, 0, 0);

  fill(255);
  textSize(24);
  textAlign(CENTER, CENTER);


  myInput.hide();
  myButton.hide();
1

  confirmButton.show(); // ⭐ 显示按钮

  return;
}

  if (screen === 4) { // Check Score 页
    image(checkImg, 0, 0, width, height); 
    myInput.hide();
    myButton.hide();
    return;
  }

  if (screen === 5) { // 结局
  let imgToShow = (finalScore <= 6) ? endingFailImg : endingSuccessImg;
  image(imgToShow, 0, 0, width, height);

  fill("#FD7C30");
  textSize(40);
  textStyle(BOLD);
  text(`You got: ${finalScore}/10`, 70, 650);

  fill("#A92411");
  textSize(30);
  textAlign(LEFT, TOP);
  textWrap(WORD);
  text(finalComment, 70, 710, width - 140, 200);

  // 🎵 播放结局音乐
  if (!endingMusicPlayed) {
    if (finalScore <= 6) {
      if (endingFailMusic.isLoaded()) endingFailMusic.play();
    } else {
      if (endingSuccessMusic.isLoaded()) endingSuccessMusic.play();
    }
    endingMusicPlayed = true;
  }

  // 🎙 播放 AI comment 语音
  if (!endingSpeechPlayed && finalComment !== "") {
    generateSpeech(finalComment);
    endingSpeechPlayed = true;
  }

  return;
}
}

function playIntroMusic() {
  if (getAudioContext().state !== 'running') getAudioContext().resume();

  // 如果已经在播就不重复播
  if (introMusic && !introMusic.isPlaying()) {
    introMusic.loop();
    introMusic.setVolume(0.4);
  }
}

function keyPressed() {
  if (keyCode === ENTER) chat();
}

// ===== 签名绘制 =====
function mouseDragged() {
  if (screen === 3.5) {
    isSigning = true;
    signatureGraphics.stroke(225);
    signatureGraphics.strokeWeight(4);
    signatureGraphics.line(pmouseX, pmouseY, mouseX, mouseY);
  }
}

function confirmSignature() {
  if (screen === 3.5 && isSigning) {
    saveCanvas('fanpage_screenshot', 'png');
    screen = 4;
    confirmButton.hide();
  }
}

// ===== 点击确认签名 =====
function mousePressed() {
  if (screen < 3) { 
    
    if (screen === 0) {
      // 从封面进入 intro
      playIntroMusic();
    }

    if (screen === 2) {
      // 即将进入游戏
      if (introMusic && introMusic.isPlaying()) {
        introMusic.stop();
      }
    }

    screen++; 
    return; 
  }

  if (screen === 3 && isFinished) { 
    screen = 3.5;
    return;
  }

  if (screen === 4) { 
    screen = 5; 
    return; 
  }

  startInitialMusic();
}

function touchStarted() {
  if (screen < 3) { screen++; return false; }
  if (screen === 3 && isFinished) { screen = 3.5; return false; }
  if (screen === 3.5 && isSigning) { save(signatureGraphics, 'my_signature.png'); screen = 4; return false; }
  if (screen === 4) { screen = 5; return false; }
  startInitialMusic();
  return false;
}

// ===== 音乐控制 =====
function playTopicMusic(s) {
  if (getAudioContext().state !== 'running') getAudioContext().resume();
  if (currentMusic && currentMusic.isPlaying()) currentMusic.stop();

  if (s === 1) currentMusic = music1;
  else if (s === 2) currentMusic = music2;
  else if (s === 3) currentMusic = music3;

  if (currentMusic && currentMusic.isLoaded()) {
    currentMusic.loop();
    currentMusic.setVolume(0.3);
  }
}

function startInitialMusic() {
  if (stage === 1 && (!currentMusic || !currentMusic.isPlaying())) {
    userStartAudio();
    if (getAudioContext().state !== 'running') getAudioContext().resume();
    playTopicMusic(1);
    console.log("Music started by user click");
  }
}

// ===== Chat 与评分逻辑 =====
function chat() {
  userStartAudio();
  if (stage === 1 && subRound === 0 && (!currentMusic || !currentMusic.isPlaying())) playTopicMusic(1);

  const inputValue = myInput.value();
  if (!inputValue || isWaiting || isFinished) return;

  isWaiting = true;
  currentDialogue = "...";
  
  let stageName = (stage === 1) ? "Recognition" : (stage === 2 ? "Romantic" : "Scandal");
  let isLastRound = (stage === 3 && subRound === 2);

  let finalInstruction = "";
  if (isLastRound) finalInstruction = " [FINAL ROUND: Just say goodbye, do NOT grade the user.]";

  let apiInput = `[${stageName} Rd ${subRound+1}] ${inputValue}${finalInstruction}`;
  conversationHistory.push({ role: "user", content: apiInput });

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      input: { messages: conversationHistory, temperature: 0.8, max_tokens: 80 }
    })
  })
  .then(res => res.json())
  .then(res => {
    if (res.output) {
      let reply = res.output.join("");
      conversationHistory.push({ role: "system", content: reply });
      currentDialogue = reply;

        // ⭐ 如果是最后一句
        if (isLastRound) {
          generateSpeech(reply, () => {
            // 停 1 秒再跳转
            setTimeout(() => {
              screen = 3.5;
            }, 1000);
          });
        } else {
          generateSpeech(reply);
        }

      if (!isLastRound) {
        let match = reply.match(/(\d{1,2})(\/10| out of 10| score| grade|:)/i);
        if (match) finalScore = parseInt(match[1]);
      }

      subRound++;
      if (subRound >= 3) { 
        subRound = 0; 
        stage++; 
        if (stage <= 3) playTopicMusic(stage);
      }

      if (stage > 3) { 
        isFinished = true;
        if (currentMusic) currentMusic.stop();
        generateFinalScoreEvaluation();
      
      }
    }
    isWaiting = false;
    myInput.value("");
  })
  .catch(err => { console.error(err); isWaiting = false; });
}

function generateFinalScoreEvaluation() {
  const finalPrompt = `
Based on all previous conversation between you and the user, you have to give him a score and leave your comment to him.:
- Give a score 0-10 considering user's inputs and your reactions
- Give a 2-3 sentence on what you want to say to Jaton about your fan-sign experience and your emotional respond 
Respond in JSON: {"score": NUMBER, "comment": "TEXT"}
`;

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      input: { messages: [...conversationHistory, { role: "user", content: finalPrompt }], temperature: 0.8, max_tokens: 150 }
    })
  })
  .then(res => res.json())
  .then(res => {
    if (res.output && res.output.length > 0) {
      try {
        const jsonStr = res.output.join("").replace(/\n/g,"");
        const result = JSON.parse(jsonStr);
        finalScore = result.score;
        finalComment = result.comment;
      } catch(e) {
        console.error("JSON parse error:", e);
        finalScore = 0;
        finalComment = "Could not generate evaluation.";
      }
    }
  })
  .catch(err => { console.error(err); finalScore = 0; finalComment = "Evaluation error."; });
}

function generateSpeech(text, callback) {
  fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json", 
      "xi-api-key": ELEVEN_API_KEY 
    },
    body: JSON.stringify({ 
      text, 
      model_id: "eleven_monolingual_v1", 
      voice_settings: { stability:0.4, similarity_boost:0.8 } 
    })
  })
  .then(res => res.blob())
  .then(blob => { 
    let audio = new Audio(URL.createObjectURL(blob));
    audio.play();

    // ⭐ 关键：等语音结束
    audio.onended = () => {
      if (callback) callback();
    };
  })
  .catch(err => console.error("Speech Error:", err));
}