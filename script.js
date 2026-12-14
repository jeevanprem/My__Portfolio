/**
 * LUXURY EDITORIAL 3D PORTFOLIO - CORE ENGINE
 * Features:
 * - 180-Frame Hardware Accelerated Smooth Canvas Scrubbing
 * - LERP Physics for Buttery-Smooth Motion
 * - Interactive 3D Perspective Tilt on Mouse Movement
 * - Scroll-Triggered Staggered Reveals
 * - Interactive Skills Category Filtering
 * - Dynamic Glassmorphic Navigation & Mobile Drawer
 */

(() => {
  'use strict';

  // --- Configuration ---
  const TOTAL_FRAMES = 180;
  const FRAME_DIR = 'ezgif-2dbe19f5f2783d46-jpg';
  
  // --- DOM Elements ---
  const canvas = document.getElementById('animation-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const loader = document.getElementById('loader');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const navbar = document.getElementById('navbar');
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinks = document.getElementById('nav-links');
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('section[id]');
  const canvasCard = document.getElementById('canvas-card');
  const heroStage = document.getElementById('hero-canvas-stage');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const skillCards = document.querySelectorAll('.skill-category-card');
  const tiltCards = document.querySelectorAll('[data-tilt]');

  // --- State Variables ---
  const images = [];
  let loadedImagesCount = 0;
  let currentFrame = 0;
  let targetFrame = 0;
  let lastDrawnFrame = -1;
  let isInitialFrameDrawn = false;
  let isDraggingCanvas = false;
  let dragStartX = 0;
  let dragStartFrame = 0;

  // --- Frame Path Helper ---
  const getFramePath = (index) => {
    const frameNum = String(index + 1).padStart(3, '0');
    return `${FRAME_DIR}/ezgif-frame-${frameNum}.jpg`;
  };

  // --- Canvas High-DPI Resizing & Drawing ---
  const resizeCanvas = () => {
    if (!canvas) return;
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 380;
    const height = rect.height || 480;

    // Set internal resolution scaled by devicePixelRatio for razor-sharp rendering on Retina/4K
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const frameToDraw = lastDrawnFrame >= 0 ? lastDrawnFrame : 0;
    if (images[frameToDraw] && images[frameToDraw].complete && images[frameToDraw].naturalWidth > 0) {
      drawFrame(frameToDraw);
    }
  };

  const drawFrame = (frameIndex) => {
    const img = images[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    // Strict proportional aspect ratio scaling (cover mathematically without stretching/distortion)
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvasWidth / canvasHeight;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      // Canvas is wider than image aspect ratio -> fit width, crop height evenly
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / imgRatio;
      offsetX = 0;
      offsetY = (canvasHeight - drawHeight) / 2;
    } else {
      // Canvas is taller than image aspect ratio -> fit height, crop width evenly
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * imgRatio;
      offsetX = (canvasWidth - drawWidth) / 2;
      offsetY = 0;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    lastDrawnFrame = frameIndex;
  };

  // --- Scroll Tracking: Pinned Hero Track Scrubbing ---
  const updateScrollProgress = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const heroTrack = document.getElementById('hero-scroll-track') || document.getElementById('hero');
    
    if (heroTrack) {
      const trackTop = heroTrack.offsetTop;
      const trackHeight = heroTrack.offsetHeight;
      const viewportHeight = window.innerHeight;
      const scrubDistance = Math.max(1, trackHeight - viewportHeight);

      // Relative scroll within the pinned hero track (0.0 to 1.0)
      const relativeScroll = scrollY - trackTop;
      const progress = Math.max(0, Math.min(1, relativeScroll / scrubDistance));
      
      if (!isDraggingCanvas) {
        targetFrame = progress * (TOTAL_FRAMES - 1);
      }
    }

    // Dynamic Navbar Background
    if (scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Active Section Navigation Tracking
    let currentSectionId = '';
    const heroTrackEl = document.getElementById('hero-scroll-track') || document.getElementById('hero');
    const heroTrackEnd = heroTrackEl ? heroTrackEl.offsetTop + heroTrackEl.offsetHeight - window.innerHeight * 0.5 : 500;
    
    if (scrollY < heroTrackEnd) {
      currentSectionId = 'hero';
    } else {
      sections.forEach((sec) => {
        if (sec.id === 'hero') return;
        const top = sec.offsetTop - 200;
        const height = sec.offsetHeight;
        if (scrollY >= top && scrollY < top + height) {
          currentSectionId = sec.getAttribute('id');
        }
      });
    }

    navItems.forEach((item) => {
      item.classList.remove('active');
      if (item.getAttribute('href') === `#${currentSectionId}`) {
        item.classList.add('active');
      }
    });
  };

  // --- Smooth LERP Animation Loop ---
  const renderLoop = () => {
    const lerpFactor = 0.15; // Responsive and buttery-smooth scrubbing
    const diff = targetFrame - currentFrame;

    if (Math.abs(diff) > 0.001) {
      currentFrame += diff * lerpFactor;
    } else {
      currentFrame = targetFrame;
    }

    const roundedFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(currentFrame)));
    
    if (roundedFrame !== lastDrawnFrame) {
      drawFrame(roundedFrame);
    }

    requestAnimationFrame(renderLoop);
  };

  // --- Preload All 180 Images Progressively ---
  const checkProgress = () => {
    const percent = Math.floor((loadedImagesCount / TOTAL_FRAMES) * 100);
    
    if (progressBar) progressBar.style.width = `${percent}%`;
    if (progressText) progressText.textContent = `${percent}%`;

    // Dismiss loader smoothly when all frames are ready
    if (loadedImagesCount >= TOTAL_FRAMES) {
      setTimeout(() => {
        if (loader) loader.classList.add('loaded');
      }, 200);
    }
  };

  const preloadImages = () => {
    // Eagerly load the first key frame for instant hero display
    const firstImg = new Image();
    firstImg.src = getFramePath(0);
    images[0] = firstImg;

    firstImg.onload = () => {
      loadedImagesCount++;
      if (!isInitialFrameDrawn) {
        isInitialFrameDrawn = true;
        drawFrame(0);
      }
      checkProgress();
    };

    firstImg.onerror = () => {
      loadedImagesCount++;
      checkProgress();
    };

    // Preload remaining frames
    for (let i = 1; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.src = getFramePath(i);

      img.onload = () => {
        loadedImagesCount++;
        checkProgress();
      };

      img.onerror = () => {
        loadedImagesCount++;
        checkProgress();
      };

      images[i] = img;
    }
  };

  // --- Interactive 3D Perspective Tilt on Mouse Movement ---
  const setup3DTilt = () => {
    if (heroStage && canvasCard) {
      heroStage.addEventListener('mousemove', (e) => {
        const rect = heroStage.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -14;
        const rotateY = ((x - centerX) / centerX) * 16;

        canvasCard.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
      });

      heroStage.addEventListener('mouseleave', () => {
        canvasCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      });
    }

    // Tilt for Project and Feature Cards
    tiltCards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -6;
        const rotateY = ((x - centerX) / centerX) * 6;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    });
  };

  // --- Interactive Canvas Drag Scrubbing ---
  const setupCanvasDragScrub = () => {
    if (!canvasCard) return;

    const startDrag = (clientX) => {
      isDraggingCanvas = true;
      dragStartX = clientX;
      dragStartFrame = targetFrame;
      canvasCard.style.cursor = 'grabbing';
    };

    const doDrag = (clientX) => {
      if (!isDraggingCanvas) return;
      const deltaX = clientX - dragStartX;
      const frameDelta = (deltaX / 300) * TOTAL_FRAMES;
      targetFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, dragStartFrame + frameDelta));
    };

    const endDrag = () => {
      isDraggingCanvas = false;
      canvasCard.style.cursor = 'grab';
    };

    canvasCard.style.cursor = 'grab';

    canvasCard.addEventListener('mousedown', (e) => startDrag(e.clientX));
    window.addEventListener('mousemove', (e) => doDrag(e.clientX));
    window.addEventListener('mouseup', endDrag);

    canvasCard.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) startDrag(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (isDraggingCanvas && e.touches.length === 1) doDrag(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchend', endDrag);
  };

  // --- Scroll-Triggered Reveal Animations ---
  const setupScrollReveals = () => {
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    if (!('IntersectionObserver' in window)) {
      revealElements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.12 });

    revealElements.forEach((el) => observer.observe(el));
  };

  // --- Interactive Skills Category Filter ---
  const setupSkillFilter = () => {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');

        skillCards.forEach((card) => {
          const category = card.getAttribute('data-category');
          if (filter === 'all' || category === filter) {
            card.style.display = 'block';
            setTimeout(() => {
              card.style.opacity = '1';
              card.style.transform = 'translateY(0)';
            }, 50);
          } else {
            card.style.opacity = '0';
            card.style.transform = 'translateY(15px)';
            setTimeout(() => {
              card.style.display = 'none';
            }, 300);
          }
        });
      });
    });
  };

  // --- Mobile Menu Toggle ---
  const setupMobileMenu = () => {
    if (!mobileToggle || !navLinks) return;

    mobileToggle.addEventListener('click', () => {
      mobileToggle.classList.toggle('active');
      navLinks.classList.toggle('open');
    });

    // Close mobile menu on link click
    navItems.forEach((link) => {
      link.addEventListener('click', () => {
        mobileToggle.classList.remove('active');
        navLinks.classList.remove('open');
      });
    });
  };

  // --- Global Initialization ---
  const init = () => {
    resizeCanvas();
    preloadImages();
    updateScrollProgress();
    setup3DTilt();
    setupCanvasDragScrub();
    setupScrollReveals();
    setupSkillFilter();
    setupMobileMenu();

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', updateScrollProgress, { passive: true });

    requestAnimationFrame(renderLoop);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
