// Configuration
const API_BASE = window.location.origin;
const WS_URL = `ws://${window.location.host}/ws`;

// State
let ws = null;
let isConnected = false;
let isSpeaking = false;
let isRecording = false;
let speechRecognizer = null;
let speechSynthesizer = null;
let avatarSynthesizer = null;

// Elements
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const micBtn = document.getElementById('micBtn');
const speakerBtn = document.getElementById('speakerBtn');
const avatarContainer = document.getElementById('avatarContainer');
const avatarPlaceholder = document.getElementById('avatarPlaceholder');
const avatarStatus = document.getElementById('avatarStatus');
const avatarVideo = document.getElementById('avatarVideo');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettings = document.getElementById('closeSettings');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeWebSocket();
    setupEventListeners();
    adjustTextareaHeight();
});

// WebSocket Connection
function initializeWebSocket() {
    updateAvatarStatus('Connecting to server...');

    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
        console.log('WebSocket connected');
        isConnected = true;
        updateAvatarStatus('Connected');
    };

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        handleWebSocketMessage(message);
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        updateAvatarStatus('Connection error');
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected');
        isConnected = false;
        updateAvatarStatus('Disconnected - Reconnecting...');

        // Reconnect after 3 seconds
        setTimeout(initializeWebSocket, 3000);
    };
}

function handleWebSocketMessage(message) {
    console.log('Received message:', message);

    switch (message.type) {
        case 'connected':
            updateAvatarStatus('Ready');
            initializeAvatar(message.avatarConfig);
            break;

        case 'thinking':
            addMessage('system', message.message, true);
            break;

        case 'response':
            removeThinkingMessage();
            addMessage('assistant', message.data.answer);
            displaySources(message.data.sources);
            break;

        case 'avatar_speak':
            if (speakerBtn.classList.contains('active')) {
                speakWithAvatar(message.data.text, message.data.emotion);
            }
            break;

        case 'error':
            removeThinkingMessage();
            addMessage('system', `Error: ${message.error}`);
            break;

        case 'pong':
            // Heartbeat response
            break;
    }
}

// Event Listeners
function setupEventListeners() {
    // Send message
    sendBtn.addEventListener('click', sendMessage);

    // Enter to send, Shift+Enter for newline
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Auto-resize textarea
    chatInput.addEventListener('input', adjustTextareaHeight);

    // Voice controls
    micBtn.addEventListener('click', toggleVoiceInput);
    speakerBtn.addEventListener('click', toggleSpeaker);

    // Settings
    settingsBtn.addEventListener('click', () => {
        settingsModal.style.display = 'flex';
    });

    closeSettings.addEventListener('click', () => {
        settingsModal.style.display = 'none';
    });

    // Close modal on outside click
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            settingsModal.style.display = 'none';
        }
    });

    // Heartbeat
    setInterval(() => {
        if (isConnected) {
            ws.send(JSON.stringify({ type: 'ping' }));
        }
    }, 30000);
}

// Send Message
function sendMessage() {
    const message = chatInput.value.trim();

    if (!message || !isConnected) {
        return;
    }

    // Add user message to UI
    addMessage('user', message);

    // Send to server
    ws.send(JSON.stringify({
        type: 'chat',
        data: { message }
    }));

    // Clear input
    chatInput.value = '';
    adjustTextareaHeight();
}

// Add Message to Chat
function addMessage(role, content, isThinking = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    if (isThinking) {
        messageDiv.classList.add('thinking');
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = formatMessage(content);

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function formatMessage(content) {
    // Simple markdown-like formatting
    let formatted = content
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');

    return formatted;
}

function removeThinkingMessage() {
    const thinkingMessages = chatMessages.querySelectorAll('.message.thinking');
    thinkingMessages.forEach(msg => msg.remove());
}

function displaySources(sources) {
    if (!sources || sources.length === 0) {
        return;
    }

    const sourcesDiv = document.createElement('div');
    sourcesDiv.className = 'message system';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';

    let sourcesHtml = '<p><strong>Sources:</strong></p><ul>';
    sources.forEach(source => {
        sourcesHtml += `<li>${source.id} (relevance: ${(source.relevance * 100).toFixed(0)}%)</li>`;
    });
    sourcesHtml += '</ul>';

    contentDiv.innerHTML = sourcesHtml;
    sourcesDiv.appendChild(contentDiv);
    chatMessages.appendChild(sourcesDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Voice Input
async function toggleVoiceInput() {
    if (isRecording) {
        stopVoiceInput();
    } else {
        startVoiceInput();
    }
}

function startVoiceInput() {
    // Check browser support
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Voice input is not supported in your browser');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
        isRecording = true;
        micBtn.classList.add('recording');
        updateAvatarStatus('Listening...');
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        chatInput.value = transcript;
        adjustTextareaHeight();
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        stopVoiceInput();
    };

    recognition.onend = () => {
        stopVoiceInput();
    };

    recognition.start();
    speechRecognizer = recognition;
}

function stopVoiceInput() {
    if (speechRecognizer) {
        speechRecognizer.stop();
        speechRecognizer = null;
    }

    isRecording = false;
    micBtn.classList.remove('recording');
    updateAvatarStatus('Ready');
}

// Speaker Toggle
function toggleSpeaker() {
    speakerBtn.classList.toggle('active');
}

// Avatar
function initializeAvatar(config) {
    console.log('Initializing avatar with config:', config);

    // In a production environment, you would initialize the Azure Avatar SDK here
    // For now, we'll show the placeholder
    updateAvatarStatus('Avatar ready');
}

async function speakWithAvatar(text, emotion = 'friendly') {
    if (isSpeaking) {
        return;
    }

    isSpeaking = true;
    updateAvatarStatus('Speaking...');

    // Use Web Speech API for basic TTS
    // In production, you would use Azure Avatar TTS
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        utterance.onend = () => {
            isSpeaking = false;
            updateAvatarStatus('Ready');
        };

        utterance.onerror = () => {
            isSpeaking = false;
            updateAvatarStatus('Ready');
        };

        window.speechSynthesis.speak(utterance);
    } else {
        isSpeaking = false;
        updateAvatarStatus('Ready');
    }
}

function updateAvatarStatus(status) {
    avatarStatus.textContent = status;
}

// Utilities
function adjustTextareaHeight() {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 150) + 'px';
}

// API Calls
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options,
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API call error:', error);
        throw error;
    }
}

// Export for debugging
window.app = {
    sendMessage,
    apiCall,
    ws,
};
