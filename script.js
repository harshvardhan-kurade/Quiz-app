// DOM element selectors
const configContainer = document.querySelector(".config-container");
const quizContainer = document.querySelector(".quiz-container");
const answerOptions = quizContainer.querySelector(".answer-options");
const nextQuestionBtn = quizContainer.querySelector(".next-question-btn");
const questionStatus = quizContainer.querySelector(".question-status");
const timerDisplay = quizContainer.querySelector(".timer-duration");
const resultContainer = document.querySelector(".result-container");
// Quiz state variables
const QUIZ_TIME_LIMIT = 15;
let currentTime = QUIZ_TIME_LIMIT;
let timer = null;
let quizCategory = "programming";
let numberOfQuestions = 10;
let currentQuestion = null;
const questionsIndexHistory = [];
let correctAnswersCount = 0;
let disableSelection = false;
// Track user's answers for review
const answeredQuestions = [];
// (showQuizResult implementation added later)
// Clear and reset the timer
const resetTimer = () => {
  clearInterval(timer);
  currentTime = QUIZ_TIME_LIMIT;
  timerDisplay.textContent = `${currentTime}s`;
};
// Initialize and start the timer for the current question
const startTimer = () => {
  timer = setInterval(() => {
    currentTime--;
    timerDisplay.textContent = `${currentTime}s`;
    if (currentTime <= 0) {
      clearInterval(timer);
      disableSelection = true;
      nextQuestionBtn.style.visibility = "visible";
      quizContainer.querySelector(".quiz-timer").style.background = "#c31402";
      highlightCorrectAnswer();
      // Disable all answer options after one option is selected
      answerOptions.querySelectorAll(".answer-option").forEach((option) => (option.style.pointerEvents = "none"));
      // record unanswered question for review
      if (currentQuestion) answeredQuestions.push({ question: currentQuestion, selected: null });
    }
  }, 1000);
};
// Fetch a random question from based on the selected category
const getRandomQuestion = () => {
  const categoryQuestions = questions.find((cat) => cat.category.toLowerCase() === quizCategory.toLowerCase())?.questions || [];
  // Show the results if all questions have been used
  if (questionsIndexHistory.length >= Math.min(numberOfQuestions, categoryQuestions.length)) {
    return showQuizResult();
  }
  // Filter out already asked questions and choose a random one
  const availableQuestions = categoryQuestions.filter((_, index) => !questionsIndexHistory.includes(index));
  const randomQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
  questionsIndexHistory.push(categoryQuestions.indexOf(randomQuestion));
  return randomQuestion;
};
// Highlight the correct answer option and add icon
const highlightCorrectAnswer = () => {
  const correctOption = answerOptions.querySelectorAll(".answer-option")[currentQuestion.correctAnswer];
  correctOption.classList.add("correct");
  const iconHTML = `<span class="material-symbols-rounded"> check_circle </span>`;
  correctOption.insertAdjacentHTML("beforeend", iconHTML);
};
// Handle the user's answer selection
const handleAnswer = (option, answerIndex) => {
  if (disableSelection) return;
  clearInterval(timer);
  disableSelection = true;
  const isCorrect = currentQuestion.correctAnswer === answerIndex;
  option.classList.add(isCorrect ? "correct" : "incorrect");
  if (!isCorrect) highlightCorrectAnswer(); else correctAnswersCount++;
  // Insert icon based on correctness
  const iconHTML = `<span class="material-symbols-rounded"> ${isCorrect ? "check_circle" : "cancel"} </span>`;
  option.insertAdjacentHTML("beforeend", iconHTML);
  // Disable all answer options after one option is selected
  answerOptions.querySelectorAll(".answer-option").forEach((opt) => (opt.style.pointerEvents = "none"));
  // record answered question for review
  answeredQuestions.push({ question: currentQuestion, selected: answerIndex });
  nextQuestionBtn.style.visibility = "visible";
};
// Render the current question and its options in the quiz
const renderQuestion = () => {
  currentQuestion = getRandomQuestion();
  if (!currentQuestion) return;
  disableSelection = false;
  resetTimer();
  startTimer();
  // Update the UI
  nextQuestionBtn.style.visibility = "hidden";
  quizContainer.querySelector(".quiz-timer").style.background = "#32313C";
  quizContainer.querySelector(".question-text").textContent = currentQuestion.question;
  questionStatus.innerHTML = `<b>${questionsIndexHistory.length}</b> of <b>${numberOfQuestions}</b> Questions`;
  answerOptions.innerHTML = "";
  // Create option <li> elements, append them, and add click event listeners
  currentQuestion.options.forEach((option, index) => {
    const li = document.createElement("li");
    li.classList.add("answer-option");
    li.textContent = option;
    answerOptions.append(li);
    li.addEventListener("click", () => handleAnswer(li, index));
  });
};
// Start the quiz and render the random question
const startQuiz = () => {
  document.querySelector(".config-popup").classList.remove("active");
  document.querySelector(".quiz-popup").classList.add("active");
  // Update the quiz category and number of questions
  quizCategory = configContainer.querySelector(".category-option.active").textContent;
  numberOfQuestions = parseInt(configContainer.querySelector(".question-option.active").textContent);
  // reset answered questions and scores
  answeredQuestions.length = 0;
  correctAnswersCount = 0;
  questionsIndexHistory.length = 0;
  renderQuestion();
};
// Highlight the selected option on click - category or no. of question
configContainer.querySelectorAll(".category-option, .question-option").forEach((option) => {
  option.addEventListener("click", () => {
    option.parentNode.querySelector(".active").classList.remove("active");
    option.classList.add("active");
  });
});
// Reset the quiz and return to the configuration container
const resetQuiz = () => {
  resetTimer();
  correctAnswersCount = 0;
  questionsIndexHistory.length = 0;
  document.querySelector(".config-popup").classList.add("active");
  document.querySelector(".result-popup").classList.remove("active");
};
// Event listeners
nextQuestionBtn.addEventListener("click", renderQuestion);
resultContainer.querySelector(".try-again-btn").addEventListener("click", resetQuiz);
configContainer.querySelector(".start-quiz-btn").addEventListener("click", startQuiz);

// Theme toggle and persistence
const themeToggle = document.querySelector('.theme-toggle');
const applyTheme = (theme) => {
  if (theme === 'dark') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
  localStorage.setItem('quiz_theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
};
themeToggle.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  applyTheme(isDark ? 'dark' : 'light');
});
// Initialize theme
applyTheme(localStorage.getItem('quiz_theme') || 'light');

// High score handling and review UI
const reviewPopup = document.querySelector('.review-popup');
const reviewList = document.querySelector('.review-list');
const reviewBtn = document.querySelector('.review-answers-btn');
const closeReviewBtn = document.querySelector('.close-review-btn');

function showQuizResult(){
  clearInterval(timer);
  document.querySelector('.quiz-popup').classList.remove('active');
  document.querySelector('.result-popup').classList.add('active');
  const resultText = `You answered <b>${correctAnswersCount}</b> out of <b>${numberOfQuestions}</b> questions correctly. Great effort!`;
  resultContainer.querySelector('.result-message').innerHTML = resultText;
  // compute and store high score per category+count
  const hsKey = `quiz_highscore_${quizCategory}_${numberOfQuestions}`;
  const prev = parseInt(localStorage.getItem(hsKey) || '0', 10);
  if (correctAnswersCount > prev) {
    localStorage.setItem(hsKey, correctAnswersCount);
  }
  const high = Math.max(prev, correctAnswersCount);
  resultContainer.querySelector('.highscore-message').innerHTML = `High score: <b>${high}</b>`;
}

// Show review popup
function renderReview(){
  reviewList.innerHTML = '';
  answeredQuestions.forEach((item, idx) => {
    const q = item.question;
    const wrapper = document.createElement('div');
    wrapper.className = 'review-item';
    const qEl = document.createElement('div'); qEl.className='question'; qEl.textContent = `${idx+1}. ${q.question}`;
    wrapper.appendChild(qEl);
    q.options.forEach((opt, i)=>{
      const a = document.createElement('div'); a.className='answer';
      a.textContent = opt;
      if(i===q.correctAnswer) a.style.fontWeight='700';
      if(item.selected===i) a.style.textDecoration='underline';
      wrapper.appendChild(a);
    });
    reviewList.appendChild(wrapper);
  });
  document.querySelector('.result-popup').classList.remove('active');
  reviewPopup.classList.add('active');
}

reviewBtn.addEventListener('click', renderReview);
closeReviewBtn.addEventListener('click', ()=>{
  reviewPopup.classList.remove('active');
  document.querySelector('.result-popup').classList.add('active');
});

// expose showQuizResult to replace earlier declaration
window.showQuizResult = showQuizResult;