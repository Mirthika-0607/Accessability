// main.js — Fixed with password visibility, auto-email, and confirmation
(() => {
  const DEBUG = true;
  function log(...args) { if (DEBUG) console.log("🔊 MAIN:", ...args); }

  let synth = window.speechSynthesis;
  let globalRec = null;
  let voiceModeActive = false;
  let spacebarState = {
    count: 0,
    timeout: null
  };

  // UI elements
  const loginBtn = document.getElementById("login-btn");
  const registerBtn = document.getElementById("register-btn");
  const modal = document.getElementById("login-modal");
  const fontBtn = document.getElementById("font-toggle");
  const contrastBtn = document.getElementById("high-contrast-toggle");
  const readBtn = document.getElementById("read-aloud-toggle");
  const pauseBtn = document.getElementById("pause-read");
  const resumeBtn = document.getElementById("resume-read");
  const speechFeedback = document.getElementById("speech-feedback");
  const voiceLoginBtn = document.getElementById("speech-login");
  const voiceCmdBtn = document.getElementById("voice-command-toggle");

  // Read aloud state
  let isReading = false;
  let isPaused = false;

  function speak(text, cb) {
    log("Speaking:", text);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    u.rate = 0.9;
    u.onend = () => { 
      log("Speech finished:", text);
      if (cb) cb(); 
    };
    u.onerror = (e) => { 
      log("Speech error:", e); 
      if (cb) cb(); 
    };
    window.speechSynthesis.speak(u);
  }

  function showSpeechFeedback(text) {
    if (!speechFeedback) return;
    speechFeedback.textContent = text;
    speechFeedback.style.display = "block";
    clearTimeout(speechFeedback._t);
    speechFeedback._t = setTimeout(() => { 
      speechFeedback.style.display = "none"; 
    }, 4500);
    log("Feedback:", text);
  }

  // Password visibility toggle
  function setupPasswordVisibility() {
    document.querySelectorAll('.toggle-password').forEach(button => {
      button.addEventListener('click', function() {
        const passwordField = this.previousElementSibling;
        const type = passwordField.type === 'password' ? 'text' : 'password';
        passwordField.type = type;
        this.textContent = type === 'password' ? '👁️' : '👁️‍🗨️';
        this.setAttribute('aria-label', type === 'password' ? 'Show password' : 'Hide password');
      });
    });
  }

  // Process email input - automatically add @gmail.com
  function processEmailInput(spokenText) {
    let username = spokenText.toLowerCase()
      .replace(/\s+/g, "") // Remove spaces
      .replace(/[^a-z0-9]/g, "") // Remove special characters
      .replace(/dot/g, "") // Remove "dot" if said
      .replace(/at/g, "") // Remove "at" if said
      .replace(/gmail/g, "") // Remove "gmail" if said
      .replace(/com/g, ""); // Remove "com" if said
    
    if (!username) {
      username = spokenText.replace(/\s+/g, "").toLowerCase();
    }
    
    return username + "@gmail.com";
  }

  // Read Aloud Functions
  function startReading() {
    log("Starting to read page");
    stopReading();
    const text = document.getElementById("main-content")?.innerText || document.body.innerText;
    if (!text) return;
    
    const demoText = text.length > 300 ? text.substring(0, 300) + "..." : text;
    const utterance = new SpeechSynthesisUtterance(demoText);
    utterance.lang = "en-IN";
    utterance.rate = 1.0;
    
    window.speechSynthesis.speak(utterance);
    isReading = true;
    isPaused = false;
    showSpeechFeedback("Reading page content");
  }

  function pauseReading() { 
    if (isReading && !isPaused) { 
      speechSynthesis.pause(); 
      isPaused = true; 
      showSpeechFeedback("Reading paused");
    } 
  }

  function resumeReading() { 
    if (isReading && isPaused) { 
      speechSynthesis.resume(); 
      isPaused = false; 
      showSpeechFeedback("Resuming reading");
    } 
  }

  function stopReading() { 
    speechSynthesis.cancel(); 
    isReading = false; 
    isPaused = false; 
  }

  // Voice command toggle button
  voiceCmdBtn?.addEventListener("click", () => {
    if (!voiceModeActive) {
      startVoiceMode();
    } else {
      stopVoiceMode(() => {
        speak("Voice commands disabled.");
      });
    }
  });

  // Modal management
  function openLoginModal() {
    if (modal) {
      modal.style.display = "block";
      speak("Login window opened. Say your username for email.");
    }
  }

  function closeLoginModal() {
    if (modal) {
      modal.style.display = "none";
      speak("Login window closed.");
    }
  }

  // Enhanced login handler for WAMP
  function handleLoginFormSubmission(e) {
    e.preventDefault();
    
    const formData = {
        email: document.getElementById('username').value,
        password: document.getElementById('password').value
    };

    console.log('WAMP Login attempt:', formData.email);

    // Show loading state
    const submitBtn = document.querySelector('#login-form button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;

    // Send to WAMP server
    fetch('api/login.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json().then(data => ({status: response.status, data})))
    .then(({status, data}) => {
        console.log('WAMP Login Response:', data);
        
        if (data.success) {
            // Store user data in sessionStorage
            sessionStorage.setItem('user', JSON.stringify(data.user));
            speak("Login successful! Welcome back.");
            showSpeechFeedback("Login successful!");
            
            setTimeout(() => {
                closeLoginModal();
                window.location.href = 'dashboard.html';
            }, 2000);
        } else {
            speak("Login failed: " + data.message);
            showSpeechFeedback("Login failed: " + data.message);
        }
    })
    .catch(error => {
        console.error('WAMP Login Error:', error);
        speak("Network error. Please check WAMP server.");
        showSpeechFeedback("Network error. Check WAMP server.");
    })
    .finally(() => {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    });
  }

  // Enhanced voice login for WAMP
  function submitVoiceLogin(email, password) {
    const formData = {
        email: email,
        password: password
    };

    console.log('WAMP Voice Login attempt:', email);

    fetch('api/login.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json().then(data => ({status: response.status, data})))
    .then(({status, data}) => {
        console.log('WAMP Voice Login Response:', data);
        
        if (data.success) {
            sessionStorage.setItem('user', JSON.stringify(data.user));
            speak("Voice login successful! Welcome back.");
            showSpeechFeedback("Voice login successful!");
            
            setTimeout(() => {
                closeLoginModal();
                window.location.href = 'dashboard.html';
            }, 2000);
        } else {
            speak("Voice login failed: " + data.message);
            showSpeechFeedback("Voice login failed: " + data.message);
            // Reset voice login on failure
            if (typeof window.stopVoiceLogin === "function") {
                setTimeout(() => window.stopVoiceLogin(), 2000);
            }
        }
    })
    .catch(error => {
        console.error('WAMP Voice Login Error:', error);
        speak("Network error during voice login.");
        showSpeechFeedback("Network error during voice login.");
        if (typeof window.stopVoiceLogin === "function") {
            setTimeout(() => window.stopVoiceLogin(), 2000);
        }
    });
  }

  // Check authentication on protected pages
  function checkAuthentication() {
    const user = sessionStorage.getItem('user');
    const currentPage = window.location.pathname;
    
    // If on dashboard but not logged in, redirect to home
    if (currentPage.includes('dashboard.html') && !user) {
        window.location.href = 'index.html';
    }
    
    // If on login/register but already logged in, redirect to dashboard
    if ((currentPage.includes('index.html') || currentPage.includes('register.html')) && user) {
        window.location.href = 'dashboard.html';
    }
  }

  // UI Event Listeners
  function setupEventListeners() {
    loginBtn?.addEventListener("click", openLoginModal);
    
    document.querySelector(".close-modal")?.addEventListener("click", closeLoginModal);
    
    window.addEventListener("click", (e) => { 
      if (e.target === modal) closeLoginModal();
    });

    fontBtn?.addEventListener("click", () => {
      document.body.classList.toggle("dyslexic-font");
      const on = document.body.classList.contains("dyslexic-font");
      speak(on ? "Dyslexic font enabled" : "Dyslexic font disabled");
    });

    contrastBtn?.addEventListener("click", () => {
      document.body.classList.toggle("high-contrast");
      const on = document.body.classList.contains("high-contrast");
      speak(on ? "High contrast enabled" : "High contrast disabled");
    });

    readBtn?.addEventListener("click", startReading);
    pauseBtn?.addEventListener("click", pauseReading);
    resumeBtn?.addEventListener("click", resumeReading);

    // Register button handler
    registerBtn?.addEventListener("click", () => {
      log("Register button clicked");
      sessionStorage.setItem('voiceRegisterMode', 'manual');
      if (typeof window.stopVoiceMode === "function") {
        window.stopVoiceMode();
      }
      window.location.href = "pages/register.html";
    });

    // Voice login button
    voiceLoginBtn?.addEventListener("click", () => {
      if (typeof window.startVoiceLogin === "function") {
        stopVoiceMode(() => {
          speak("Starting voice login.");
          setTimeout(() => window.startVoiceLogin(), 1000);
        });
      }
    });

    // Login form submission
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLoginFormSubmission);
    }

    // Setup password visibility toggles
    setupPasswordVisibility();
  }

  // Function to check current page
  function getCurrentPage() {
    const path = window.location.pathname;
    if (path.includes('register.html')) return 'register';
    if (path.includes('community.html')) return 'community';
    if (path.includes('jobs.html')) return 'jobs';
    if (path.includes('map.html')) return 'map';
    return 'home';
  }

  // Speech Recognition
  function createRecognizer() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const r = new SR();
    r.lang = "en-IN";
    r.interimResults = false;
    r.continuous = false;
    return r;
  }

  // Voice command handler
  function handleVoiceCommand(text) {
    log("Processing voice command:", text);
    
    // Handle disable commands
    if (text.includes("disable voice") || text.includes("stop voice")) {
      stopVoiceMode(() => speak("Voice commands disabled."));
      return true;
    }
    
    // Handle start voice login
    if ((text.includes("start voice login") || text.includes("voice login")) && getCurrentPage() === 'home') {
      stopVoiceMode(() => {
        speak("Opening login.");
        openLoginModal();
        setTimeout(() => {
          if (typeof window.startVoiceLogin === "function") window.startVoiceLogin();
        }, 1000);
      });
      return true;
    }
    
    // Handle voice registration - SET AUTO-START FLAG
    if ((text.includes("voice register") || text.includes("voice sign up")) && getCurrentPage() === 'home') {
      stopVoiceMode(() => {
        speak("Opening registration page with voice registration.");
        sessionStorage.setItem('voiceRegisterMode', 'auto');
        setTimeout(() => {
          window.location.href = "pages/register.html";
        }, 1500);
      });
      return true;
    }
    
    // Handle regular registration (no auto-start)
    if ((text.includes("register") || text.includes("sign up")) && getCurrentPage() === 'home') {
      stopVoiceMode(() => {
        speak("Opening registration page.");
        sessionStorage.setItem('voiceRegisterMode', 'manual');
        setTimeout(() => {
          window.location.href = "pages/register.html";
        }, 1500);
      });
      return true;
    }
    
    // Navigation commands
    if (text.includes("open community")) {
      speak("Opening community.");
      window.location.href = "pages/community.html";
      return true;
    }
    
    if (text.includes("open jobs")) {
      speak("Opening jobs.");
      window.location.href = "pages/jobs.html";
      return true;
    }
    
    if (text.includes("open map")) {
      speak("Opening map.");
      window.location.href = "pages/map.html";
      return true;
    }
    
    if (text.includes("go home")) {
      speak("Going home.");
      window.location.href = "../index.html";
      return true;
    }
    
    // Read commands
    if (text.includes("read this page")) {
      startReading();
      return true;
    }
    
    if (text.includes("pause")) {
      pauseReading(); 
      return true;
    }
    
    if (text.includes("resume")) {
      resumeReading(); 
      return true;
    }
    
    if (text.includes("help")) {
      const helpText = "Commands: voice login, voice register, register, read page, pause, resume, open community, open jobs, open map, go home, disable voice";
      speak(helpText);
      return true;
    }

    return false;
  }

  // Main voice mode
  function startVoiceMode() {
    if (voiceModeActive) return;
    
    const r = createRecognizer();
    if (!r) return;
    
    globalRec = r;
    voiceModeActive = true;
    
    if (voiceCmdBtn) {
      voiceCmdBtn.textContent = "🎤 Voice Active";
      voiceCmdBtn.style.backgroundColor = "#4CAF50";
    }
    
    speak("Voice mode activated. Say help for commands.");
    showSpeechFeedback("Voice mode active");

    r.onresult = (ev) => {
      if (!voiceModeActive) return;
      const text = ev.results[0][0].transcript.toLowerCase().trim();
      if (!handleVoiceCommand(text)) {
        speak("Command not recognized. Say help for commands.");
      }
    };

    r.onend = () => {
      if (voiceModeActive) {
        setTimeout(() => {
          try { if (voiceModeActive) r.start(); } catch (e) { log("Restart error:", e); }
        }, 500);
      }
    };

    r.onerror = (evt) => {
      log("Recognition error:", evt.error);
      if (evt.error === "not-allowed") {
        showSpeechFeedback("Microphone access denied");
        stopVoiceMode();
      }
    };

    try { r.start(); } catch (e) { log("Start error:", e); }
  }

  function stopVoiceMode(cb) {
    voiceModeActive = false;
    if (voiceCmdBtn) {
      voiceCmdBtn.textContent = "🎤 Voice Commands";
      voiceCmdBtn.style.backgroundColor = "";
    }
    if (globalRec) {
      try { globalRec.stop(); } catch (e) { log("Stop error:", e); }
      globalRec = null;
    }
    showSpeechFeedback("Voice mode stopped");
    if (cb) setTimeout(cb, 300);
  }

  // Spacebar logic
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
    
    e.preventDefault();
    spacebarState.count++;
    
    if (spacebarState.timeout) clearTimeout(spacebarState.timeout);
    
    spacebarState.timeout = setTimeout(() => {
      if (spacebarState.count === 1) {
        // Single press
        if (!isReading) {
          speak("Reading page");
          startReading();
        } else if (!isPaused) {
          speak("Pausing");
          pauseReading();
        } else {
          speak("Resuming");
          resumeReading();
        }
      } else {
        // Double press
        if (!voiceModeActive) {
          speak("Voice commands on");
          startVoiceMode();
        } else {
          speak("Voice commands off");
          stopVoiceMode();
        }
      }
      spacebarState.count = 0;
    }, 300);
  });

  // Initialize
  function initialize() {
    // Setup event listeners first
    setupEventListeners();
    
    // Check authentication
    checkAuthentication();
    
    // Initialize voice features
    speak("AccessAbility ready. Press spacebar for read aloud.");
    setTimeout(() => {
      if (!voiceModeActive) startVoiceMode();
    }, 2000);
  }

  // Start initialization when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

  // Expose controls globally
  window.startVoiceMode = startVoiceMode;
  window.stopVoiceMode = stopVoiceMode;
  window.submitVoiceLogin = submitVoiceLogin;
  window.closeLoginModal = closeLoginModal;
  window.processEmailInput = processEmailInput;

  log("main.js loaded with all enhancements");
})();