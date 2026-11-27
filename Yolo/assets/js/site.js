document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  // 網頁顯示時替 Python 註解上色；複製時仍讀取沒有 HTML 標籤的文字。
  const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const highlightComment = (line) => {
    let quote = '';
    let escaped = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (escaped) { escaped = false; continue; }
      if (char === '\\' && quote) { escaped = true; continue; }
      if (quote) {
        if (char === quote) quote = '';
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '#') {
        return `${escapeHtml(line.slice(0, index))}<span class="python-comment">${escapeHtml(line.slice(index))}</span>`;
      }
    }
    return escapeHtml(line);
  };
  document.querySelectorAll('.code-block').forEach((block) => {
    if (!block.querySelector('.code-head span')?.textContent.trim().startsWith('PYTHON /')) return;
    const code = block.querySelector('pre code');
    if (code) code.innerHTML = code.textContent.split('\n').map(highlightComment).join('\n');
  });

  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('.code-block').forEach((block) => {
    const code = block.querySelector('code');
    const button = block.querySelector('.copy-button');
    if (!code || !button) return;
    button.addEventListener('click', async () => {
      try {
        const value = code.textContent.trim();
        let copied = false;
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(value);
            copied = true;
          } catch { /* 本機頁面可能無法使用 Clipboard API，改試傳統複製。 */ }
        }
        if (!copied) {
          const field = document.createElement('textarea');
          field.value = value;
          field.style.position = 'fixed';
          field.style.opacity = '0';
          document.body.appendChild(field);
          field.select();
          copied = document.execCommand('copy');
          field.remove();
        }
        if (!copied) throw new Error('copy unavailable');
        button.textContent = '已複製';
        window.setTimeout(() => { button.textContent = '複製程式碼'; }, 1800);
      } catch {
        button.textContent = '請手動選取';
        window.setTimeout(() => { button.textContent = '複製程式碼'; }, 1800);
      }
    });
  });

  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    reveals.forEach((element) => observer.observe(element));
  } else {
    reveals.forEach((element) => element.classList.add('visible'));
  }

  const exerciseCards = [...document.querySelectorAll('.exercise-card')];
  const progressText = document.querySelector('[data-progress-text]');
  const progressFill = document.querySelector('[data-progress-fill]');
  const progressMeter = document.querySelector('.progress-meter');
  const progressKey = 'yolo-lab-exercises-v1';
  let done = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) || '[]');
    if (Array.isArray(saved)) done = new Set(saved);
  } catch { /* 私密模式或損壞的紀錄仍可繼續練習。 */ }

  function updateProgress() {
    if (!exerciseCards.length) return;
    const completed = exerciseCards.filter((card) => done.has(card.dataset.exercise)).length;
    if (progressText) progressText.textContent = `${completed} / ${exerciseCards.length} 已完成`;
    if (progressFill) progressFill.style.width = `${completed / exerciseCards.length * 100}%`;
    if (progressMeter) progressMeter.setAttribute('aria-valuenow', String(completed));
  }

  exerciseCards.forEach((card) => {
    const id = card.dataset.exercise;
    const checkbox = card.querySelector('input[type="checkbox"]');
    if (!id || !checkbox) return;
    checkbox.checked = done.has(id);
    card.classList.toggle('is-done', checkbox.checked);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) done.add(id);
      else done.delete(id);
      card.classList.toggle('is-done', checkbox.checked);
      try { localStorage.setItem(progressKey, JSON.stringify([...done])); } catch { /* 保留本次頁面狀態。 */ }
      updateProgress();
    });
  });
  updateProgress();

  document.querySelectorAll('.filter-button').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.filter-button').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      const level = button.dataset.filter;
      exerciseCards.forEach((card) => { card.hidden = level !== 'all' && card.dataset.level !== level; });
    });
  });
});
