(function () {
  const root = document.querySelector('#game');
  const lettersElm = document.querySelector('[data-role="letters"]');
  const messageElm = document.querySelector('[data-role="message"]');
  const nextButton = document.querySelector('[data-role="next"]');
  const captureInput = document.querySelector('[data-role="capture"]');
  const lengthSelect = document.querySelector('[data-role="length"]');
  const casingSelect = document.querySelector('[data-role="casing"]');
  const ignoreCaseCheckbox = document.querySelector('[data-role="ignore-case"]');

  if (!root || !lettersElm || !messageElm || !nextButton || !captureInput) {
    console.error('Unable to initialise the game UI.');
    return;
  }

  const state = {
    word: '',
    index: 0,
    status: 'loading',
    maxLength: parseInt(lengthSelect ? lengthSelect.value : '4', 10) || 4,
    ignoreCase: ignoreCaseCheckbox ? ignoreCaseCheckbox.checked : true,
    casing: casingSelect ? casingSelect.value : 'lower',
    loading: false,
    autoTimer: null,
    feedbackTimer: null,
  };

  function setGameState(nextState) {
    state.status = nextState;
    root.dataset.state = nextState;
    if (nextState !== 'loading') {
      root.removeAttribute('aria-busy');
    } else {
      root.setAttribute('aria-busy', 'true');
    }
  }

  function setMessage(message) {
    messageElm.textContent = message;
  }

  function formatWord(word) {
    switch (state.casing) {
      case 'upper':
        return word.toUpperCase();
      case 'start': {
        if (!word) return word;
        const lower = word.toLowerCase();
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      }
      case 'lower':
      default:
        return word.toLowerCase();
    }
  }

  function clearAutoAdvance() {
    if (state.autoTimer !== null) {
      clearTimeout(state.autoTimer);
      state.autoTimer = null;
    }
  }

  function clearFeedback() {
    if (state.feedbackTimer !== null) {
      clearTimeout(state.feedbackTimer);
      state.feedbackTimer = null;
    }
    root.removeAttribute('data-feedback');
  }

  function renderWord() {
    lettersElm.innerHTML = '';

    if (!state.word) {
      return;
    }

    const displayWord = formatWord(state.word);

    for (let index = 0; index < displayWord.length; index += 1) {
      const span = document.createElement('span');
      span.textContent = displayWord[index];

      if (state.status === 'complete') {
        span.dataset.status = 'celebrate';
      } else if (index < state.index) {
        span.dataset.status = 'complete';
      } else if (index === state.index && state.status === 'spelling') {
        span.dataset.status = 'current';
      } else {
        span.dataset.status = 'pending';
      }

      lettersElm.appendChild(span);
    }
  }

  async function fetchNextWord() {
    if (state.loading) return;

    clearAutoAdvance();
    clearFeedback();

    state.loading = true;
    setGameState('loading');
    setMessage('Loading word…');
    state.word = '';
    state.index = 0;
    renderWord();

    const params = new URLSearchParams({
      minLength: '3',
      maxLength: String(Math.max(3, state.maxLength)),
    });

    try {
      const response = await fetch(`api/next-word.php?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
        },
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (err) {
        payload = null;
      }

      if (!response.ok || !payload || typeof payload.word !== 'string') {
        const message = payload && payload.error ? payload.error : 'Unable to load a new word.';
        throw new Error(message);
      }

      state.word = payload.word.toLowerCase();
      state.index = 0;
      setGameState('spelling');
      renderWord();
      setMessage('Start typing the highlighted letter.');
      focusCapture();
    } catch (error) {
      console.error(error);
      setGameState('error');
      setMessage(error instanceof Error ? error.message : 'An unexpected error occurred.');
    } finally {
      state.loading = false;
    }
  }

  function focusCapture() {
    if (document.activeElement !== captureInput) {
      captureInput.focus({ preventScroll: true });
    }
  }

  function expectedLetter() {
    if (!state.word) return '';
    return state.word[state.index] || '';
  }

  function describeLetter(letter) {
    const formatted = formatWord(letter);
    if (formatted.length === 0) return '';
    if (formatted.length === 1) {
      return `“${formatted}”`;
    }
    return formatted;
  }

  function onLetterRight() {
    state.index += 1;
    renderWord();

    if (state.index >= state.word.length) {
      onWordComplete();
      return;
    }

    const next = expectedLetter();
    if (next) {
      setMessage(`Great! Now type ${describeLetter(next)}.`);
    } else {
      setMessage('Keep going!');
    }
  }

  function onWordComplete() {
    setGameState('complete');
    renderWord();
    setMessage('Great job! Press space, Enter, or tap Next for another word.');
    state.autoTimer = window.setTimeout(() => {
      state.autoTimer = null;
      fetchNextWord();
    }, 1800);
  }

  function flashWrong(expected) {
    root.dataset.feedback = 'wrong';
    clearFeedback();
    state.feedbackTimer = window.setTimeout(() => {
      root.removeAttribute('data-feedback');
      state.feedbackTimer = null;
    }, 350);

    if (expected) {
      setMessage(`Oops! Try ${describeLetter(expected)} next.`);
    } else {
      setMessage('Whoops! Give that another try.');
    }
  }

  function handleCharacterInput(rawKey) {
    if (state.status !== 'spelling' || !state.word) {
      return;
    }

    const key = state.ignoreCase ? rawKey.toLowerCase() : rawKey;
    const expected = state.ignoreCase ? expectedLetter().toLowerCase() : expectedLetter();

    if (!expected) {
      return;
    }

    if (key === expected) {
      onLetterRight();
    } else {
      flashWrong(expectedLetter());
    }
  }

  function handleBackspace() {
    if (state.status !== 'spelling') return;
    if (state.index === 0) return;

    state.index -= 1;
    renderWord();
    setMessage('Let’s try that letter again.');
  }

  function handleKeyDown(event) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      handleBackspace();
      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      if (state.status === 'complete' || state.status === 'error') {
        event.preventDefault();
        fetchNextWord();
      }
      return;
    }

    if (event.key.length !== 1) {
      return;
    }

    const char = event.key;
    if (!/^[a-zA-Z]$/.test(char)) {
      return;
    }

    event.preventDefault();
    handleCharacterInput(char);
  }

  function handleTextInput(event) {
    const value = event.target.value;
    if (!value) return;

    for (const char of value) {
      if (/^[a-zA-Z]$/.test(char)) {
        handleCharacterInput(char);
      }
    }

    event.target.value = '';
  }

  function bindUi() {
    document.addEventListener('keydown', handleKeyDown);
    captureInput.addEventListener('keydown', handleKeyDown);
    captureInput.addEventListener('input', handleTextInput);

    root.addEventListener('pointerdown', () => {
      focusCapture();
      clearAutoAdvance();
    });

    nextButton.addEventListener('click', () => {
      fetchNextWord();
    });

    if (lengthSelect) {
      lengthSelect.addEventListener('change', () => {
        const parsed = parseInt(lengthSelect.value, 10);
        if (!Number.isNaN(parsed)) {
          state.maxLength = Math.max(3, parsed);
          fetchNextWord();
        }
      });
    }

    if (casingSelect) {
      casingSelect.addEventListener('change', () => {
        state.casing = casingSelect.value;
        renderWord();
      });
    }

    if (ignoreCaseCheckbox) {
      ignoreCaseCheckbox.addEventListener('change', () => {
        state.ignoreCase = Boolean(ignoreCaseCheckbox.checked);
        setMessage(state.ignoreCase ? 'You can type letters in any casing.' : 'Match the displayed casing exactly.');
      });
    }

    window.addEventListener('focus', focusCapture);
  }

  bindUi();
  fetchNextWord();
})();
