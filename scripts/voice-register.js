// voice-register.js — Fixed with proper syntax and error handling
(() => {
  const DEBUG = true;
  function log(...args) { if (DEBUG) console.log("🎤 REGISTER:", ...args); }

  let registerRec = null;
  let active = false;
  let step = 0;

  // Registration data - make it global for the submit function
  window.registrationData = {
    email: "",
    password: "",
    phone: "",
    disabilities: [],
    education: "",
    jobSeeking: ""
  };

  // Available options with clear voice prompts
  const disabilityOptions = [
    { value: 'visual', label: 'Visual Impairment', keywords: ['visual', 'blind', 'sight', 'seeing'] },
    { value: 'hearing', label: 'Hearing Impairment', keywords: ['hearing', 'deaf', 'ear'] },
    { value: 'mobility', label: 'Mobility Impairment', keywords: ['mobility', 'wheelchair', 'physical', 'walking'] },
    { value: 'cognitive', label: 'Cognitive Disability', keywords: ['cognitive', 'learning', 'memory'] },
    { value: 'speech', label: 'Speech Disability', keywords: ['speech', 'talking', 'communication'] },
    { value: 'autism', label: 'Autism Spectrum', keywords: ['autism', 'autistic'] },
    { value: 'none', label: 'No Disability', keywords: ['none', 'no disability', 'not disabled'] },
    { value: 'other', label: 'Other', keywords: ['other', 'different'] }
  ];

  const educationOptions = [
    { value: 'highschool', label: 'High School', keywords: ['high school', 'school', 'secondary'] },
    { value: 'diploma', label: 'Diploma', keywords: ['diploma', 'certificate'] },
    { value: 'bachelors', label: 'Bachelor\'s Degree', keywords: ['bachelor', 'degree', 'college'] },
    { value: 'masters', label: 'Master\'s Degree', keywords: ['master', 'postgraduate'] },
    { value: 'phd', label: 'PhD', keywords: ['phd', 'doctorate'] },
    { value: 'other', label: 'Other', keywords: ['other'] }
  ];

  function speak(text, cb) {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 0.8;
      u.onend = () => { if (cb) cb(); };
      u.onerror = (e) => { 
        log("Speech error:", e); 
        if (cb) cb(); 
      };
      window.speechSynthesis.speak(u);
    }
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

  function showVoiceRegisterStatus() {
    const voiceStatus = document.getElementById("voice-register-status");
    if (voiceStatus) voiceStatus.style.display = "block";
  }

  function hideVoiceRegisterStatus() {
    const voiceStatus = document.getElementById("voice-register-status");
    if (voiceStatus) voiceStatus.style.display = "none";
  }

  function updatePreview() {
    const previewEmail = document.getElementById("preview-register-email");
    const previewPassword = document.getElementById("preview-register-password");
    const previewPhone = document.getElementById("preview-phone");
    const previewDisabilities = document.getElementById("preview-disabilities");
    const previewEducation = document.getElementById("preview-education");
    const previewJobStatus = document.getElementById("preview-job-status");

    if (previewEmail) previewEmail.textContent = window.registrationData.email || "-";
    if (previewPassword) previewPassword.textContent = window.registrationData.password ? "•••••" : "-";
    if (previewPhone) previewPhone.textContent = window.registrationData.phone || "-";
    if (previewDisabilities) {
      const disabilityLabels = window.registrationData.disabilities.map(d => {
        const option = disabilityOptions.find(opt => opt.value === d);
        return option ? option.label : d;
      });
      previewDisabilities.textContent = disabilityLabels.join(", ") || "-";
    }
    if (previewEducation) {
      const educationOption = educationOptions.find(opt => opt.value === window.registrationData.education);
      previewEducation.textContent = educationOption ? educationOption.label : window.registrationData.education || "-";
    }
    if (previewJobStatus) previewJobStatus.textContent = window.registrationData.jobSeeking ? (window.registrationData.jobSeeking === 'yes' ? 'Yes' : 'No') : "-";
  }

  function updateFormFields() {
    const emailField = document.getElementById("register-email");
    const passwordField = document.getElementById("register-password");
    const phoneField = document.getElementById("phone");
    const educationField = document.getElementById("education");
    const disabilitiesField = document.getElementById("disabilities");
    const jobSeekingFields = document.querySelectorAll('input[name="job-seeking"]');

    if (emailField) emailField.value = window.registrationData.email;
    if (passwordField) passwordField.value = window.registrationData.password;
    if (phoneField) phoneField.value = window.registrationData.phone;
    if (educationField) educationField.value = window.registrationData.education;

    if (disabilitiesField) {
      Array.from(disabilitiesField.options).forEach(option => {
        option.selected = window.registrationData.disabilities.includes(option.value);
      });
    }

    jobSeekingFields.forEach(radio => {
      radio.checked = radio.value === window.registrationData.jobSeeking;
    });

    updatePreview();
  }

  function processEmailInput(spokenText) {
    let username = spokenText.toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9]/g, "");
    return username + "@gmail.com";
  }

  function processPhoneInput(spokenText) {
    return spokenText.replace(/\D/g, "");
  }

  function processDisabilitiesInput(spokenText) {
    const selected = [];
    const text = spokenText.toLowerCase();

    disabilityOptions.forEach(option => {
      if (option.keywords.some(keyword => text.includes(keyword))) {
        selected.push(option.value);
      }
    });

    return selected.length > 0 ? selected : ['other'];
  }

  function processEducationInput(spokenText) {
    const text = spokenText.toLowerCase();
    for (const option of educationOptions) {
      if (option.keywords.some(keyword => text.includes(keyword))) {
        return option.value;
      }
    }
    return 'other';
  }

  function processJobSeekingInput(spokenText) {
    const text = spokenText.toLowerCase();
    if (text.includes('yes') || text.includes('looking')) return 'yes';
    if (text.includes('no') || text.includes('not')) return 'no';
    return '';
  }

  function resetRegistrationState() {
    window.registrationData = {
      email: "",
      password: "",
      phone: "",
      disabilities: [],
      education: "",
      jobSeeking: ""
    };
    step = 0;
    active = false;
    updateFormFields();
    hideVoiceRegisterStatus();
  }

  function startRegisterRecognition() {
    if (!active) return;

    if (registerRec) {
      try { registerRec.stop(); } catch (e) { log(e); }
      registerRec = null;
    }

    registerRec = createRecognizer();
    if (!registerRec) {
      speak("Speech recognition not available.");
      return;
    }

    registerRec.onresult = (ev) => {
      if (!active) return;
      const transcript = ev.results[0][0].transcript.toLowerCase().trim();
      log("Heard:", transcript, "Step:", step);
      handleTranscript(transcript);
    };

    registerRec.onend = () => {
      if (active) {
        setTimeout(() => {
          try { if (active) registerRec.start(); } catch (e) { log("Restart error:", e); }
        }, 1000);
      }
    };

    registerRec.onerror = (ev) => {
      log("Recognition error:", ev.error);
      if (ev.error === "not-allowed") {
        speak("Microphone permission needed.");
        stopVoiceRegister();
      }
    };

    try { 
      registerRec.start(); 
    } catch (e) { 
      log("Start error:", e);
    }
  }

  // CORRECTED handleTranscript function
  function handleTranscript(transcript) {
    // Cancel commands
    if (transcript.includes("cancel") || transcript.includes("stop")) {
      speak("Registration cancelled.");
      stopVoiceRegister();
      return;
    }

    // Navigation
    if (transcript.includes("go back") || transcript.includes("go home") || transcript.includes("home page")) {
      speak("Returning to home page.");
      stopVoiceRegister();
      setTimeout(() => window.location.href = "../index.html", 1000);
      return;
    }

    // Help
    if (transcript.includes("help")) {
      speak("Say your information step by step. Say cancel to stop.");
      setTimeout(() => startRegisterRecognition(), 2000);
      return;
    }

    switch(step) {
      case 1: // Email
        window.registrationData.email = processEmailInput(transcript);
        updateFormFields();
        const usernamePart = window.registrationData.email.split('@')[0];
        speak(`Email set to ${usernamePart}. Now say your password.`);
        step = 2;
        setTimeout(() => startRegisterRecognition(), 2000);
        break;

      case 2: // Password
        window.registrationData.password = transcript.replace(/\s+/g, "");
        updateFormFields();
        speak(`Password set. Now say your 10-digit phone number.`);
        step = 3;
        setTimeout(() => startRegisterRecognition(), 2000);
        break;

      case 3: // Phone
        window.registrationData.phone = processPhoneInput(transcript);
        updateFormFields();
        
        // SPEAK DISABILITY OPTIONS
        const disabilityList = disabilityOptions.map(opt => opt.label).join(', ');
        speak(`Phone number recorded. For disabilities, choose from: ${disabilityList}. You can say multiple options. What are your disabilities?`);
        
        step = 4;
        setTimeout(() => startRegisterRecognition(), 4000);
        break;

      case 4: // Disabilities
        window.registrationData.disabilities = processDisabilitiesInput(transcript);
        updateFormFields();
        
        // SPEAK EDUCATION OPTIONS
        const educationList = educationOptions.map(opt => opt.label).join(', ');
        speak(`Disabilities recorded. For education, choose from: ${educationList}. What is your highest education level?`);
        
        step = 5;
        setTimeout(() => startRegisterRecognition(), 4000);
        break;

      case 5: // Education
        window.registrationData.education = processEducationInput(transcript);
        updateFormFields();
        speak(`Education recorded. Are you currently looking for a job? Say yes or no.`);
        step = 6;
        setTimeout(() => startRegisterRecognition(), 2000);
        break;

      case 6: // Job seeking
        window.registrationData.jobSeeking = processJobSeekingInput(transcript);
        updateFormFields();
        
        if (window.registrationData.jobSeeking) {
          const jobText = window.registrationData.jobSeeking === 'yes' ? 'looking for a job' : 'not looking for work';
          speak(`Job preference recorded: ${jobText}. Say "confirm" to complete registration or "repeat" to start over.`);
          step = 7;
          setTimeout(() => startRegisterRecognition(), 2500);
        } else {
          speak("Please say 'yes' if looking for a job, or 'no' if not.");
          setTimeout(() => startRegisterRecognition(), 2000);
        }
        break;

      case 7: // Confirmation - FIXED SECTION
        if (transcript.includes("confirm")) {
          speak("Creating your account in WAMP database. Please wait...");
          // Use the submitVoiceRegistration function from the global scope
          if (typeof submitVoiceRegistration === 'function') {
            submitVoiceRegistration();
          } else {
            speak("Registration function not available. Please try manual registration.");
          }
        } else if (transcript.includes("repeat")) {
          resetRegistrationState();
          step = 1;
          active = true;
          speak("Starting over. Please say your email username.");
          setTimeout(() => startRegisterRecognition(), 2000);
        } else {
          speak("Please say 'confirm' to register or 'repeat' to start over.");
          setTimeout(() => startRegisterRecognition(), 2000);
        }
        break;
    }
  }

  function startVoiceRegister() {
    log("Starting voice registration");
    
    if (active) {
      resetRegistrationState();
    }

    // Stop global voice mode
    if (typeof window.stopVoiceMode === "function") {
      window.stopVoiceMode();
    }

    active = true;
    step = 1;
    
    showVoiceRegisterStatus();

    speak("Voice registration started. Please say your email username. For example, say 'john doe' for johndoe@gmail.com", () => {
      setTimeout(() => {
        startRegisterRecognition();
      }, 1500);
    });
  }

  function stopVoiceRegister() {
    log("Stopping voice registration");
    active = false;
    try { registerRec?.stop(); } catch (e) { log(e); }
    registerRec = null;
    resetRegistrationState();
    
    // Resume global voice mode
    setTimeout(() => {
      if (typeof window.startVoiceMode === "function") {
        window.startVoiceMode();
      }
    }, 500);
  }

  function endVoiceRegister() {
    active = false;
    try { registerRec?.stop(); } catch (e) { log(e); }
    registerRec = null;
    hideVoiceRegisterStatus();
  }

  // Initialize register page with auto-start detection
  function initializeRegisterPage() {
    log("Initializing register page");
    
    const voiceRegisterBtn = document.getElementById("speech-register");
    const cancelBtn = document.getElementById("cancel-voice-register");

    if (voiceRegisterBtn) {
      voiceRegisterBtn.addEventListener("click", startVoiceRegister);
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        speak("Registration cancelled.");
        stopVoiceRegister();
      });
    }

    // CHECK FOR AUTO-START FLAG
    const voiceRegisterMode = sessionStorage.getItem('voiceRegisterMode');
    log("Voice register mode:", voiceRegisterMode);
    
    if (voiceRegisterMode === 'auto') {
      log("Auto-starting voice registration");
      sessionStorage.removeItem('voiceRegisterMode');
      
      // Wait for page to load completely
      setTimeout(() => {
        speak("Voice registration starting now. Please wait...");
        setTimeout(() => {
          startVoiceRegister();
        }, 3000);
      }, 1000);
      
    } else {
      // Manual mode - start global voice commands
      sessionStorage.removeItem('voiceRegisterMode');
      setTimeout(() => {
        if (typeof window.startVoiceMode === "function") {
          window.startVoiceMode();
        }
      }, 1000);
    }
  }

  // Initialize when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeRegisterPage);
  } else {
    initializeRegisterPage();
  }

  // Expose API
  window.startVoiceRegister = startVoiceRegister;
  window.stopVoiceRegister = stopVoiceRegister;
  window.endVoiceRegister = endVoiceRegister;

  log("voice-register.js loaded with auto-start capability");
})();