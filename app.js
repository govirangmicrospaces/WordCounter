/**
 * TextMetrics - Word Counter & Reading Time Estimator
 * A stateless SPA for analyzing text metrics with faceted navigation
 */

class TextMetrics {
  constructor() {
    this.elements = {
      textInput: document.getElementById('text-input'),
      wordCount: document.getElementById('word-count'),
      charCount: document.getElementById('char-count'),
      charCountNoSpaces: document.getElementById('char-count-no-spaces'),
      sentenceCount: document.getElementById('sentence-count'),
      paragraphCount: document.getElementById('paragraph-count'),
      readingTime: document.getElementById('reading-time'),
      speakingTime: document.getElementById('speaking-time'),
      readingSpeed: document.getElementById('reading-speed'),
      customSpeed: document.getElementById('custom-speed'),
      speakingSpeed: document.getElementById('speaking-speed'),
      contentType: document.getElementById('content-type'),
      includeSpaces: document.getElementById('include-spaces'),
      keywordList: document.getElementById('keyword-list'),
      clearBtn: document.getElementById('clear-text'),
      pasteBtn: document.getElementById('paste-text'),
      themeToggle: document.getElementById('theme-toggle'),
      twitterCount: document.getElementById('twitter-count'),
      twitterProgress: document.getElementById('twitter-progress'),
      facebookCount: document.getElementById('facebook-count'),
      facebookProgress: document.getElementById('facebook-progress'),
      linkedinCount: document.getElementById('linkedin-count'),
      linkedinProgress: document.getElementById('linkedin-progress'),
      metaCount: document.getElementById('meta-count'),
      metaProgress: document.getElementById('meta-progress')
    };

    this.platformLimits = {
      twitter: 280,
      facebook: 63206,
      linkedin: 2000,
      meta: 155
    };

    this.contentMultipliers = {
      general: 1.0,
      technical: 0.8,
      academic: 0.7,
      creative: 1.1,
      social: 1.2
    };

    this.debounceTimer = null;
    this.initializeApp();
  }

  /**
   * Initialize the application
   */
  initializeApp() {
    this.loadSettings();
    this.bindEvents();
    this.initializeTheme();
    this.initializeFeatherIcons();
    this.updateAnalysis();
  }

  /**
   * Initialize Feather Icons
   */
  initializeFeatherIcons() {
    if (typeof feather !== 'undefined') {
      feather.replace();
    }
  }

  /**
   * Load user settings from localStorage
   */
  loadSettings() {
    try {
      const savedSettings = localStorage.getItem('textMetricsSettings');
      if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        if (settings.readingSpeed) this.elements.readingSpeed.value = settings.readingSpeed;
        if (settings.speakingSpeed) this.elements.speakingSpeed.value = settings.speakingSpeed;
        if (settings.contentType) this.elements.contentType.value = settings.contentType;
        if (typeof settings.includeSpaces === 'boolean') {
          this.elements.includeSpaces.checked = settings.includeSpaces;
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  /**
   * Save user settings to localStorage
   */
  saveSettings() {
    try {
      const settings = {
        readingSpeed: this.elements.readingSpeed.value,
        speakingSpeed: this.elements.speakingSpeed.value,
        contentType: this.elements.contentType.value,
        includeSpaces: this.elements.includeSpaces.checked
      };
      localStorage.setItem('textMetricsSettings', JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  /**
   * Bind event listeners
   */
  bindEvents() {
    // Text input with debounce for performance
    this.elements.textInput.addEventListener('input', () => {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.updateAnalysis();
      }, 100); // 100ms debounce for instant feedback
    });

    // Settings changes
    this.elements.readingSpeed.addEventListener('change', () => {
      this.toggleCustomSpeedInput();
      this.updateAnalysis();
      this.saveSettings();
    });

    this.elements.customSpeed.addEventListener('input', () => {
      this.updateAnalysis();
    });

    this.elements.speakingSpeed.addEventListener('change', () => {
      this.updateAnalysis();
      this.saveSettings();
    });

    this.elements.contentType.addEventListener('change', () => {
      this.updateAnalysis();
      this.saveSettings();
    });

    this.elements.includeSpaces.addEventListener('change', () => {
      this.updateAnalysis();
      this.saveSettings();
    });

    // Control buttons
    this.elements.clearBtn.addEventListener('click', () => {
      this.clearText();
    });

    this.elements.pasteBtn.addEventListener('click', () => {
      this.pasteFromClipboard();
    });

    // Theme toggle
    this.elements.themeToggle.addEventListener('click', () => {
      this.toggleTheme();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'k':
            e.preventDefault();
            this.clearText();
            break;
          case 'v':
            if (e.target !== this.elements.textInput) {
              e.preventDefault();
              this.pasteFromClipboard();
            }
            break;
        }
      }
    });
  }

  /**
   * Initialize theme based on user preference
   */
  initializeTheme() {
    const savedTheme = localStorage.getItem('textMetricsTheme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  }

  /**
   * Toggle between light and dark themes
   */
  toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('textMetricsTheme', newTheme);
  }

  /**
   * Toggle custom speed input visibility
   */
  toggleCustomSpeedInput() {
    const isCustom = this.elements.readingSpeed.value === 'custom';
    this.elements.customSpeed.classList.toggle('filter__input--hidden', !isCustom);
    if (isCustom) {
      this.elements.customSpeed.focus();
    }
  }

  /**
   * Clear all text
   */
  clearText() {
    this.elements.textInput.value = '';
    this.elements.textInput.focus();
    this.updateAnalysis();
  }

  /**
   * Paste text from clipboard
   */
  async pasteFromClipboard() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        this.elements.textInput.value = text;
        this.updateAnalysis();
        this.elements.textInput.focus();
      }
    } catch (error) {
      console.error('Failed to read clipboard:', error);
      // Fallback: focus on textarea for manual paste
      this.elements.textInput.focus();
    }
  }

  /**
   * Get current reading speed
   */
  getReadingSpeed() {
    const speed = this.elements.readingSpeed.value;
    if (speed === 'custom') {
      return parseInt(this.elements.customSpeed.value) || 250;
    }
    return parseInt(speed);
  }

  /**
   * Get current speaking speed
   */
  getSpeakingSpeed() {
    return parseInt(this.elements.speakingSpeed.value);
  }

  /**
   * Count words in text
   */
  countWords(text) {
    if (!text.trim()) return 0;
    // Split by whitespace and filter empty strings
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Count sentences in text
   */
  countSentences(text) {
    if (!text.trim()) return 0;
    // Split by sentence endings and filter empty strings
    const sentences = text.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0);
    return sentences.length;
  }

  /**
   * Count paragraphs in text
   */
  countParagraphs(text) {
    if (!text.trim()) return 0;
    // Split by multiple newlines and filter empty paragraphs
    const paragraphs = text.split(/\n\s*\n/).filter(para => para.trim().length > 0);
    return paragraphs.length;
  }

  /**
   * Calculate reading time
   */
  calculateReadingTime(wordCount) {
    const speed = this.getReadingSpeed();
    const contentType = this.elements.contentType.value;
    const multiplier = this.contentMultipliers[contentType] || 1.0;
    
    const adjustedSpeed = speed * multiplier;
    const minutes = wordCount / adjustedSpeed;
    
    return this.formatTime(minutes);
  }

  /**
   * Calculate speaking time
   */
  calculateSpeakingTime(wordCount) {
    const speed = this.getSpeakingSpeed();
    const minutes = wordCount / speed;
    
    return this.formatTime(minutes);
  }

  /**
   * Format time in minutes and seconds
   */
  formatTime(minutes) {
    if (minutes < 1) {
      const seconds = Math.round(minutes * 60);
      return `${seconds}s`;
    } else if (minutes < 60) {
      const mins = Math.floor(minutes);
      const secs = Math.round((minutes - mins) * 60);
      return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      return `${hours}h ${mins}m`;
    }
  }

  /**
   * Extract and count keywords
   */
  extractKeywords(text) {
    if (!text.trim()) return [];

    // Common stop words to filter out
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
      'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
      'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
      'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'her', 'its', 'our', 'their'
    ]);

    // Extract words and count frequency
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ') // Remove punctuation
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));

    const wordCount = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    // Sort by frequency and return top 10
    return Object.entries(wordCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));
  }

  /**
   * Update platform limits display
   */
  updatePlatformLimits(charCount) {
    const platforms = ['twitter', 'facebook', 'linkedin', 'meta'];
    
    platforms.forEach(platform => {
      const limit = this.platformLimits[platform];
      const percentage = Math.min((charCount / limit) * 100, 100);
      
      this.elements[`${platform}Count`].textContent = charCount.toLocaleString();
      this.elements[`${platform}Progress`].style.width = `${percentage}%`;
      
      // Update progress bar color based on usage
      const progressElement = this.elements[`${platform}Progress`];
      progressElement.classList.remove('platform__progress--warning', 'platform__progress--danger');
      
      if (percentage > 90) {
        progressElement.classList.add('platform__progress--danger');
      } else if (percentage > 75) {
        progressElement.classList.add('platform__progress--warning');
      }
    });
  }

  /**
   * Update keyword display
   */
  updateKeywords(text) {
    const keywords = this.extractKeywords(text);
    
    if (keywords.length === 0) {
      this.elements.keywordList.innerHTML = `
        <div class="keyword__placeholder">
          <svg class="icon__feathericons" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
          </svg>
          <p>Enter text to see keyword analysis</p>
        </div>
      `;
    } else {
      this.elements.keywordList.innerHTML = keywords
        .map(({ word, count }) => `
          <div class="keyword__item">
            <span class="keyword__word">${word}</span>
            <span class="keyword__count">${count}</span>
          </div>
        `).join('');
    }
  }

  /**
   * Main analysis update function
   */
  updateAnalysis() {
    const text = this.elements.textInput.value;
    
    // Basic metrics
    const wordCount = this.countWords(text);
    const charCount = text.length;
    const charCountNoSpaces = text.replace(/\s/g, '').length;
    const sentenceCount = this.countSentences(text);
    const paragraphCount = this.countParagraphs(text);

    // Update basic metrics
    this.elements.wordCount.textContent = wordCount.toLocaleString();
    this.elements.charCount.textContent = charCount.toLocaleString();
    this.elements.charCountNoSpaces.textContent = charCountNoSpaces.toLocaleString();
    this.elements.sentenceCount.textContent = sentenceCount.toLocaleString();
    this.elements.paragraphCount.textContent = paragraphCount.toLocaleString();

    // Update reading and speaking times
    this.elements.readingTime.textContent = this.calculateReadingTime(wordCount);
    this.elements.speakingTime.textContent = this.calculateSpeakingTime(wordCount);

    // Update platform limits (use appropriate character count)
    const platformCharCount = this.elements.includeSpaces.checked ? charCount : charCountNoSpaces;
    this.updatePlatformLimits(platformCharCount);

    // Update keywords
    this.updateKeywords(text);
  }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new TextMetrics();
});

// Service Worker Registration for PWA functionality
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered: ', registration);
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}
