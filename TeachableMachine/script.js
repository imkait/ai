document.querySelectorAll('.quiz').forEach((quiz) => {
  const answer = quiz.dataset.answer;
  const feedback = quiz.querySelector('.quiz-feedback');
  quiz.querySelectorAll('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      quiz.querySelectorAll('[data-choice]').forEach((option) => {
        option.classList.remove('is-correct', 'is-incorrect');
        option.setAttribute('aria-pressed', String(option === button));
      });
      const correct = button.dataset.choice === answer;
      button.classList.add(correct ? 'is-correct' : 'is-incorrect');
      feedback.dataset.state = correct ? 'correct' : 'incorrect';
      feedback.textContent = correct
        ? (feedback.dataset.correct || '答對了！預測是模型對新照片做出的判斷。')
        : (feedback.dataset.incorrect || '再想想：蒐集照片和加上標籤都是訓練前的準備；模型看到新照片後，才會做出預測。');
    });
  });
});
