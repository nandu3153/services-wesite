
// --- Constants ---
const API_URL = 'http://localhost:3000/api';
const MOCK_DB_KEY = 'localink_mock_users';
let map, marker;
let userLocation = null;
let currentUser = null;

const SERVICES = [
    "Salon for Women", "Salon for Men", "AC Service", "Cleaning", "Electrician", "Plumber", "Carpenter"
];

// --- Initialize ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("Localink Loaded");

    // Check local storage for user
    const savedUser = localStorage.getItem('localink_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        updateUIForLogin();
    }
});

// --- UI Toggles ---
function toggleAuthModal() {
    const modal = document.getElementById('authModal');
    modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
}

function toggleLocationModal() {
    const modal = document.getElementById('locationModal');
    modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';

    if (modal.style.display === 'flex' && !map) {
        setTimeout(initMap, 200);
    }
}

function toggleChat() {
    const chatBody = document.getElementById('chatbot-body');
    const icon = document.getElementById('chat-toggle-icon');

    if (chatBody.style.display === 'flex') {
        chatBody.style.display = 'none';
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-up');
    } else {
        chatBody.style.display = 'flex';
        icon.classList.remove('fa-chevron-up');
        icon.classList.add('fa-chevron-down');
    }
}

// --- Auth Logic ---
let isLoginMode = true;

function switchAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('authTitle').innerText = isLoginMode ? 'Login' : 'Sign Up';
    document.getElementById('nameField').style.display = isLoginMode ? 'none' : 'block';
    document.getElementById('authSubmitBtn').innerText = isLoginMode ? 'Login' : 'Sign Up';
    document.getElementById('toggleAuthText').innerHTML = isLoginMode ?
        `Don't have an account? <a href="#" onclick="switchAuthMode()">Sign Up</a>` :
        `Already have an account? <a href="#" onclick="switchAuthMode()">Login</a>`;
}

// --- MOCK BACKEND FUNCTION ---
function mockApiCall(endpoint, body) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log("Using Mock Backend for:", endpoint);

            if (endpoint === '/login') {
                const users = JSON.parse(localStorage.getItem(MOCK_DB_KEY) || '[]');
                const user = users.find(u => u.email === body.email && u.password === body.password);
                if (user) {
                    resolve({ success: true, message: "Login successful (Mock Mode)", user: { name: user.name, email: user.email } });
                } else {
                    resolve({ success: false, message: "Invalid credentials (Mock Mode)" });
                }
            } else if (endpoint === '/signup') {
                const users = JSON.parse(localStorage.getItem(MOCK_DB_KEY) || '[]');
                if (users.find(u => u.email === body.email)) {
                    resolve({ success: false, message: "User already exists (Mock Mode)" });
                } else {
                    const newUser = { email: body.email, password: body.password, name: body.name };
                    users.push(newUser);
                    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(users));
                    resolve({ success: true, message: "Signup successful (Mock Mode)" });
                }
            } else if (endpoint === '/chat') {
                const lowerMsg = body.message.toLowerCase();
                let reply = "I can help you find services. Try asking for 'plumber' or 'salon'.";
                let suggestedServices = [];

                if (lowerMsg.includes("hello") || lowerMsg.includes("hi")) {
                    reply = "Hello! I am the Localink Virtual Assistant. How can I help?";
                } else {
                    suggestedServices = SERVICES.filter(s => lowerMsg.includes(s.toLowerCase().split(' ')[0]));
                    if (suggestedServices.length > 0) {
                        reply = `I found these services for you: ${suggestedServices.join(', ')}`;
                    } else {
                        reply = "I'm not sure. We offer: " + SERVICES.join(', ');
                    }
                }
                resolve({ reply });
            }
        }, 500);
    });
}
// ----------------------------

document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const name = document.getElementById('name').value;

    const endpoint = isLoginMode ? '/login' : '/signup';
    const body = isLoginMode ? { email, password } : { email, password, name };

    try {
        let data;
        try {
            // Attempt Fetch
            const res = await fetch(`${API_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            data = await res.json();
        } catch (serverError) {
            // Fallback
            data = await mockApiCall(endpoint, body);
        }

        if (data.success) {
            alert(data.message);
            if (data.user) {
                currentUser = data.user;
                localStorage.setItem('localink_user', JSON.stringify(currentUser));
                updateUIForLogin();
            } else {
                if (!isLoginMode) switchAuthMode();
            }
            toggleAuthModal();
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error(err);
        alert("Unexpected error.");
    }
});

function updateUIForLogin() {
    if (currentUser) {
        document.getElementById('loginBtn').style.display = 'none';

        const greet = document.getElementById('userGreeting');
        greet.innerText = `Hello, ${currentUser.name || 'User'}`;
        greet.style.display = 'inline-block';

        document.getElementById('logoutBtn').style.display = 'inline-block';
    } else {
        document.getElementById('loginBtn').style.display = 'inline-block';
        document.getElementById('userGreeting').style.display = 'none';
        document.getElementById('logoutBtn').style.display = 'none';
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('localink_user');
    updateUIForLogin();
    alert("You have been logged out.");
}

// --- Location Logic ---
function initMap() {
    const defaultLat = 28.6139;
    const defaultLng = 77.2090;

    map = L.map('map').setView([defaultLat, defaultLng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

    marker.on('dragend', function (event) {
        const position = marker.getLatLng();
        userLocation = { lat: position.lat, lng: position.lng };
        updateLocationDisplay(position.lat, position.lng);
    });

    map.on('click', function (e) {
        marker.setLatLng(e.latlng);
        userLocation = { lat: e.latlng.lat, lng: e.latlng.lng };
        updateLocationDisplay(e.latlng.lat, e.latlng.lng);
    });
}

function useCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                userLocation = { lat: latitude, lng: longitude };

                if (map) {
                    map.setView([latitude, longitude], 15);
                    marker.setLatLng([latitude, longitude]);
                }
                updateLocationDisplay(latitude, longitude);
            },
            (error) => {
                alert("Error getting location: " + error.message);
            }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
}

function updateLocationDisplay(lat, lng) {
    document.getElementById('selectedLocationDisplay').innerText = `Selected: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function confirmLocation() {
    if (userLocation) {
        document.getElementById('locationText').innerText = "Location Set";
        toggleLocationModal();
    } else {
        alert("Please select a location first.");
    }
}

// --- Chatbot Logic ---
function sendMessage() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (!msg) return;

    appendMessage(msg, 'user-message');
    input.value = '';

    fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg })
    })
        .then(res => res.json())
        .then(data => {
            appendMessage(data.reply, 'bot-message');
        })
        .catch(async (err) => {
            const data = await mockApiCall('/chat', { message: msg });
            appendMessage(data.reply, 'bot-message');
        });
}

function appendMessage(text, className) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `message ${className}`;
    div.innerText = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}
