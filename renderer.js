// Preset Interview Questions (10 per category)
const PRESET_QUESTIONS = {
  "IT 개발": [
    "우리 회사에 지원하게 된 동기는 무엇인가요?",
    "본인이 생각하는 자신의 강점과 약점은 무엇인가요?",
    "개발 협업 과정에서 갈등이 생겼을 때 어떻게 해결했나요?",
    "가장 도전적이었거나 성공적이었던 프로젝트 경험을 말씀해 주세요.",
    "최근에 관심 있게 공부하고 있는 기술 트렌드는 무엇인가요?",
    "코드 퀄리티를 유지하기 위해 어떤 노력을 기울이시나요?",
    "프론트엔드와 백엔드의 차이점과 본인의 주력 분야를 설명해 주세요.",
    "비동기 프로그래밍의 중요성과 사용 경험에 대해 말해 주세요.",
    "대용량 트래픽 처리를 해야 한다면 어떤 방식으로 접근하겠습니까?",
    "입사 후 5년 뒤 본인의 성장 목표는 무엇인가요?"
  ],
  "마케팅": [
    "우리 회사의 마케팅 캠페인 중 가장 인상 깊었던 것과 그 이유는 무엇인가요?",
    "트렌드 변화가 빠른 마케팅 시장에서 정보를 수집하는 본인만의 방법은 무엇인가요?",
    "실패했던 마케팅 경험이 있다면 무엇이며, 이를 통해 배운 점은 무엇인가요?",
    "우리 제품의 주요 타겟 고객은 누구라고 생각하며, 어떻게 접근하시겠습니까?",
    "데이터 기반 의사결정을 통해 마케팅 성과를 개선한 경험이 있나요?",
    "한정된 예산으로 마케팅 효과를 극대화해야 한다면 어떤 전략을 세우시겠습니까?",
    "소셜 미디어(SNS) 채널 운영 경험이나 성과에 대해 소개해 주세요.",
    "경쟁사 대비 우리 제품의 마케팅적 차별점은 무엇이라고 생각하시나요?",
    "본인이 생각하는 좋은 카피라이팅이나 기획의 기준은 무엇인가요?",
    "입사 후 당장 실행해보고 싶은 마케팅 아이디어가 있다면 말씀해 주세요."
  ],
  "경영지원": [
    "경영지원 직무를 선택한 이유와 본인이 생각하는 직무의 핵심 역량은 무엇인가요?",
    "반복적이고 꼼꼼함이 요구되는 업무를 장기간 잘 해내기 위한 본인만의 노하우는 무엇인가요?",
    "부서 간 업무 조율이나 협업 시 소통 능력을 발휘한 경험이 있다면 말씀해 주세요.",
    "회사 내 비용 절감이나 업무 효율성을 개선한 사례가 있나요?",
    "경영지원 부서로서 회사의 보안이나 기밀 유지를 위해 어떤 자세가 필요할까요?",
    "예기치 못한 상황에서 업무 계획이 변경되었을 때 어떻게 대처했나요?",
    "꼼꼼한 성격 탓에 일 처리가 늦어지거나 마감을 지키지 못한 경험이 있나요?",
    "엑셀이나 ERP 등 OA 툴 활용 역량은 어느 정도 수준인가요?",
    "회사의 경영 방침이나 목표와 본인의 가치관이 일치하는 부분은 무엇인가요?",
    "경영지원 업무를 수행하면서 가장 큰 보람을 느낄 것 같은 순간은 언제인가요?"
  ]
};

// State Variables
let selectedCategory = "";
let questions = {}; // Category -> Array of questions
let currentQuestion = "";
let drawnQuestionsHistory = []; // Prevent repeating immediately

// --- IndexedDB Database Configuration for Web Browser Fallback ---
const DB_NAME = 'GrillMeDB';
const STORE_NAME = 'recordings';

function getDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

async function saveAudioToDB(id, blob) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(blob, id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function getAudioFromDB(id) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function deleteAudioFromDB(id) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// Recording Variables
let mediaRecorder = null;
let audioChunks = [];
let recordedAudioBlob = null;
let countdownInterval = null;
let timeLeft = 60;
const MAX_TIME = 60;

// Player Variables
let feedbackPlayer = {
  audio: null,
  btnPlay: null,
  sliderProgress: null,
  textCurrentTime: null,
  textTotalTime: null,
  sliderVolume: null,
  isPlaying: false
};

let modalPlayer = {
  audio: null,
  btnPlay: null,
  sliderProgress: null,
  textCurrentTime: null,
  textTotalTime: null,
  sliderVolume: null,
  isPlaying: false
};

// DOM Elements
const stageSelect = document.getElementById('stage-select');
const stageDraw = document.getElementById('stage-draw');
const stageRecord = document.getElementById('stage-record');
const stageFeedback = document.getElementById('stage-feedback');

const categoryCards = document.querySelectorAll('.category-card');
const btnGotoDraw = document.getElementById('btn-goto-draw');

const customQuestionInput = document.getElementById('custom-question-input');
const btnAddQuestion = document.getElementById('btn-add-question');
const questionListPreview = document.getElementById('question-list-preview');

const activeCategoryName = document.getElementById('active-category-name');
const drawPlaceholder = document.getElementById('draw-placeholder');
const drawnQuestionText = document.getElementById('drawn-question-text');
const btnDrawQuestion = document.getElementById('btn-draw-question');
const btnStartInterview = document.getElementById('btn-start-interview');

const recordingCategoryName = document.getElementById('recording-category-name');
const recordingQuestionText = document.getElementById('recording-question-text');
const timerCountdown = document.getElementById('timer-countdown');
const timerProgressBar = document.getElementById('timer-progress-bar');
const timerWrapper = document.querySelector('.timer-wrapper');
const btnStopRecording = document.getElementById('btn-stop-recording');

const feedbackQuestionText = document.getElementById('feedback-question-text');
const feedbackTextarea = document.getElementById('feedback-textarea');
const btnSaveRecord = document.getElementById('btn-save-record');
const btnRetry = document.getElementById('btn-retry');

const archiveList = document.getElementById('archive-list');
const archiveCount = document.getElementById('archive-count');

// Modal Elements
const modal = document.getElementById('archive-detail-modal');
const modalCategory = document.getElementById('modal-category');
const modalQuestion = document.getElementById('modal-question');
const modalDate = document.getElementById('modal-date');
const modalFeedback = document.getElementById('modal-feedback');
const btnModalDelete = document.getElementById('btn-modal-delete');
let activeModalId = null;

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  try {
    loadQuestionsDatabase();
    setupEventListeners();
    loadHistoryList();
    
    // Set up custom feedback player elements
    feedbackPlayer.audio = document.getElementById('audio-element');
    feedbackPlayer.btnPlay = document.getElementById('player-btn-play');
    feedbackPlayer.sliderProgress = document.getElementById('player-progress');
    feedbackPlayer.textCurrentTime = document.getElementById('player-current-time');
    feedbackPlayer.textTotalTime = document.getElementById('player-total-time');
    feedbackPlayer.sliderVolume = document.getElementById('player-volume-slider');
    setupCustomPlayer(feedbackPlayer);

    // Set up custom modal player elements
    modalPlayer.audio = document.getElementById('modal-audio-element');
    modalPlayer.btnPlay = document.getElementById('modal-player-btn-play');
    modalPlayer.sliderProgress = document.getElementById('modal-player-progress');
    modalPlayer.textCurrentTime = document.getElementById('modal-player-current-time');
    modalPlayer.textTotalTime = document.getElementById('modal-player-total-time');
    modalPlayer.sliderVolume = document.getElementById('modal-player-volume-slider');
    setupCustomPlayer(modalPlayer);
  } catch (err) {
    alert("앱 초기화 에러 발생:\n" + err.message + "\n" + err.stack);
  }
});

// Load questions from localstorage, merge with preset
function loadQuestionsDatabase() {
  const storedQuestions = localStorage.getItem('grill_me_questions');
  if (storedQuestions) {
    questions = JSON.parse(storedQuestions);
  } else {
    // Clone preset questions
    questions = JSON.parse(JSON.stringify(PRESET_QUESTIONS));
    saveQuestionsDatabase();
  }
}

function saveQuestionsDatabase() {
  localStorage.setItem('grill_me_questions', JSON.stringify(questions));
}

// Stage Navigation
function goToStage(stage) {
  // Hide all
  stageSelect.classList.remove('active');
  stageDraw.classList.remove('active');
  stageRecord.classList.remove('active');
  stageFeedback.classList.remove('active');

  // Stop active timers or media players
  stopAllMediaAndTimers();

  // Show selected
  if (stage === 'select') {
    stageSelect.classList.add('active');
    renderQuestionPreview();
  } else if (stage === 'draw') {
    stageDraw.classList.add('active');
    activeCategoryName.textContent = selectedCategory;
    drawnQuestionText.style.display = 'none';
    drawPlaceholder.style.display = 'block';
    drawPlaceholder.textContent = '아래 버튼을 눌러 질문을 뽑아주세요.';
    btnStartInterview.style.display = 'none';
    currentQuestion = "";
  } else if (stage === 'record') {
    stageRecord.classList.add('active');
    recordingCategoryName.textContent = selectedCategory;
    recordingQuestionText.textContent = currentQuestion;
    startRecordingSequence();
  } else if (stage === 'feedback') {
    stageFeedback.classList.add('active');
    feedbackQuestionText.textContent = currentQuestion;
    feedbackTextarea.value = "";
    prepareFeedbackPlayback();
  }
}

function stopAllMediaAndTimers() {
  // Clear interval
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  // Stop media recorder
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  // Pause players
  pauseCustomPlayer(feedbackPlayer);
  pauseCustomPlayer(modalPlayer);
}

// Setup Event Listeners
function setupEventListeners() {
  // Category card selection
  categoryCards.forEach(card => {
    card.addEventListener('click', () => {
      categoryCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedCategory = card.getAttribute('data-category');
      btnGotoDraw.disabled = false;
      renderQuestionPreview();
    });
  });

  // Custom question add button
  btnAddQuestion.addEventListener('click', addCustomQuestion);
  customQuestionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCustomQuestion();
  });

  // Navigation button
  btnGotoDraw.addEventListener('click', () => {
    if (selectedCategory) goToStage('draw');
  });

  // Draw Question button
  btnDrawQuestion.addEventListener('click', drawRandomQuestion);

  // Start interview button
  btnStartInterview.addEventListener('click', () => {
    if (currentQuestion) goToStage('record');
  });

  // Stop recording button
  btnStopRecording.addEventListener('click', stopRecordingSequence);

  // Retry button (Stage 4)
  btnRetry.addEventListener('click', () => {
    goToStage('draw');
  });

  // Save Record button
  btnSaveRecord.addEventListener('click', saveInterviewRecord);
}

// Render preview list of questions in select screen
function renderQuestionPreview() {
  if (!selectedCategory) {
    questionListPreview.innerHTML = '<p class="tip-text">직무를 선택하면 해당 질문 목록이 나타납니다.</p>';
    return;
  }

  const categoryQuestions = questions[selectedCategory] || [];
  if (categoryQuestions.length === 0) {
    questionListPreview.innerHTML = '<p class="tip-text">질문 목록이 비어있습니다. 질문을 추가해보세요.</p>';
    return;
  }

  questionListPreview.innerHTML = categoryQuestions.map((q, idx) => `
    <div class="question-item">
      <span>${idx + 1}. ${q}</span>
      <button class="btn-delete-q" data-index="${idx}">&times;</button>
    </div>
  `).join('');

  // Attach delete events
  questionListPreview.querySelectorAll('.btn-delete-q').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.getAttribute('data-index'));
      deleteQuestion(idx);
    });
  });
}

// Add custom question
function addCustomQuestion() {
  if (!selectedCategory) {
    alert("질문을 추가할 직무 카테고리를 먼저 선택해 주세요.");
    return;
  }
  const text = customQuestionInput.value.trim();
  if (!text) return;

  if (!questions[selectedCategory]) {
    questions[selectedCategory] = [];
  }
  questions[selectedCategory].push(text);
  saveQuestionsDatabase();
  customQuestionInput.value = "";
  renderQuestionPreview();
}

// Delete question
function deleteQuestion(index) {
  if (!selectedCategory) return;
  questions[selectedCategory].splice(index, 1);
  saveQuestionsDatabase();
  renderQuestionPreview();
}

// Draw Random Question
function drawRandomQuestion() {
  const list = questions[selectedCategory] || [];
  if (list.length === 0) {
    alert("해당 직무 카테고리에 질문이 없습니다. 질문을 등록해 주세요.");
    return;
  }

  // Filter out recently drawn questions if pool is large enough
  let available = list.filter(q => !drawnQuestionsHistory.includes(q));
  if (available.length === 0) {
    drawnQuestionsHistory = []; // Reset history
    available = list;
  }

  const randIdx = Math.floor(Math.random() * available.length);
  const selected = available[randIdx];

  // Record history
  drawnQuestionsHistory.push(selected);
  if (drawnQuestionsHistory.length > 5) {
    drawnQuestionsHistory.shift();
  }

  currentQuestion = selected;
  
  // Show with animation
  drawPlaceholder.style.display = 'none';
  drawnQuestionText.style.display = 'block';
  drawnQuestionText.textContent = selected;
  btnStartInterview.style.display = 'inline-flex';
}

// --- RECORDING LOGIC ---
async function startRecordingSequence() {
  audioChunks = [];
  timeLeft = MAX_TIME;
  timerCountdown.textContent = timeLeft;
  timerWrapper.classList.remove('danger');
  updateProgressCircle(1);

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // Choose appropriate mime type
    const options = { mimeType: 'audio/webm' };
    mediaRecorder = new MediaRecorder(stream, options);
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      recordedAudioBlob = new Blob(audioChunks, { type: 'audio/webm' });
      // Stop all tracks on the stream to turn off mic
      stream.getTracks().forEach(track => track.stop());
      goToStage('feedback');
    };

    // Start recording
    mediaRecorder.start();

    // Start timer countdown
    countdownInterval = setInterval(() => {
      timeLeft--;
      timerCountdown.textContent = timeLeft;
      updateProgressCircle(timeLeft / MAX_TIME);

      if (timeLeft <= 10) {
        timerWrapper.classList.add('danger');
      }

      if (timeLeft <= 0) {
        stopRecordingSequence();
      }
    }, 1000);

  } catch (error) {
    console.error("Microphone access error:", error);
    alert("마이크 오디오 디바이스를 연결하거나 브라우저 권한을 수락해 주세요.");
    goToStage('draw');
  }
}

function stopRecordingSequence() {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
}

function updateProgressCircle(ratio) {
  const dasharray = 283; // 2 * pi * r (r=45)
  const offset = dasharray * (1 - ratio);
  timerProgressBar.style.strokeDashoffset = offset;
}

// --- FEEDBACK & AUDIO PLAYBACK ---
function prepareFeedbackPlayback() {
  if (!recordedAudioBlob) return;
  const audioUrl = URL.createObjectURL(recordedAudioBlob);
  feedbackPlayer.audio.src = audioUrl;
  feedbackPlayer.audio.load();
}

// Save Record to Local File & JSON
async function saveInterviewRecord() {
  try {
    if (!recordedAudioBlob) {
      alert("디버그: 녹음된 오디오 데이터(recordedAudioBlob)가 없습니다.");
      return;
    }

    const feedbackText = feedbackTextarea.value.trim();
    const timestamp = Date.now().toString();

    // Check if running in Electron (window.api is defined)
    const isElectron = typeof window.api !== 'undefined';

    if (isElectron) {
      // Convert blob to ArrayBuffer
      const arrayBuffer = await recordedAudioBlob.arrayBuffer();
      const res = await window.api.saveInterview({
        category: selectedCategory,
        question: currentQuestion,
        feedback: feedbackText,
        audioArrayBuffer: arrayBuffer
      });
      if (!res || !res.success) {
        throw new Error(res ? res.error : "알 수 없는 오류");
      }
    } else {
      // Browser (Chrome) Mode: Save audio Blob to IndexedDB
      await saveAudioToDB(timestamp, recordedAudioBlob);

      // Save history metadata to LocalStorage
      let history = [];
      const storedHistory = localStorage.getItem('grill_me_history');
      if (storedHistory) {
        try {
          history = JSON.parse(storedHistory);
        } catch (e) {
          history = [];
        }
      }

      const newEntry = {
        id: timestamp,
        date: new Date().toLocaleString('ko-KR', { hour12: false }),
        category: selectedCategory,
        question: currentQuestion,
        feedback: feedbackText,
        audioFileName: timestamp // In browser mode, we use timestamp as DB key
      };
      history.unshift(newEntry);
      localStorage.setItem('grill_me_history', JSON.stringify(history, null, 2));
    }

    alert("연습 기록이 저장되었습니다!");
    // Go to select screen
    goToStage('select');
    // Refresh history sidebar
    loadHistoryList();
  } catch (err) {
    alert("저장 중 에러 발생:\n메시지: " + err.message + "\n스택: " + err.stack);
  }
}

// --- ARCHIVE HISTORY ---
async function loadHistoryList() {
  try {
    const isElectron = typeof window.api !== 'undefined';
    let history = [];

    if (isElectron) {
      history = await window.api.getHistory();
    } else {
      const storedHistory = localStorage.getItem('grill_me_history');
      if (storedHistory) {
        try {
          history = JSON.parse(storedHistory);
        } catch (e) {
          history = [];
        }
      }
    }
    archiveCount.textContent = history.length;

    if (history.length === 0) {
      archiveList.innerHTML = `
        <div class="empty-archive">
          <p>아직 저장된 기록이 없습니다.</p>
          <span>첫 연습을 시작해 보세요!</span>
        </div>
      `;
      return;
    }

    archiveList.innerHTML = history.map(item => `
      <div class="archive-card" data-id="${item.id}">
        <div class="archive-card-header">
          <span class="archive-category category-${item.category.replace(/\s+/g, '-')}">${item.category}</span>
          <span class="archive-date">${formatCompactDate(item.date)}</span>
        </div>
        <h4 class="archive-question">${item.question}</h4>
        ${item.feedback ? `<p class="archive-feedback-snippet">${item.feedback}</p>` : ''}
      </div>
    `).join('');

    // Attach card click handlers
    archiveList.querySelectorAll('.archive-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-id');
        openArchiveDetail(id);
      });
    });
  } catch (err) {
    console.error("Failed to load history list:", err);
  }
}

function formatCompactDate(dateStr) {
  // Expected input: "2026-06-21 06:14:05" or full date string from ko-KR locale
  // Let's shorten it to "MM.DD HH:mm" for card sidebar
  try {
    const parts = dateStr.split(' ');
    if (parts.length >= 2) {
      // e.g. "2026. 6. 21." and "06:14:05"
      const dateParts = parts[0].replace(/\./g, '').split(' ');
      const timeParts = parts[1].split(':');
      if (dateParts.length >= 3 && timeParts.length >= 2) {
        return `${dateParts[1]}/${dateParts[2]} ${timeParts[0]}:${timeParts[1]}`;
      }
    }
    // Return standard fallback
    return dateStr.substring(5, 16); 
  } catch (e) {
    return dateStr;
  }
}

// Open Archive Detail Modal
async function openArchiveDetail(id) {
  try {
    const isElectron = typeof window.api !== 'undefined';
    let history = [];

    if (isElectron) {
      history = await window.api.getHistory();
    } else {
      const storedHistory = localStorage.getItem('grill_me_history');
      if (storedHistory) {
        try {
          history = JSON.parse(storedHistory);
        } catch (e) {
          history = [];
        }
      }
    }
    
    const entry = history.find(item => item.id === id);
    if (!entry) return;

    activeModalId = id;
    
    modalCategory.textContent = entry.category;
    modalCategory.className = 'archive-category category-' + entry.category.replace(/\s+/g, '-');
    
    modalQuestion.textContent = entry.question;
    modalDate.textContent = entry.date;
    modalFeedback.textContent = entry.feedback || "(작성한 자가 피드백이 없습니다)";

    // Load audio file
    modalPlayer.audio.src = "";
    if (isElectron) {
      const audioDataUrl = await window.api.getAudioBase64(entry.audioFileName);
      if (audioDataUrl) {
        modalPlayer.audio.src = audioDataUrl;
        modalPlayer.audio.load();
      } else {
        alert("오디오 파일을 불러올 수 없습니다.");
      }
    } else {
      // Browser Mode: Get Blob from IndexedDB
      const blob = await getAudioFromDB(id);
      if (blob) {
        modalPlayer.audio.src = URL.createObjectURL(blob);
        modalPlayer.audio.load();
      } else {
        alert("오디오 데이터가 존재하지 않습니다.");
      }
    }

    // Open modal
    modal.classList.add('active');

    // Hook delete handler
    btnModalDelete.onclick = () => deleteArchiveEntry(id);
  } catch (err) {
    alert("기록 보기 중 에러 발생:\n" + err.message);
  }
}

function closeModal() {
  modal.classList.remove('active');
  pauseCustomPlayer(modalPlayer);
  activeModalId = null;
}

// Delete Archive Entry
async function deleteArchiveEntry(id) {
  if (!confirm("이 연습 기록을 보관함에서 삭제하시겠습니까?\n파일과 작성한 메모가 영구 삭제됩니다.")) {
    return;
  }
  try {
    const isElectron = typeof window.api !== 'undefined';

    if (isElectron) {
      const res = await window.api.deleteInterview(id);
      if (!res || !res.success) {
        throw new Error(res ? res.error : "알 수 없는 오류");
      }
    } else {
      // Browser Mode: Delete from IndexedDB
      await deleteAudioFromDB(id);

      // Delete from LocalStorage history
      const storedHistory = localStorage.getItem('grill_me_history');
      if (storedHistory) {
        let history = JSON.parse(storedHistory);
        const index = history.findIndex(item => item.id === id);
        if (index !== -1) {
          history.splice(index, 1);
          localStorage.setItem('grill_me_history', JSON.stringify(history, null, 2));
        }
      }
    }

    closeModal();
    loadHistoryList();
  } catch (err) {
    alert("삭제 중 에러 발생:\n" + err.message);
  }
}

// --- CUSTOM AUDIO PLAYER HELPERS ---
function setupCustomPlayer(playerObj) {
  const audio = playerObj.audio;
  const btn = playerObj.btnPlay;
  const progress = playerObj.sliderProgress;
  const curTime = playerObj.textCurrentTime;
  const totTime = playerObj.textTotalTime;
  const vol = playerObj.sliderVolume;

  btn.addEventListener('click', () => {
    if (playerObj.isPlaying) {
      pauseCustomPlayer(playerObj);
    } else {
      playCustomPlayer(playerObj);
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
      const percentage = (audio.currentTime / audio.duration) * 100;
      progress.value = percentage;
      curTime.textContent = formatTime(audio.currentTime);
    }
  });

  audio.addEventListener('loadedmetadata', () => {
    totTime.textContent = formatTime(audio.duration);
    progress.value = 0;
  });

  audio.addEventListener('ended', () => {
    pauseCustomPlayer(playerObj);
    progress.value = 0;
    curTime.textContent = "00:00";
  });

  progress.addEventListener('input', () => {
    if (audio.duration) {
      const newTime = (progress.value / 100) * audio.duration;
      audio.currentTime = newTime;
    }
  });

  vol.addEventListener('input', () => {
    audio.volume = vol.value;
  });
}

function playCustomPlayer(playerObj) {
  // Pause other players first
  if (playerObj === feedbackPlayer) pauseCustomPlayer(modalPlayer);
  if (playerObj === modalPlayer) pauseCustomPlayer(feedbackPlayer);

  if (playerObj.audio.src) {
    playerObj.audio.play();
    playerObj.isPlaying = true;
    playerObj.btnPlay.innerHTML = '<span class="play-icon">||</span>'; // Pause icon
  }
}

function pauseCustomPlayer(playerObj) {
  playerObj.audio.pause();
  playerObj.isPlaying = false;
  playerObj.btnPlay.innerHTML = '<span class="play-icon">▶</span>'; // Play icon
}

function formatTime(seconds) {
  if (isNaN(seconds)) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
