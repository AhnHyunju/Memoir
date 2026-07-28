// === 1. 질의 데이터 및 초기 상태 ===
const topics = [
  "젊었을 적 친구들과 함께 갔던 소풍이나 여행 이야기가 궁금해요.",
  "첫 월급을 받으셨을 때 가장 먼저 무엇을 사셨나요?",
  "자식들을 키우면서 가장 보람차고 기뻤던 순간은 언제인가요?",
  "어릴 적 고향 집과 동네 풍경은 어떠했나요?",
  "우리 가족에게 꼭 전해주고 싶은 인생 지혜나 당부의 말씀이 있으신가요?"
];

let currentTopicIndex = 0;
let isRecording = false;
let recognition = null;
let rawTranscript = "";
let viewMode = 'date'; // 'date' 또는 'topic'

// DOM 요소 참조
const topicText = document.getElementById('topicText');
const nextTopicBtn = document.getElementById('nextTopicBtn');
const micBtn = document.getElementById('micBtn');
const micLabel = document.getElementById('micLabel');
const statusTag = document.getElementById('statusTag');
const rawSpeechOutput = document.getElementById('rawSpeechOutput');
const finishBtn = document.getElementById('finishBtn');

const resultCard = document.getElementById('resultCard');
const moodEmoji = document.getElementById('moodEmoji');
const moodTag = document.getElementById('moodTag');
const refinedText = document.getElementById('refinedText');
const saveBtn = document.getElementById('saveBtn');

const historyList = document.getElementById('historyList');
const groupByDateBtn = document.getElementById('groupByDateBtn');
const groupByTopicBtn = document.getElementById('groupByTopicBtn');

// === 2. 음성 인식(Web Speech API) 설정 ===
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'ko-KR'; // 한국어 설정

  recognition.onresult = (event) => {
    let interimTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        rawTranscript += event.results[i][0].transcript + ' ';
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    rawSpeechOutput.innerText = rawTranscript + interimTranscript;
    if (rawSpeechOutput.innerText.trim().length > 0) {
      finishBtn.style.display = 'inline-flex';
    }
  };

  recognition.onerror = (event) => {
    console.error('음성 인식 오류:', event.error);
    statusTag.innerText = '인식 에러';
  };

  recognition.onend = () => {
    if (isRecording) {
      recognition.start(); // 마이크가 멈추지 않도록 자동 유지
    }
  };
} else {
  alert('사용 중인 브라우저가 음성 인식을 지원하지 않습니다. 크롬 브라우저를 사용해 주세요.');
}

// === 3. 마이크 토글 및 버튼 이벤트 ===
micBtn.addEventListener('click', () => {
  if (!recognition) return;

  if (!isRecording) {
    // 녹음 시작
    rawTranscript = "";
    rawSpeechOutput.innerText = "";
    recognition.start();
    isRecording = true;

    micBtn.classList.add('recording');
    micLabel.innerText = '말하는 중...';
    statusTag.innerText = '듣고 있어요...';
    statusTag.classList.add('recording');
  } else {
    // 녹음 중지
    stopRecording();
  }
});

function stopRecording() {
  if (recognition && isRecording) {
    recognition.stop();
    isRecording = false;
    micBtn.classList.remove('recording');
    micLabel.innerText = '말하기 시작';
    statusTag.innerText = '대기 중';
    statusTag.classList.remove('recording');
  }
}

nextTopicBtn.addEventListener('click', () => {
  currentTopicIndex = (currentTopicIndex + 1) % topics.length;
  topicText.innerText = `"${topics[currentTopicIndex]}"`;
});

// === 4. 어르신 발음 보정 & 감정 이모티콘 다듬기 엔진 ===
finishBtn.addEventListener('click', () => {
  stopRecording();

  const originalText = rawSpeechOutput.innerText.trim();
  if (!originalText) {
    alert('이야기 내용이 없습니다. 마이크 버튼을 누르고 말씀해 주세요.');
    return;
  }

  // 1) 발음 보정 로직 (음성 인식 오류/부정확한 단어 변환 사전)
  let correctedText = originalText;
  const correctionMap = {
    '울애기': '우리 아이',
    '글쎄다': '글쎄',
    '해찌': '했지',
    '그랫어': '그랬어',
    '갓어': '갔어',
    '먹엇어': '먹었어',
    '아범': '아이 아빠',
    '어메': '어머니'
  };

  Object.keys(correctionMap).forEach(key => {
    const regex = new RegExp(key, 'g');
    correctedText = correctedText.replace(regex, correctionMap[key]);
  });

  // 자연스러운 문장 다듬기 (끝맺음 처리)
  if (!/[.!?]$/.test(correctedText)) {
    correctedText += ' 했단다.';
  }

  // 2) 내용 감정 분석 및 어르신 선호 이모티콘 부여
  const moodAnalysis = analyzeEmotionAndEmoji(correctedText);

  // 결과 화면 출력
  moodEmoji.innerText = moodAnalysis.emoji;
  moodTag.innerText = `#${moodAnalysis.tag}`;
  refinedText.innerText = correctedText;

  resultCard.style.display = 'block';
  resultCard.scrollIntoView({ behavior: 'smooth' });
});

// 감정 & 이모티콘 매핑 함수
function analyzeEmotionAndEmoji(text) {
  if (text.includes('친구') || text.includes('소풍') || text.includes('여행') || text.includes('웃') || text.includes('기쁨')) {
    return { emoji: '🌸🌻', tag: '화사하고 즐거운 추억' };
  } else if (text.includes('자식') || text.includes('월급') || text.includes('고생') || text.includes('키우')) {
    return { emoji: '❤️💖', tag: '사랑과 보람' };
  } else if (text.includes('고향') || text.includes('어릴') || text.includes('집') || text.includes('옛날')) {
    return { emoji: '🏡🌳', tag: '정겨운 옛 추억' };
  } else {
    return { emoji: '✨☕', tag: '따뜻한 인생 이야기' };
  }
}

// === 5. 데이터 저장 (자동 날짜 기록) 및 토글 보기 ===
saveBtn.addEventListener('click', () => {
  const now = new Date();
  
  // 회고록 객체 생성
  const newMemo = {
    id: Date.now(),
    date: now.toISOString().split('T')[0], // YYYY-MM-DD (자동 날짜)
    time: now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    topic: topics[currentTopicIndex],
    content: refinedText.innerText,
    emoji: moodEmoji.innerText,
    tag: moodTag.innerText
  };

  // LocalStorage 저장
  const history = JSON.parse(localStorage.getItem('memoirs') || '[]');
  history.unshift(newMemo);
  localStorage.setItem('memoirs', JSON.stringify(history));

  alert('엄마/아빠의 소중한 회고록이 안전하게 저장되었습니다! 💾');
  
  // 입력 폼 초기화 및 화면 리셋
  rawSpeechOutput.innerText = '';
  resultCard.style.display = 'none';
  finishBtn.style.display = 'none';

  renderHistory();
});

// 토글 버튼 이벤트
groupByDateBtn.addEventListener('click', () => {
  viewMode = 'date';
  groupByDateBtn.classList.add('active');
  groupByTopicBtn.classList.remove('active');
  renderHistory();
});

groupByTopicBtn.addEventListener('click', () => {
  viewMode = 'topic';
  groupByTopicBtn.classList.add('active');
  groupByDateBtn.classList.remove('active');
  renderHistory();
});

// 히스토리 목록 렌더링 함수 (날짜별 / 주제별 토글)
function renderHistory() {
  const history = JSON.parse(localStorage.getItem('memoirs') || '[]');
  historyList.innerHTML = '';

  if (history.length === 0) {
    historyList.innerHTML = '<p style="color:#94a3b8; text-align:center; padding:20px;">아직 저장된 회고록이 없습니다. 첫 이야기를 기록해 보세요!</p>';
    return;
  }

  if (viewMode === 'date') {
    // 📅 날짜별 그룹화
    const groupedByDate = {};
    history.forEach(item => {
      if (!groupedByDate[item.date]) groupedByDate[item.date] = [];
      groupedByDate[item.date].push(item);
    });

    Object.keys(groupedByDate).forEach(date => {
      const groupTitle = document.createElement('h4');
      groupTitle.className = 'group-title';
      groupTitle.innerText = `📅 ${date}`;
      historyList.appendChild(groupTitle);

      groupedByDate[date].forEach(item => {
        historyList.appendChild(createHistoryItemEl(item));
      });
    });

  } else {
    // 🏷️ 주제별 그룹화
    const groupedByTopic = {};
    history.forEach(item => {
      if (!groupedByTopic[item.topic]) groupedByTopic[item.topic] = [];
      groupedByTopic[item.topic].push(item);
    });

    Object.keys(groupedByTopic).forEach(topic => {
      const groupTitle = document.createElement('h4');
      groupTitle.className = 'group-title';
      groupTitle.innerText = `🏷️ ${topic}`;
      historyList.appendChild(groupTitle);

      groupedByTopic[topic].forEach(item => {
        historyList.appendChild(createHistoryItemEl(item));
      });
    });
  }
}

// 히스토리 카드의 HTML 요소 생성
function createHistoryItemEl(item) {
  const div = document.createElement('div');
  div.className = 'history-item';
  div.innerHTML = `
    <div class="history-item-header">
      <span>${item.emoji} ${item.tag}</span>
      <span>${item.date} (${item.time})</span>
    </div>
    <div class="history-item-body">
      ${item.content}
    </div>
  `;
  return div;
}

// 페이지 로드시 목록 출력
window.addEventListener('DOMContentLoaded', () => {
  renderHistory();
});