document.addEventListener('DOMContentLoaded', () => {

  /* ===== Helpers ===== */
  function attachRipple(selector) {
    document.querySelectorAll(selector).forEach(btn => {
      btn.addEventListener('click', function (e) {
        this.classList.remove('ripple-active');
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        this.style.setProperty('--ripple-left', `${x - 10}px`);
        this.style.setProperty('--ripple-top', `${y - 10}px`);
        void this.offsetWidth; // force reflow
        this.classList.add('ripple-active');
      });
    });
  }

  function showBadge(el, text, success = true) {
    if (!el) return;
    el.textContent = text;
    el.style.background = success ? '#e6fff0' : '#ffecec';
    el.style.borderColor = success ? '#0f9d58' : '#d93025';
    el.style.color = success ? '#0f9d58' : '#d93025';
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 4000);
  }

  /* ===== Back to Top ===== */
  const btt = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    if (btt) btt.style.display = (window.scrollY > 200) ? 'block' : 'none';
  });
  if (btt) btt.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  /* ===== Frosted Header ===== */
  const header = document.querySelector('.main-header');
  const frostHandler = () => {
    if (!header) return;
    header.classList.toggle('frosted', window.scrollY > 10);
  };
  window.addEventListener('scroll', frostHandler);
  frostHandler();

  /* ===== Lightbox (Gallery) ===== */
  const lightbox = document.createElement('div');
  lightbox.id = 'lightbox';
  document.body.appendChild(lightbox);
  document.querySelectorAll('.gallery-item img').forEach(image => {
    image.addEventListener('click', () => {
      lightbox.classList.add('active');
      lightbox.innerHTML = '';
      const img = document.createElement('img');
      img.src = image.src;
      img.alt = image.alt;
      lightbox.appendChild(img);
    });
  });
  lightbox.addEventListener('click', () => lightbox.classList.remove('active'));

  /* ===== Scroll-in Animation ===== */
  const scrollObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.scroll-animate').forEach(el => scrollObserver.observe(el));

  /* ===== Left Progress Bar (contact page) ===== */
  const progressBar = document.getElementById('progressBar');
  if (progressBar) {
    const updateProgressBar = () => {
      const totalHeight = document.body.scrollHeight - window.innerHeight;
      progressBar.style.height = totalHeight > 0 ? (window.scrollY / totalHeight * 100) + '%' : '0%';
    };
    window.addEventListener('scroll', updateProgressBar);
    updateProgressBar();
  }

  /* ===== Theme Switcher (contact page) ===== */
  document.querySelectorAll('#themeSwitcher button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.body.className = btn.dataset.theme;
    });
  });

  /* ===== EmailJS Helper ===== */
  async function sendEmailJS(templateId, params) {
    if (!window.emailjs) throw new Error('EmailJS not loaded');
    return emailjs.send('YOUR_SERVICE_ID', templateId, params); // <-- Replace YOUR_SERVICE_ID
  }

  /* ===== CONTACT: Quote Form ===== */
  const quoteForm = document.getElementById('quoteForm');
  const submitBadge = document.getElementById('submitBadge');
  const fieldsMap = {
    name:    document.getElementById('name'),
    phone:   document.getElementById('phone'),
    email:   document.getElementById('email'),
    service: document.getElementById('service'),
    message: document.getElementById('message'),
  };

  // Floating label support for <select>
  const serviceSelect = fieldsMap.service;
  if (serviceSelect) {
    const sync = () => serviceSelect.setAttribute('value', serviceSelect.value || '');
    sync();
    serviceSelect.addEventListener('change', sync);
  }

  // Progress step dots
  const steps = ['s1','s2','s3','s4','s5'].map(id => document.getElementById(id));
  function updateSteps() {
    const filled = Object.values(fieldsMap).filter(f => f && f.value.trim()).length;
    steps.forEach((step, idx) => {
      if (!step) return;
      step.classList.toggle('active', idx < filled);
    });
  }
  Object.values(fieldsMap).forEach(field => {
    if (!field) return;
    field.addEventListener('input', updateSteps);
    if (field.tagName === 'SELECT') field.addEventListener('change', updateSteps);
  });
  updateSteps();

  attachRipple('.submit-btn');

  if (quoteForm) {
    quoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;
      Object.values(fieldsMap).forEach(el => {
        if (!el) return;
        if (!el.value.trim()) { el.classList.add('error'); valid = false; }
        else el.classList.remove('error');
      });
      if (!valid) { showBadge(submitBadge, 'Please fill in all required fields.', false); return; }

      const params = {
        name: fieldsMap.name.value,
        phone: fieldsMap.phone.value,
        email: fieldsMap.email.value,
        service: fieldsMap.service.value,
        message: fieldsMap.message.value
      };
      try {
        await sendEmailJS('YOUR_QUOTE_TEMPLATE_ID', params);
        quoteForm.reset();
        serviceSelect && serviceSelect.setAttribute('value', '');
        updateSteps();
        showBadge(submitBadge, 'Message sent! We will contact you shortly. ✅', true);
      } catch (err) {
        console.error(err);
        showBadge(submitBadge, 'Error sending message. Please try again.', false);
      }
    });
  }

  /* ===== Voice Input ===== */
  const voiceBtn = document.getElementById('voiceBtn');
  const messageField = fieldsMap.message;
  if (voiceBtn && messageField && 'webkitSpeechRecognition' in window) {
    const recognition = new webkitSpeechRecognition();
    recognition.lang = 'en-US';
    voiceBtn.addEventListener('click', () => {
      recognition.start();
      voiceBtn.textContent = '🎤 Listening...';
    });
    recognition.onresult = (event) => {
      messageField.value += event.results[0][0].transcript + ' ';
      updateSteps();
      voiceBtn.textContent = '🎤 Speak';
    };
    recognition.onerror = () => { voiceBtn.textContent = '🎤 Speak'; };
  }

  /* ===== AI Auto-Fill Message ===== */
  const aiBtn = document.getElementById('aiFill');
  if (aiBtn && messageField) {
    aiBtn.addEventListener('click', () => {
      const svc = serviceSelect?.value || 'your services';
      messageField.value =
        `Hello, I would like assistance with my project.\n` +
        `The service I need is related to ${svc}.\n` +
        `Please contact me with a quotation and available schedule.\n` +
        `Thank you.`;
      updateSteps();
    });
  }

  /* ===== CONTACT: Suggestion Form ===== */
  const suggestForm = document.getElementById('suggestForm');
  const suggBadge = document.getElementById('suggBadge');
  if (suggestForm) {
    suggestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sn = document.getElementById('suggName');
      const se = document.getElementById('suggEmail');
      const sm = document.getElementById('suggMessage');
      let ok = true;
      [sn, se, sm].forEach(f => {
        if (!f.value.trim()) { f.classList.add('error'); ok = false; }
        else f.classList.remove('error');
      });
      if (!ok) { showBadge(suggBadge, 'Please fill all fields.', false); return; }
      try {
        await sendEmailJS('YOUR_SUGGEST_TEMPLATE_ID', {
          sugg_name: sn.value, sugg_email: se.value, sugg_message: sm.value
        });
        suggestForm.reset();
        showBadge(suggBadge, 'Thanks! Your suggestion was sent. ✅', true);
      } catch (err) {
        console.error(err);
        showBadge(suggBadge, 'Error sending suggestion.', false);
      }
    });
  }

  /* ===== REVIEWS PAGE ===== */
  const reviewsApp = document.getElementById('reviewsApp');
  if (reviewsApp) {
    let allReviews = [
      { id: 1, name: "Lebohang M.", rating: 5, text: "Professional service and fast turnaround. Highly recommend!", date: "2026-02-10" },
      { id: 2, name: "Thando K.",   rating: 5, text: "DB board upgrade and safety checks done perfectly. Great team.", date: "2026-01-29" },
      { id: 3, name: "Neo P.",      rating: 4, text: "Excellent communication and solid welding workmanship.", date: "2026-01-12" },
      { id: 4, name: "Naledi S.",   rating: 5, text: "Quick response, neat job, and fair pricing. 10/10!", date: "2025-12-22" },
      { id: 5, name: "Tshepo R.",   rating: 4, text: "They fixed recurring electrical faults at our shop. Very happy.", date: "2025-11-03" },
      { id: 6, name: "Ayanda N.",   rating: 5, text: "Security system installed flawlessly. Highly satisfied.", date: "2025-10-14" },
    ];
    let minRating = 0, sortMode = 'newest', searchText = '';
    const pageSize = 6;
    let renderedCount = 0;

    const avgRatingEl  = document.getElementById('avgRating');
    const avgStarsEl   = document.getElementById('avgStars');
    const totalCountEl = document.getElementById('totalCount');
    const bars = { 5: document.getElementById('bar5'), 4: document.getElementById('bar4'), 3: document.getElementById('bar3'), 2: document.getElementById('bar2'), 1: document.getElementById('bar1') };
    const chips      = document.querySelectorAll('.chip');
    const searchEl   = document.getElementById('reviewSearch');
    const sortEl     = document.getElementById('reviewSort');
    const listEl     = document.getElementById('reviewsList');
    const loadMoreBtn = document.getElementById('loadMoreReviews');

    function starsStr(n) { return '★'.repeat(n) + '☆'.repeat(5 - n); }
    function niceDate(d) {
      try { return new Date(d).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }); }
      catch { return d; }
    }
    function escapeHtml(str) {
      return (str || '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[s]));
    }

    function applyFilters() {
      let arr = [...allReviews];
      if (minRating > 0) arr = arr.filter(r => r.rating >= minRating);
      if (searchText) {
        const s = searchText.toLowerCase();
        arr = arr.filter(r => r.text.toLowerCase().includes(s) || r.name.toLowerCase().includes(s));
      }
      if (sortMode === 'newest')  arr.sort((a,b) => new Date(b.date) - new Date(a.date));
      if (sortMode === 'highest') arr.sort((a,b) => b.rating - a.rating || new Date(b.date) - new Date(a.date));
      if (sortMode === 'lowest')  arr.sort((a,b) => a.rating - b.rating || new Date(b.date) - new Date(a.date));
      return arr;
    }

    function renderSummary(arr) {
      const count = arr.length;
      const avg = count ? arr.reduce((s,r) => s + r.rating, 0) / count : 0;
      if (avgRatingEl)  avgRatingEl.textContent = avg.toFixed(1);
      if (avgStarsEl)   avgStarsEl.textContent  = starsStr(Math.round(avg));
      if (totalCountEl) totalCountEl.textContent = `${count} review${count === 1 ? '' : 's'}`;
      const totals = {1:0,2:0,3:0,4:0,5:0};
      arr.forEach(r => totals[r.rating]++);
      Object.keys(bars).forEach(k => {
        const pct = count ? Math.round((totals[k] / count) * 100) : 0;
        if (bars[k]) bars[k].style.width = pct + '%';
      });
    }

    function renderList(arr, reset = false) {
      if (reset) { listEl.innerHTML = ''; renderedCount = 0; }
      const slice = arr.slice(renderedCount, renderedCount + pageSize);
      slice.forEach(r => {
        const initials = (r.name || '?').trim().charAt(0).toUpperCase();
        const card = document.createElement('div');
        card.className = 'review-card scroll-animate';
        card.innerHTML = `
          <div class="review-top">
            <div class="avatar">${initials}</div>
            <div>
              <h4 style="margin:0;">${escapeHtml(r.name)}</h4>
              <div class="review-meta">${niceDate(r.date)}</div>
            </div>
          </div>
          <div class="review-stars">${starsStr(r.rating)}</div>
          <p class="review-text">${escapeHtml(r.text)}</p>
        `;
        listEl.appendChild(card);
        // Trigger scroll animation for dynamically added cards
        setTimeout(() => scrollObserver.observe(card), 50);
      });
      renderedCount += slice.length;
      if (loadMoreBtn) loadMoreBtn.style.display = (renderedCount < arr.length) ? 'inline-block' : 'none';
    }

    function rerender() {
      const arr = applyFilters();
      renderSummary(arr);
      renderList(arr, true);
    }

    chips.forEach(ch => ch.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      ch.classList.add('active');
      minRating = parseInt(ch.dataset.min, 10) || 0;
      rerender();
    }));
    if (searchEl) searchEl.addEventListener('input', () => { searchText = searchEl.value.trim(); rerender(); });
    if (sortEl)   sortEl.addEventListener('change', () => { sortMode = sortEl.value; rerender(); });
    if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => renderList(applyFilters(), false));

    rerender();

    /* ===== Write Review Form ===== */
    const reviewForm    = document.getElementById('reviewForm');
    const reviewBadge   = document.getElementById('reviewBadge');
    const ratingHidden  = document.getElementById('reviewRating');
    const starButtons   = document.querySelectorAll('.star-input .star');
    const reviewName    = document.getElementById('reviewName');
    const reviewEmail   = document.getElementById('reviewEmail');
    const reviewMessage = document.getElementById('reviewMessage');
    const honeypot      = document.getElementById('company');
    const charCurrent   = document.getElementById('charCurrent');

    if (reviewMessage && charCurrent) {
      reviewMessage.addEventListener('input', () => {
        if (reviewMessage.value.length > 500) reviewMessage.value = reviewMessage.value.slice(0, 500);
        charCurrent.textContent = reviewMessage.value.length;
      });
    }

    function setStars(n) {
      if (ratingHidden) ratingHidden.value = n;
      starButtons.forEach((b, idx) => b.classList.toggle('active', idx < n));
    }
    starButtons.forEach(btn => {
      btn.addEventListener('click', () => setStars(parseInt(btn.dataset.value, 10)));
    });

    attachRipple('.review-submit');

    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (honeypot && honeypot.value) return; // spam bot
        let ok = true;
        const rating = parseInt(ratingHidden?.value, 10) || 0;
        if (!reviewName.value.trim()) { reviewName.classList.add('error'); ok = false; } else reviewName.classList.remove('error');
        if (!reviewMessage.value.trim() || reviewMessage.value.trim().length < 10) { reviewMessage.classList.add('error'); ok = false; } else reviewMessage.classList.remove('error');
        if (rating < 1 || rating > 5) ok = false;

        if (!ok) { showBadge(reviewBadge, 'Please select stars and fill required fields.', false); return; }

        const newReview = {
          id: Date.now(),
          name: reviewName.value.trim(),
          rating,
          text: reviewMessage.value.trim(),
          date: new Date().toISOString().slice(0,10)
        };
        allReviews.unshift(newReview);
        sortMode = 'newest';
        if (sortEl) sortEl.value = 'newest';
        rerender();
        reviewForm.reset();
        setStars(0);
        if (charCurrent) charCurrent.textContent = '0';

        try {
          if (window.emailjs) {
            await emailjs.send('YOUR_SERVICE_ID', 'YOUR_REVIEW_TEMPLATE_ID', {
              name:    newReview.name,
              email:   reviewEmail?.value || '',
              rating:  String(newReview.rating),
              message: newReview.text,
              date:    newReview.date
            });
          }
          showBadge(reviewBadge, 'Thank you! Your review was submitted. ✅', true);
        } catch (err) {
          console.error(err);
          showBadge(reviewBadge, 'Review saved, but email notification failed.', false);
        }
      });
    }
  }

});
