/**
 * 우주 구구단 원정대 - Application Logic (Premium Overhaul)
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- 상태 관리 ---
  const state = {
    currentTab: 'study',
    selectedStudyDan: 2,
    isSoundOn: true,
    quiz: {
      difficulty: 'easy', // easy, normal, hard
      selectedDans: [2, 3, 4, 5, 6, 7, 8, 9],
      questions: [],
      currentIndex: 0,
      correctCount: 0,
      score: 0,
      lives: 3, // 에너지 실드 목숨
      currentQuestion: null,
      answered: false
    }
  };

  // --- 오디오 엔진 (Web Audio API) ---
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq, type, duration, delay = 0) {
    if (!state.isSoundOn) return;
    initAudio();
    
    setTimeout(() => {
      try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        
        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (e) {
        console.error("Audio error:", e);
      }
    }, delay * 1000);
  }

  function playBubbleSound() {
    playTone(550, 'sine', 0.12);
    playTone(850, 'sine', 0.12, 0.04);
  }

  function playCorrectSound() {
    // 쾌활하고 청아한 우주 성공 사운드
    playTone(523.25, 'sine', 0.25);      // C5
    playTone(659.25, 'sine', 0.25, 0.08); // E5
    playTone(783.99, 'sine', 0.25, 0.16); // G5
    playTone(1046.50, 'sine', 0.4, 0.24); // C6
  }

  function playWrongSound() {
    if (!state.isSoundOn) return;
    initAudio();
    try {
      // 쉴드 파괴되는 듯한 글라이드 레이저 디센딩 톤
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(350, audioCtx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + 0.5);
      
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch(e) {}
  }

  function playGameOverSound() {
    // 경고음 멜로디
    playTone(220, 'sawtooth', 0.3);
    playTone(180, 'sawtooth', 0.3, 0.25);
    playTone(147, 'sawtooth', 0.6, 0.5);
  }

  function playFanfareSound() {
    const notes = [261.63, 329.63, 392.00, 523.25, 392.00, 523.25, 659.25, 783.99, 1046.50];
    const delays = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96];
    notes.forEach((freq, i) => {
      playTone(freq, 'sine', 0.4, delays[i]);
    });
  }

  // --- TTS 한국어 숫자 읽기 ---
  const KOREAN_DIGITS = {
    0: '영', 1: '일', 2: '이', 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십'
  };

  function numberToKorean(num) {
    if (num <= 10) return KOREAN_DIGITS[num];
    if (num < 20) return '십' + (num % 10 === 0 ? '' : KOREAN_DIGITS[num % 10]);
    
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    
    return KOREAN_DIGITS[tens] + '십' + (ones === 0 ? '' : KOREAN_DIGITS[ones]);
  }

  function readGugudanSpeech(a, b, result) {
    if (!state.isSoundOn) return;
    
    const aWord = KOREAN_DIGITS[a];
    const bWord = KOREAN_DIGITS[b];
    const rKor = numberToKorean(result);
    
    let isEunNeun = '은';
    if (['이', '사', '오', '구'].includes(bWord)) {
      isEunNeun = '는';
    }
    
    const text = `${aWord} ${bWord}${isEunNeun} ${rKor}`;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ko-KR';
      utterance.rate = 1.0;
      utterance.pitch = 1.25; 
      
      const voices = window.speechSynthesis.getVoices();
      const koVoice = voices.find(v => v.lang.includes('ko'));
      if (koVoice) utterance.voice = koVoice;
      
      window.speechSynthesis.speak(utterance);
    }
  }


  // --- 물리 기반 Confetti 및 배경 별빛 캔버스 엔진 ---
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  
  let confettis = [];
  let stars = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initStars();
  }
  window.addEventListener('resize', resizeCanvas);

  // 배경 별빛 초기화
  function initStars() {
    stars = [];
    const starCount = Math.floor((canvas.width * canvas.height) / 12000);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 1,
        alpha: Math.random(),
        speed: Math.random() * 0.02 + 0.005,
        ascending: Math.random() > 0.5
      });
    }
  }

  class Confetti {
    constructor(x, y, isCannon = false) {
      this.x = x;
      this.y = y;
      this.size = Math.random() * 10 + 6;
      
      // 캐논 발사형인지 일반 버스트형인지 구분
      if (isCannon) {
        // 양쪽 아래 대각선 위로 발사
        const angle = x < canvas.width / 2 ? (Math.random() * 45 - 65) : (Math.random() * 45 - 160);
        const speed = Math.random() * 15 + 10;
        const rad = (angle * Math.PI) / 180;
        this.speedX = Math.cos(rad) * speed;
        this.speedY = Math.sin(rad) * speed;
      } else {
        // 사방 퍼짐형
        this.speedX = Math.random() * 8 - 4;
        this.speedY = Math.random() * -10 - 4;
      }

      this.gravity = 0.22;
      this.drag = 0.98;
      
      const colors = ['#00f0ff', '#ff007f', '#b600ff', '#ffdf00', '#39ff14', '#ff5f00', '#ffffff'];
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.rotation = Math.random() * 360;
      this.rotationSpeed = Math.random() * 10 - 5;
      
      // 리본 형태나 원 형태
      this.type = Math.random() > 0.4 ? 'rect' : 'circle';
      this.alpha = 1;
      this.decay = Math.random() * 0.01 + 0.005;
    }

    update() {
      this.speedX *= this.drag;
      this.speedY += this.gravity;
      this.speedY *= this.drag;
      
      this.x += this.speedX;
      this.y += this.speedY;
      
      this.rotation += this.rotationSpeed;
      this.alpha -= this.decay;
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rotation * Math.PI) / 180);
      ctx.fillStyle = this.color;

      if (this.type === 'rect') {
        ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 더블 캐논식 축하 폭죽
  function launchDoubleCannon() {
    // 왼쪽 구석
    for (let i = 0; i < 40; i++) {
      confettis.push(new Confetti(0, canvas.height, true));
    }
    // 오른쪽 구석
    for (let i = 0; i < 40; i++) {
      confettis.push(new Confetti(canvas.width, canvas.height, true));
    }
  }

  // 특정 엘리먼트 주변 버스트 효과
  function burstFromElement(element, count = 25) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2 + window.scrollX;
    const y = rect.top + rect.height / 2 + window.scrollY;
    
    for (let i = 0; i < count; i++) {
      confettis.push(new Confetti(x, y, false));
    }
  }

  // 애니메이션 루프
  function animate() {
    // 1. 우주 배경 채우기
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 2. 별빛 드로잉
    stars.forEach(star => {
      if (star.ascending) {
        star.alpha += star.speed;
        if (star.alpha >= 1) star.ascending = false;
      } else {
        star.alpha -= star.speed;
        if (star.alpha <= 0.1) star.ascending = true;
      }
      ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });

    // 3. 물리 기반 Confetti 드로잉
    for (let i = 0; i < confettis.length; i++) {
      confettis[i].update();
      confettis[i].draw();
      
      if (confettis[i].alpha <= 0 || confettis[i].y > canvas.height) {
        confettis.splice(i, 1);
        i--;
      }
    }

    requestAnimationFrame(animate);
  }
  
  // 최초 크기 설정 및 시작
  resizeCanvas();
  requestAnimationFrame(animate);


  // --- 네비게이션 탭 전환 ---
  const navTabs = document.querySelectorAll('.space-tab');
  const tabContents = document.querySelectorAll('.tab-content');

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.getAttribute('data-tab');
      playBubbleSound();
      
      navTabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(targetTab).classList.add('active');
      state.currentTab = targetTab;

      if (targetTab === 'study') {
        renderStudyCards();
      } else if (targetTab === 'grid') {
        renderTableGrid();
      }
    });
  });

  // --- 오디오 토글 컨트롤 ---
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  soundToggleBtn.addEventListener('click', () => {
    state.isSoundOn = !state.isSoundOn;
    if (state.isSoundOn) {
      soundToggleBtn.classList.remove('muted');
      soundToggleBtn.querySelector('.btn-icon').textContent = '🔊';
      soundToggleBtn.querySelector('.btn-text').textContent = 'SOUND ON';
      initAudio();
      playBubbleSound();
    } else {
      soundToggleBtn.classList.add('muted');
      soundToggleBtn.querySelector('.btn-icon').textContent = '🔇';
      soundToggleBtn.querySelector('.btn-text').textContent = 'SOUND OFF';
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  });


  // --- 1. 차원 공부방 구현 ---
  const portalDial = document.querySelector('.portal-dial');
  const studyCardsGrid = document.getElementById('studyCardsGrid');
  const selectedDanTitle = document.querySelector('.selected-dan-title');
  const readAllBtn = document.getElementById('readAllBtn');

  function initStudyMode() {
    portalDial.innerHTML = '';
    for (let i = 2; i <= 9; i++) {
      const btn = document.createElement('button');
      btn.className = 'dan-dial-btn';
      if (i === state.selectedStudyDan) btn.classList.add('active');
      btn.setAttribute('data-dan', i);
      btn.innerHTML = `<span class="dan-dial-num">${i}</span>`;
      
      btn.addEventListener('click', () => {
        playBubbleSound();
        state.selectedStudyDan = i;
        document.querySelectorAll('.dan-dial-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderStudyCards();
        burstFromElement(btn, 12);
      });
      portalDial.appendChild(btn);
    }
    renderStudyCards();
  }

  function renderStudyCards() {
    const dan = state.selectedStudyDan;
    selectedDanTitle.textContent = `${dan}단 홀로그램 차원 가동 📡`;
    
    // 테두리 글로우 효과 단 컬러로 변경
    const glowBorder = document.querySelector('.hologram-border-glow');
    glowBorder.style.boxShadow = `0 0 20px var(--dan-${dan}-color)`;
    glowBorder.style.borderColor = `var(--dan-${dan}-color)`;

    studyCardsGrid.innerHTML = '';
    for (let i = 1; i <= 9; i++) {
      const result = dan * i;
      const card = document.createElement('div');
      card.className = 'gugudan-card-3d';
      card.style.borderLeft = `5px solid var(--dan-${dan}-color)`;
      
      card.innerHTML = `
        <div class="card-formula-3d">${dan} × ${i}</div>
        <div class="card-result-3d" style="color: var(--dan-${dan}-color); text-shadow: 0 0 10px var(--dan-${dan}-color);">${result}</div>
      `;

      card.addEventListener('click', () => {
        burstFromElement(card, 15);
        playBubbleSound();
        readGugudanSpeech(dan, i, result);
      });

      studyCardsGrid.appendChild(card);
    }
  }

  // 차원 연속 재생
  readAllBtn.addEventListener('click', () => {
    playBubbleSound();
    if (!('speechSynthesis' in window) || !state.isSoundOn) return;
    
    window.speechSynthesis.cancel();
    const dan = state.selectedStudyDan;
    let sequence = [];
    
    for (let i = 1; i <= 9; i++) {
      sequence.push({ a: dan, b: i, res: dan * i });
    }

    let idx = 0;
    function speakNext() {
      if (idx >= sequence.length || !state.isSoundOn || state.currentTab !== 'study' || state.selectedStudyDan !== dan) {
        return;
      }
      const item = sequence[idx];
      const cardElements = studyCardsGrid.children;
      
      if (cardElements[idx]) {
        const card = cardElements[idx];
        card.style.transform = 'scale(1.06) translateY(-5px)';
        card.style.background = 'rgba(255, 255, 255, 0.08)';
        card.style.borderColor = 'var(--neon-cyan)';
        burstFromElement(card, 6);
        
        setTimeout(() => {
          card.style.transform = '';
          card.style.background = '';
          card.style.borderColor = '';
        }, 1200);
      }

      const aWord = KOREAN_DIGITS[item.a];
      const bWord = KOREAN_DIGITS[item.b];
      const rKor = numberToKorean(item.res);
      let isEunNeun = '은';
      if (['이', '사', '오', '구'].includes(bWord)) {
        isEunNeun = '는';
      }
      const text = `${aWord} ${bWord}${isEunNeun} ${rKor}`;
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ko-KR';
      utterance.rate = 1.0;
      utterance.pitch = 1.25;

      utterance.onend = () => {
        idx++;
        setTimeout(speakNext, 350);
      };
      
      window.speechSynthesis.speak(utterance);
    }
    
    speakNext();
  });


  // --- 2. 행성 퀴즈왕 구현 ---
  const quizStartScreen = document.getElementById('quizStartScreen');
  const quizPlayScreen = document.getElementById('quizPlayScreen');
  const quizResultScreen = document.getElementById('quizResultScreen');
  
  const startQuizBtn = document.getElementById('startQuizBtn');
  const retryQuizBtn = document.getElementById('retryQuizBtn');
  const backToStartBtn = document.getElementById('backToStartBtn');
  
  const diff3dBtns = document.querySelectorAll('.diff-3d-btn');
  const quizRangeContainer = document.getElementById('quizRangeContainer');
  const selectAllRange = document.getElementById('selectAllRange');
  const deselectAllRange = document.getElementById('deselectAllRange');
  
  const currentQuestionNum = document.getElementById('currentQuestionNum');
  const progressBarFill = document.getElementById('progressBarFill');
  const liveScore = document.getElementById('liveScore');
  const shieldHearts = document.getElementById('shieldHearts');
  const questionText = document.getElementById('questionText');
  const quizOptionsGrid = document.getElementById('quizOptionsGrid');
  const quizFeedback = document.getElementById('quizFeedback');
  
  const resultEmoji = document.getElementById('resultEmoji');
  const resultTitle = document.getElementById('resultTitle');
  const correctAnswersCount = document.getElementById('correctAnswersCount');
  const finalScore = document.getElementById('finalScore');
  const stickerContainer = document.getElementById('stickerContainer');

  // 난이도 선택 바인딩
  diff3dBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      playBubbleSound();
      diff3dBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.quiz.difficulty = btn.getAttribute('data-diff');
      burstFromElement(btn, 10);
    });
  });

  // 단 선택을 3D 버튼화하여 생성
  function initQuizConfig() {
    quizRangeContainer.innerHTML = '';
    for (let i = 2; i <= 9; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'range-btn-3d active';
      btn.setAttribute('data-dan', i);
      btn.textContent = `${i}단`;
      
      btn.addEventListener('click', () => {
        playBubbleSound();
        btn.classList.toggle('active');
        updateSelectedQuizDans();
        burstFromElement(btn, 6);
      });
      
      quizRangeContainer.appendChild(btn);
    }
  }

  function updateSelectedQuizDans() {
    const activeBtns = quizRangeContainer.querySelectorAll('.range-btn-3d.active');
    state.quiz.selectedDans = Array.from(activeBtns).map(btn => parseInt(btn.getAttribute('data-dan')));
  }

  selectAllRange.addEventListener('click', () => {
    playBubbleSound();
    quizRangeContainer.querySelectorAll('.range-btn-3d').forEach(btn => {
      btn.classList.add('active');
    });
    updateSelectedQuizDans();
    launchDoubleCannon();
  });

  deselectAllRange.addEventListener('click', () => {
    playBubbleSound();
    quizRangeContainer.querySelectorAll('.range-btn-3d').forEach(btn => {
      btn.classList.remove('active');
    });
    updateSelectedQuizDans();
  });

  // 10문제 생성 로직
  function generateQuizQuestions() {
    let dans = state.quiz.selectedDans;
    if (dans.length === 0) {
      dans = [2, 3, 4, 5, 6, 7, 8, 9];
    }

    const difficulty = state.quiz.difficulty;
    const questions = [];

    if (difficulty === 'easy') {
      // 쉬움: 곱하는 수가 순차 순환
      for (let i = 0; i < 10; i++) {
        const a = dans[Math.floor(Math.random() * dans.length)];
        const b = (i % 9) + 1;
        questions.push({ a, b, answer: a * b, type: 'normal' });
      }
    } else if (difficulty === 'normal') {
      // 보통: 무작위
      for (let i = 0; i < 10; i++) {
        const a = dans[Math.floor(Math.random() * dans.length)];
        const b = Math.floor(Math.random() * 9) + 1;
        questions.push({ a, b, answer: a * b, type: 'normal' });
      }
    } else {
      // 어려움: 빈칸 채우기
      for (let i = 0; i < 10; i++) {
        const a = dans[Math.floor(Math.random() * dans.length)];
        const b = Math.floor(Math.random() * 9) + 1;
        const blankType = Math.random() > 0.5 ? 'blank_b' : 'blank_a';
        
        questions.push({
          a,
          b,
          answer: blankType === 'blank_a' ? a : b,
          total: a * b,
          type: blankType
        });
      }
    }
    
    state.quiz.questions = questions;
    state.quiz.currentIndex = 0;
    state.quiz.correctCount = 0;
    state.quiz.score = 0;
    state.quiz.lives = 3; // 쉴드 3개 장착
  }

  // 퀴즈 시작
  startQuizBtn.addEventListener('click', () => {
    playBubbleSound();
    updateSelectedQuizDans();
    
    if (state.quiz.selectedDans.length === 0) {
      alert("출제할 단을 1개 이상 켜주세요! (전체 가동 버튼을 누르시면 편리합니다)");
      return;
    }

    generateQuizQuestions();
    
    quizStartScreen.classList.remove('active');
    quizPlayScreen.classList.add('active');
    
    showQuestion();
    launchDoubleCannon();
  });

  // 하트 그리기 헬퍼
  function renderHearts() {
    shieldHearts.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const span = document.createElement('span');
      span.textContent = i < state.quiz.lives ? '⚡️' : '🖤';
      span.style.color = i < state.quiz.lives ? 'var(--neon-cyan)' : 'var(--color-gray)';
      shieldHearts.appendChild(span);
    }
  }

  // 문항 표시
  function showQuestion() {
    const qIndex = state.quiz.currentIndex;
    const q = state.quiz.questions[qIndex];
    state.quiz.currentQuestion = q;
    state.quiz.answered = false;

    // 피드백 리셋
    quizFeedback.classList.remove('show', 'correct', 'incorrect');
    quizFeedback.innerHTML = '';

    // 상태바 갱신
    currentQuestionNum.textContent = qIndex + 1;
    progressBarFill.style.width = `${((qIndex + 1) / 10) * 100}%`;
    liveScore.textContent = String(state.quiz.score).padStart(4, '0');
    renderHearts();

    // 식 구성
    if (q.type === 'normal') {
      questionText.innerHTML = `${q.a} × ${q.b} = <span class="blank">?</span>`;
    } else if (q.type === 'blank_a') {
      questionText.innerHTML = `<span class="blank">?</span> × ${q.b} = ${q.total}`;
    } else {
      questionText.innerHTML = `${q.a} × <span class="blank">?</span> = ${q.total}`;
    }

    generateOptions(q);
  }

  // 보기 버튼 4개 동적 렌더
  function generateOptions(q) {
    const correctVal = q.answer;
    const options = [correctVal];

    while (options.length < 4) {
      let fakeVal;
      if (q.type === 'normal') {
        const fakeA = q.a;
        const fakeB = Math.max(1, Math.min(9, q.b + (Math.floor(Math.random() * 5) - 2)));
        fakeVal = fakeA * fakeB;
        if (fakeVal === correctVal || fakeVal <= 0) {
          fakeVal = Math.floor(Math.random() * 81) + 2;
        }
      } else {
        fakeVal = Math.floor(Math.random() * 9) + 1;
      }

      if (!options.includes(fakeVal)) {
        options.push(fakeVal);
      }
    }

    options.sort(() => Math.random() - 0.5);

    quizOptionsGrid.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'option-btn-3d';
      btn.textContent = opt;
      btn.addEventListener('click', () => handleAnswer(opt, btn));
      quizOptionsGrid.appendChild(btn);
    });
  }

  // 퀴즈 정오답 처리
  function handleAnswer(selectedVal, selectedBtn) {
    if (state.quiz.answered) return;
    state.quiz.answered = true;

    const q = state.quiz.currentQuestion;
    const correctVal = q.answer;
    const isCorrect = selectedVal === correctVal;

    const buttons = quizOptionsGrid.querySelectorAll('.option-btn-3d');
    buttons.forEach(btn => {
      const val = parseInt(btn.textContent);
      if (val === correctVal) {
        // 정답은 초록 네온 테두리
        btn.style.borderColor = 'var(--neon-green)';
        btn.style.boxShadow = '0 0 15px rgba(57, 255, 20, 0.4)';
        btn.style.background = 'rgba(57, 255, 20, 0.08)';
      } else if (btn === selectedBtn) {
        // 틀린 선택은 붉은 네온
        btn.style.borderColor = 'var(--neon-pink)';
        btn.style.boxShadow = '0 0 15px rgba(255, 0, 127, 0.4)';
        btn.style.background = 'rgba(255, 0, 127, 0.08)';
      }
    });

    if (isCorrect) {
      state.quiz.correctCount++;
      state.quiz.score += 100; // 한 문항당 100점
      liveScore.textContent = String(state.quiz.score).padStart(4, '0');
      
      burstFromElement(selectedBtn, 30);
      playCorrectSound();
      
      const praises = [
        "몬스터 격퇴 성공! 정답입니다! 👾💥",
        "명중! 완벽한 레이저 빔이었습니다! 🎯⚡️",
        "훌륭합니다! 쉴드 동력 공급 정답! 🛡️✨",
        "우주 최고 요원! 계속 전진하세요! 🛸🌌"
      ];
      quizFeedback.textContent = praises[Math.floor(Math.random() * praises.length)];
      quizFeedback.className = 'quiz-feedback-neon show correct';
    } else {
      state.quiz.lives--;
      renderHearts();
      playWrongSound();
      
      let hintText = '';
      if (q.type === 'normal') {
        hintText = `${q.a} × ${q.b}는 ${q.a * q.b}입니다.`;
      } else if (q.type === 'blank_a') {
        hintText = `${q.a} × ${q.b} = ${q.total}입니다.`;
      } else {
        hintText = `${q.a} × ${q.b} = ${q.total}입니다.`;
      }
      
      quizFeedback.innerHTML = `경고! 쉴드가 피격당했습니다! 🚨<br><span style="font-size: 1.15rem; color:var(--color-gray); font-family:var(--primary-font);">${hintText}</span>`;
      quizFeedback.className = 'quiz-feedback-neon show incorrect';
    }

    // 다음 이벤트 처리
    setTimeout(() => {
      if (state.quiz.lives <= 0) {
        // 게임 오버
        showQuizResults(true); // 실패 상태
      } else {
        state.quiz.currentIndex++;
        if (state.quiz.currentIndex < 10) {
          showQuestion();
        } else {
          showQuizResults(false); // 미션 완료
        }
      }
    }, 2500);
  }

  // 퀴즈 결과창
  function showQuizResults(isGameOver = false) {
    quizPlayScreen.classList.remove('active');
    quizResultScreen.classList.add('active');
    
    const score = state.quiz.score;
    const correct = state.quiz.correctCount;
    
    correctAnswersCount.textContent = correct;
    finalScore.textContent = score;

    if (isGameOver) {
      playGameOverSound();
      resultTitle.textContent = "에너지 실드 파괴! 기지로 긴급 워프 🚨";
      resultEmoji.textContent = "💥";
      
      stickerContainer.innerHTML = '';
      const failMsg = document.createElement('p');
      failMsg.style.fontSize = '1.2rem';
      failMsg.style.color = 'var(--neon-pink)';
      failMsg.textContent = "다음엔 무기를 잘 벼려서 다시 도전해 보아요! 대원은 할 수 있어요!";
      stickerContainer.appendChild(failMsg);
    } else {
      playFanfareSound();
      launchDoubleCannon();
      
      // 지속적 Confetti 연출
      let count = 0;
      const interval = setInterval(() => {
        launchDoubleCannon();
        count++;
        if (count > 3) clearInterval(interval);
      }, 500);

      let title = '';
      let emoji = '';
      let sticker = '';

      if (score === 1000) {
        title = "우주 평화 수호 완료! 전설의 구구단 사령관! 👑";
        emoji = "👑";
        sticker = "🥇";
      } else if (score >= 800) {
        title = "최고의 정밀 타격 실력! 은하수 훈장 수여! 🥈";
        emoji = "🪐";
        sticker = "🎖️";
      } else if (score >= 500) {
        title = "몬스터 소대 격퇴 성공! 우주 훈장 수여! 🎖️";
        emoji = "🛰️";
        sticker = "🏅";
      } else {
        title = "기초 훈련 통과! 새싹 탐사 요원! 🌱";
        emoji = "🌱";
        sticker = "🌱";
      }

      resultTitle.textContent = title;
      resultEmoji.textContent = emoji;

      // 훈장 진열대 구성
      stickerContainer.innerHTML = '';
      const awardCount = Math.max(1, Math.floor(score / 100));
      for (let i = 0; i < awardCount; i++) {
        const span = document.createElement('span');
        span.className = 'sticker-glow-item';
        span.textContent = sticker;
        span.style.animationDelay = `${i * 0.1}s`;
        stickerContainer.appendChild(span);
      }
    }
  }

  // 재도전 / 귀환
  retryQuizBtn.addEventListener('click', () => {
    playBubbleSound();
    generateQuizQuestions();
    quizResultScreen.classList.remove('active');
    quizPlayScreen.classList.add('active');
    showQuestion();
    launchDoubleCannon();
  });

  backToStartBtn.addEventListener('click', () => {
    playBubbleSound();
    quizResultScreen.classList.remove('active');
    quizStartScreen.classList.add('active');
  });


  // --- 3. 워프 매트릭스 (Grid) 구현 ---
  const gugudanTable = document.getElementById('gugudanTable');

  function renderTableGrid() {
    const tbody = gugudanTable.querySelector('tbody');
    tbody.innerHTML = '';

    for (let row = 1; row <= 9; row++) {
      const tr = document.createElement('tr');
      
      const tdHeader = document.createElement('td');
      tdHeader.textContent = row;
      tr.appendChild(tdHeader);

      for (let dan = 2; dan <= 9; dan++) {
        const td = document.createElement('td');
        const res = dan * row;
        
        td.innerHTML = `
          <span style="font-size:0.75rem; color:var(--color-gray); display:block; margin-bottom: 2px;">${dan}×${row}</span>
          <strong style="color: var(--dan-${dan}-color);">${res}</strong>
        `;
        td.setAttribute('data-dan', dan);
        td.setAttribute('data-row', row);
        td.setAttribute('data-res', res);
        
        td.addEventListener('mouseenter', () => {
          highlightTableLine(dan, row);
        });

        td.addEventListener('mouseleave', () => {
          clearTableHighlight();
        });

        td.addEventListener('click', () => {
          burstFromElement(td, 15);
          playBubbleSound();
          readGugudanSpeech(dan, row, res);
        });

        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  // 교차 하이라이트
  function highlightTableLine(targetDan, targetRow) {
    const cells = gugudanTable.querySelectorAll('tbody td, thead th');
    cells.forEach(cell => {
      const cellDan = parseInt(cell.getAttribute('data-dan'));
      const cellRow = parseInt(cell.getAttribute('data-row'));

      if (cellDan === targetDan || cellRow === targetRow) {
        cell.classList.add('highlight-line');
      }

      if (cellDan === targetDan && cellRow === targetRow) {
        cell.classList.add('highlight-active');
      }
    });

    const ths = gugudanTable.querySelectorAll('thead th');
    if (ths[targetDan - 1]) {
      ths[targetDan - 1].classList.add('highlight-line');
    }
  }

  function clearTableHighlight() {
    const cells = gugudanTable.querySelectorAll('tbody td, thead th');
    cells.forEach(cell => {
      cell.classList.remove('highlight-line', 'highlight-active');
    });
  }

  // --- 가동 개시 ---
  initStudyMode();
  initQuizConfig();
});
