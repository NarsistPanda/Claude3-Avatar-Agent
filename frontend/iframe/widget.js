// Configuration
const getApiBase = () => {
    // Support for configurable API endpoint
    const scriptTag = document.currentScript || document.querySelector('script[src*="widget.js"]');
    return scriptTag?.getAttribute('data-api-base') || window.location.origin;
};

const API_BASE = getApiBase();
const WS_URL = `ws://${new URL(API_BASE).host}/ws`;

// State
let ws = null;
let isOpen = false;
let isConnected = false;

// Elements
const widgetContainer = document.getElementById('avatarWidget');
const widgetToggle = document.getElementById('widgetToggle');
const widgetContent = document.querySelector('.widget-content');
const widgetMessages = document.getElementById('widgetMessages');
const widgetInputField = document.getElementById('widgetInputField');
const widgetSendBtn = document.getElementById('widgetSendBtn');
const minimizeBtn = document.getElementById('minimizeBtn');
const widgetStatus = document.getElementById('widgetStatus');
const notificationBadge = document.getElementById('notificationBadge');
const iconAvatar = document.querySelector('.icon-avatar');
const iconClose = document.querySelector('.icon-close');

// Quick actions
const quickActions = document.querySelectorAll('.quick-action');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    initializeWebSocket();
    loadPosition();
});

// Event Listeners
function setupEventListeners() {
    // Toggle widget
    widgetToggle.addEventListener('click', toggleWidget);
    minimizeBtn.addEventListener('click', closeWidget);

    // Send message
    widgetSendBtn.addEventListener('click', sendMessage);

    widgetInputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    // Quick actions
    quickActions.forEach(action => {
        action.addEventListener('click', () => {
            const actionType = action.getAttribute('data-action');
            handleQuickAction(actionType);
        });
    });
}

// WebSocket
function initializeWebSocket() {
    updateStatus('Connecting...');

    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
        console.log('Widget WebSocket connected');
        isConnected = true;
        updateStatus('Online');
    };

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        handleWebSocketMessage(message);
    };

    ws.onerror = (error) => {
        console.error('Widget WebSocket error:', error);
        updateStatus('Connection error');
    };

    ws.onclose = () => {
        console.log('Widget WebSocket disconnected');
        isConnected = false;
        updateStatus('Offline');

        // Reconnect after 3 seconds
        setTimeout(initializeWebSocket, 3000);
    };
}

function handleWebSocketMessage(message) {
    console.log('Widget received:', message);

    switch (message.type) {
        case 'connected':
            updateStatus('Online');
            break;

        case 'thinking':
            addTypingIndicator();
            break;

        case 'response':
            removeTypingIndicator();
            addBotMessage(message.data.answer);
            showNotification();
            break;

        case 'error':
            removeTypingIndicator();
            addBotMessage(`Error: ${message.error}`);
            break;
    }
}

// Widget Controls
function toggleWidget() {
    if (isOpen) {
        closeWidget();
    } else {
        openWidget();
    }
}

function openWidget() {
    isOpen = true;
    widgetContainer.classList.remove('minimized');
    widgetContent.style.display = 'flex';
    iconAvatar.style.display = 'none';
    iconClose.style.display = 'block';
    notificationBadge.style.display = 'none';
    widgetInputField.focus();
}

function closeWidget() {
    isOpen = false;
    widgetContainer.classList.add('minimized');
    widgetContent.style.display = 'none';
    iconAvatar.style.display = 'block';
    iconClose.style.display = 'none';
}

// Messages
function sendMessage() {
    const message = widgetInputField.value.trim();

    if (!message || !isConnected) {
        return;
    }

    // Add user message
    addUserMessage(message);

    // Send to server
    ws.send(JSON.stringify({
        type: 'chat',
        data: { message }
    }));

    // Clear input
    widgetInputField.value = '';
}

function addUserMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message user';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = text;

    messageDiv.appendChild(bubble);
    widgetMessages.appendChild(messageDiv);
    scrollToBottom();
}

function addBotMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = formatMessage(text);

    messageDiv.appendChild(bubble);
    widgetMessages.appendChild(messageDiv);
    scrollToBottom();
}

function addTypingIndicator() {
    // Remove existing typing indicator
    removeTypingIndicator();

    const messageDiv = document.createElement('div');
    messageDiv.className = 'message typing bot';
    messageDiv.id = 'typingIndicator';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';

    bubble.appendChild(indicator);
    messageDiv.appendChild(bubble);
    widgetMessages.appendChild(messageDiv);
    scrollToBottom();
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

function formatMessage(text) {
    return text
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

function scrollToBottom() {
    widgetMessages.scrollTop = widgetMessages.scrollHeight;
}

// Quick Actions
function handleQuickAction(action) {
    let message = '';

    switch (action) {
        case 'help':
            message = 'What can you help me with?';
            break;
        case 'email':
            message = 'Show me my recent emails';
            break;
        case 'research':
            message = 'I need help researching a topic';
            break;
    }

    if (message) {
        widgetInputField.value = message;
        sendMessage();
    }
}

// Utilities
function updateStatus(status) {
    widgetStatus.textContent = status;
}

function showNotification() {
    if (!isOpen) {
        notificationBadge.style.display = 'flex';
        notificationBadge.textContent = '1';
    }
}

// Position Configuration
function loadPosition() {
    // Check for position configuration
    const scriptTag = document.currentScript || document.querySelector('script[src*="widget.js"]');
    const position = scriptTag?.getAttribute('data-position');

    if (position) {
        widgetContainer.classList.add(`position-${position}`);
    }
}

// Export for parent page customization
window.AvatarWidget = {
    open: openWidget,
    close: closeWidget,
    sendMessage: (text) => {
        widgetInputField.value = text;
        sendMessage();
    },
    isOpen: () => isOpen,
    isConnected: () => isConnected,
};
