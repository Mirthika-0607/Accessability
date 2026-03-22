// speech.js — Fixed with WAMP database integration
(() => {
  const DEBUG = true;
  function log(...args) { if (DEBUG) console.log("🎤 SPEECH:", ...args); }

  let loginRec = null;
  let active = false;
  let step = 0;
  let capturedEmail = "";
  let capturedPassword = "";
  let isListening = false;

  function speak(text, cb) {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.onend = () => { if (cb) cb(); };
      u.onerror = (e) => { log("Speech error:", e); if (cb) cb(); };
      window.speechSynthesis.speak(u);
    }
  }

  function showSpeechFeedback(text) {
    const speechFeedback = document.getElementById("speech-feedback");
    if (!speechFeedback) return;
    speechFeedback.textContent = text;
    speechFeedback.style.display = "block";
    clearTimeout(speechFeedback._t);
    speechFeedback._t = setTimeout(() => { 
      speechFeedback.style.display = "none"; 
    }, 4500);
  }

  function createRecognizer() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      log("SpeechRecognition not supported");
      return null;
    }
    const r = new SR();
    r.lang = "en-IN";
    r.interimResults = false;
    r.continuous = false;
    return r;
  }

  function ensureElements() {
    const modal = document.getElementById("login-modal");
    const email = document.getElementById("username");
    const pass = document.getElementById("password");
    const form = document.getElementById("login-form");
    const previewEmail = document.getElementById("preview-email");
    const previewPass = document.getElementById("preview-password");
    const voiceStatus = document.getElementById("voice-login-status");
    
    return { modal, email, pass, form, previewEmail, previewPass, voiceStatus };
  }

  function showVoiceLoginStatus() {
    const { voiceStatus } = ensureElements();
    if (voiceStatus) {
      voiceStatus.style.display = "block";
    }
  }

  function hideVoiceLoginStatus() {
    const { voiceStatus } = ensureElements();
    if (voiceStatus) {
      voiceStatus.style.display = "none";
    }
  }

  function updatePreview() {
    const { previewEmail, previewPass } = ensureElements();
    if (previewEmail) {
      previewEmail.textContent = capturedEmail || "-";
    }
    if (previewPass) {
      previewPass.textContent = capturedPassword ? "*".repeat(capturedPassword.length) : "-";
    }
  }

  function resetLoginState() {
    log("Resetting login state");
    capturedEmail = "";
    capturedPassword = "";
    step = 0;
    active = false;
    isListening = false;
    
    const { email, pass } = ensureElements();
    if (email) email.value = "";
    if (pass) pass.value = "";
    
    updatePreview();
    hideVoiceLoginStatus();
  }

  function startLoginRecognition() {
    if (isListening) {
      log("Already listening, skipping start");
      return;
    }
    
    // Stop any existing recognizer
    if (loginRec) {
      try { 
        loginRec.stop(); 
      } catch (e) { 
        log("Error stopping existing recognizer:", e); 
      }
      loginRec = null;
    }
    
    loginRec = createRecognizer();
    if (!loginRec) {
      speak("Speech recognition is not supported in this browser.");
      return;
    }

    loginRec.onresult = (ev) => {
      if (!active) {
        log("Ignoring result - not active");
        return;
      }
      
      const transcript = ev.results[0][0].transcript.toLowerCase().trim();
      log("Login heard:", transcript, "at step:", step);
      handleTranscript(transcript);
    };

    loginRec.onend = () => {
      log("Login recognizer ended, active:", active);
      isListening = false;
      if (active) {
        setTimeout(() => {
          try { 
            loginRec.start(); 
            isListening = true;
            log("Login recognizer restarted for step:", step);
          } catch (e) { 
            log("Login restart error:", e);
          }
        }, 1000);
      }
    };

    loginRec.onerror = (ev) => {
      log("Login recognizer error:", ev.error);
      isListening = false;
      if (active && ev.error !== "no-speech") {
        setTimeout(() => {
          if (active) {
            try { 
              loginRec.start(); 
              isListening = true;
            } catch (e) { 
              log(e); 
            }
          }
        }, 1000);
      }
    };

    try { 
      loginRec.start(); 
      isListening = true;
      log("Login recognizer started for step:", step);
    } catch (e) { 
      log("Login start error:", e); 
    }
  }

  // WAMP Voice Login Submission Function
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
        // Store user data in sessionStorage
        sessionStorage.setItem('user', JSON.stringify(data.user));
        speak("Voice login successful! Welcome back.");
        showSpeechFeedback("Login successful!");
        
        setTimeout(() => {
          // Close modal and redirect
          const { modal } = ensureElements();
          if (modal) modal.style.display = "none";
          // Redirect to dashboard
          window.location.href = 'dashboard.html';
        }, 2000);
      } else {
        speak("Voice login failed: " + data.message);
        showSpeechFeedback("Login failed: " + data.message);
        // Reset voice login on failure
        setTimeout(() => stopVoiceLogin(), 2000);
      }
    })
    .catch(error => {
      console.error('WAMP Voice Login Error:', error);
      speak("Network error during voice login. Please try manual login.");
      showSpeechFeedback("Network error. Check WAMP server.");
      setTimeout(() => stopVoiceLogin(), 2000);
    });
  }

  function handleTranscript(transcript) {
    const { email, pass } = ensureElements();
    
    // Always allow cancel commands
    if (transcript.includes("cancel") || transcript.includes("stop") || transcript.includes("disable voice")) {
      speak("Cancelling voice login.");
      stopVoiceLogin();
      return;
    }

    if (step === 1) {
      // Capture email
      capturedEmail = transcript.replace(/\s+/g, " ")
                               .replace(/\s+at\s+/g, "@")
                               .replace(/\s+dot\s+/g, ".")
                               .replace(/\s+/g, "")
                               .replace(/ at /g, "@")
                               .replace(/ dot /g, ".");
      
      if (email) email.value = capturedEmail;
      updatePreview();
      
      speak(`Email recorded as ${capturedEmail.split('').join(' ')}. Now please say your password.`, () => {
        step = 2;
        startLoginRecognition();
      });
      return;
    }

    if (step === 2) {
      // Capture password
      capturedPassword = transcript.replace(/\s+/g, "");
      if (pass) pass.value = capturedPassword;
      updatePreview();
      
      const confirmMsg = `Password recorded. You entered email: ${capturedEmail.split('').join(' ')}. Say "confirm" to login or "repeat" to start again.`;
      speak(confirmMsg, () => {
        step = 3;
        startLoginRecognition();
      });
      return;
    }

    if (step === 3) {
      if (transcript.includes("confirm")) {
        speak("Logging you in. Please wait...");
        submitVoiceLogin(capturedEmail, capturedPassword);
        return;
      }
      if (transcript.includes("repeat")) {
        // Reset
        capturedEmail = ""; capturedPassword = "";
        const { email, pass } = ensureElements();
        if (email) email.value = "";
        if (pass) pass.value = "";
        updatePreview();
        step = 1;
        speak("Okay. Please say your email address.", () => {
          startLoginRecognition();
        });
        return;
      }
      // else ask again
      speak("Please say confirm or repeat.", () => {
        startLoginRecognition();
      });
    }
  }

  function startVoiceLogin() {
    if (active) return;
    
    const { modal, email, pass } = ensureElements();
    if (!modal || !email || !pass) {
      speak("Login form not available.");
      return;
    }

    // Ensure modal visible
    modal.style.display = "block";

    // Stop global recognizer if present
    if (typeof window.stopVoiceMode === "function") {
      window.stopVoiceMode();
    }

    active = true;
    step = 1;
    capturedEmail = "";
    capturedPassword = "";
    updatePreview();
    showVoiceLoginStatus();
    
    speak("Voice login started. Please say your email address.", () => {
      startLoginRecognition();
    });
  }

  function stopVoiceLogin() {
    active = false;
    try { loginRec?.stop(); } catch (e) { log(e); }
    loginRec = null;
    hideVoiceLoginStatus();
    
    // Resume global voice mode
    setTimeout(() => {
      if (typeof window.startVoiceMode === "function") {
        window.startVoiceMode();
      }
    }, 500);
  }

  function endVoiceLogin() {
    active = false;
    try { loginRec?.stop(); } catch (e) { log(e); }
    loginRec = null;
    hideVoiceLoginStatus();
  }

  // Cancel button event listener
  document.addEventListener('DOMContentLoaded', function() {
    const cancelBtn = document.getElementById("cancel-voice-login");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        speak("Voice login cancelled.");
        stopVoiceLogin();
      });
    }
  });

  // Expose API globally
  window.startVoiceLogin = startVoiceLogin;
  window.stopVoiceLogin = stopVoiceLogin;
  window.endVoiceLogin = endVoiceLogin;

  log("speech.js initialized successfully with WAMP integration");
})();