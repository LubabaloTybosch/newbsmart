/**
 * BSMART (Pty) Ltd — Core Interactive Script
 * Pure Vanilla JavaScript (ES6+), zero build step required for cPanel hosting.
 */
(function () {
  'use strict';

  /* 1. Sticky Header Scroll Elevation */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 2. Mobile Navigation Drawer Toggle */
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const mobileNav = document.querySelector('[data-mobile-nav]');
  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileNav.classList.remove('is-open');
    };

    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileNav.classList.toggle('is-open', !expanded);
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        closeMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (e) => {
      if (
        mobileNav.classList.contains('is-open') &&
        !mobileNav.contains(e.target) &&
        !menuToggle.contains(e.target)
      ) {
        closeMenu();
      }
    });
  }

  /* 3. Interactive Division Preview Tabs (Home Page) */
  const previewTabGroups = document.querySelectorAll('[data-division-tabs]');
  previewTabGroups.forEach((group) => {
    const buttons = group.querySelectorAll('[role="tab"]');
    const panels = group.querySelectorAll('[role="tabpanel"]');

    const activate = (targetId) => {
      buttons.forEach((btn) => {
        const isActive = btn.getAttribute('aria-controls') === targetId;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
      });

      panels.forEach((panel) => {
        const isActive = panel.id === targetId;
        panel.classList.toggle('is-active', isActive);
        if (isActive) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'hidden');
        }
      });
    };

    buttons.forEach((btn, index) => {
      btn.addEventListener('click', () => {
        activate(btn.getAttribute('aria-controls'));
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const next = buttons[(index + dir + buttons.length) % buttons.length];
          next.focus();
          activate(next.getAttribute('aria-controls'));
        }
      });
    });
  });

  /* 4. Division Directory Filter (Divisions Page) */
  const filterBar = document.querySelector('[data-division-filter]');
  if (filterBar) {
    const filterButtons = filterBar.querySelectorAll('[data-filter]');
    const divisionBlocks = document.querySelectorAll('[data-division-category]');

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const value = btn.getAttribute('data-filter');
        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        divisionBlocks.forEach((block) => {
          const match = value === 'all' || block.getAttribute('data-division-category') === value;
          block.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  /* 5. Testimonial Carousel Controls (Home Page) */
  const carousel = document.querySelector('[data-testimonial-carousel]');
  if (carousel) {
    const cards = Array.from(carousel.querySelectorAll('.testimonial-card'));
    const dots = Array.from(carousel.querySelectorAll('.carousel-dot'));
    const prevBtn = carousel.querySelector('[data-carousel-prev]');
    const nextBtn = carousel.querySelector('[data-carousel-next]');
    let current = 0;

    const renderSlide = (index) => {
      current = (index + cards.length) % cards.length;
      cards.forEach((card, i) => {
        card.classList.toggle('is-highlighted', i === current);
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === current);
        dot.setAttribute('aria-pressed', String(i === current));
      });
    };

    if (prevBtn) prevBtn.addEventListener('click', () => renderSlide(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => renderSlide(current + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => renderSlide(i)));
    renderSlide(0);
  }

  /* 6. Animated Performance Counters (Why Choose Us Page) */
  const counters = document.querySelectorAll('[data-count-to]');
  if (counters.length > 0) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const setFinalValue = (el) => {
      const target = el.getAttribute('data-count-to');
      const suffix = el.getAttribute('data-count-suffix') || '';
      const prefix = el.getAttribute('data-count-prefix') || '';
      el.textContent = prefix + target + suffix;
    };

    const animateCounter = (el) => {
      if (prefersReduced) {
        setFinalValue(el);
        return;
      }
      const target = parseFloat(el.getAttribute('data-count-to'));
      const suffix = el.getAttribute('data-count-suffix') || '';
      const prefix = el.getAttribute('data-count-prefix') || '';
      const duration = 950;
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(target * eased);
        el.textContent = prefix + value.toLocaleString() + suffix;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          setFinalValue(el);
        }
      };

      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.35 }
      );
      counters.forEach((el) => observer.observe(el));
    } else {
      counters.forEach(setFinalValue);
    }
  }

  /* 7. Image Load Fallback Safeguard */
  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      const label = img.getAttribute('alt') || 'BSMART Product';
      const fallback = document.createElement('div');
      fallback.className = 'img-fallback';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', label);
      const span = document.createElement('span');
      span.textContent = label;
      fallback.appendChild(span);
      img.replaceWith(fallback);
    });
  });

  /* 8. Dynamic Copyright Year */
  const yearEl = document.querySelector('[data-current-year]');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* 9. Contact Form Pre-Selection, CSRF Token & Validation */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const divisionSelect = document.getElementById('division');
    const csrfInput = document.getElementById('csrf_token');
    const alertBox = document.getElementById('formAlert');
    const submitBtn = document.getElementById('submitBtn');
    const defaultBtnLabel = submitBtn ? submitBtn.textContent : 'Send Inquiry';

    // Pre-select division from URL query parameter (?division=...)
    const params = new URLSearchParams(window.location.search);
    const requestedDivision = params.get('division');
    if (requestedDivision && divisionSelect) {
      const match = Array.from(divisionSelect.options).find(
        (opt) => opt.value.toLowerCase() === requestedDivision.toLowerCase()
      );
      if (match) {
        divisionSelect.value = match.value;
      }
    }

    // Fetch session-backed CSRF token when hosted on PHP (cPanel)
    const loadCsrfToken = async () => {
      if (!csrfInput) return;
      try {
        const res = await fetch('./csrf-token.php', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && typeof data.token === 'string') {
            csrfInput.value = data.token;
          }
        }
      } catch (_) {
        // Static preview hosts without PHP will fall back gracefully on submit.
      }
    };
    loadCsrfToken();

    const showAlert = (type, message) => {
      if (!alertBox) return;
      alertBox.className = 'form-alert is-visible form-alert--' + type;
      alertBox.textContent = message;
      alertBox.setAttribute('role', type === 'error' ? 'alert' : 'status');
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    const setFieldError = (fieldId, message) => {
      const input = document.getElementById(fieldId);
      const err = document.getElementById(fieldId + '-error');
      if (input) {
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
      }
      if (err) {
        err.textContent = message || '';
      }
    };

    const validateForm = () => {
      let valid = true;
      const nameVal = (document.getElementById('full_name')?.value || '').trim();
      const emailVal = (document.getElementById('email')?.value || '').trim();
      const phoneVal = (document.getElementById('phone')?.value || '').trim();
      const divisionVal = (divisionSelect?.value || '').trim();
      const messageVal = (document.getElementById('message')?.value || '').trim();

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      const phoneRegex = /^[+]?[0-9\s()-]{7,20}$/;

      if (nameVal.length < 2) {
        setFieldError('full_name', 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else {
        setFieldError('full_name', '');
      }

      if (!emailRegex.test(emailVal)) {
        setFieldError('email', 'Please enter a valid email address.');
        valid = false;
      } else {
        setFieldError('email', '');
      }

      if (phoneVal.length > 0 && !phoneRegex.test(phoneVal)) {
        setFieldError('phone', 'Please enter a valid phone number (digits, spaces, or + prefix).');
        valid = false;
      } else {
        setFieldError('phone', '');
      }

      if (!divisionVal) {
        setFieldError('division', 'Please choose a business division for your inquiry.');
        valid = false;
      } else {
        setFieldError('division', '');
      }

      if (messageVal.length < 10) {
        setFieldError('message', 'Please enter a message of at least 10 characters.');
        valid = false;
      } else {
        setFieldError('message', '');
      }

      return valid;
    };

    // Clear individual field errors as the user corrects them
    ['full_name', 'email', 'phone', 'division', 'message'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => setFieldError(id, ''));
        el.addEventListener('change', () => setFieldError(id, ''));
      }
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) {
        alertBox.className = 'form-alert';
        alertBox.textContent = '';
      }

      if (!validateForm()) {
        showAlert('error', 'Please review the highlighted fields before submitting.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        const formData = new FormData(contactForm);
        const res = await fetch(contactForm.getAttribute('action') || './send-mail.php', {
          method: 'POST',
          body: formData,
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          showAlert(
            'info',
            'Your inquiry passed validation. Because this preview server does not execute PHP, live email dispatch activates automatically once uploaded to cPanel hosting.'
          );
          return;
        }

        const data = await res.json();
        if (res.ok && data.success) {
          showAlert(
            'success',
            data.message || 'Thank you. Your inquiry has been received and our team will respond shortly.'
          );
          contactForm.reset();
          await loadCsrfToken();
        } else {
          showAlert(
            'error',
            data.message || 'Unable to send your message right now. Please try again or call +266 6206 6965.'
          );
        }
      } catch (_) {
        showAlert(
          'error',
          'A network error occurred while submitting the form. Please try again or email lucy@bsmart.co.ls.'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnLabel;
        }
      }
    });
  }
})();
