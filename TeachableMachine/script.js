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

const modelUrl = document.getElementById('hosted-url');
modelUrl?.addEventListener('input', () => {
  document.getElementById('prompt-url').textContent = modelUrl.value.trim() || '[貼上模型網址]';
});

async function copyPrompt(event) {
  const button = event.currentTarget;
  const prompt = document.getElementById(button.dataset.copy);
  const status = button.parentElement.querySelector('[role="status"]');
  if (prompt.id === 'hosted-prompt') {
    if (!modelUrl.reportValidity()) return;
    document.getElementById('prompt-url').textContent = modelUrl.value.trim();
  }
  const text = Array.from(prompt.querySelectorAll('p'), p => p.textContent.trim()).join('\n\n');
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = '已複製提示詞。';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(prompt);
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '已選取提示詞，請使用裝置的複製指令。';
  }
}

document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', copyPrompt));
