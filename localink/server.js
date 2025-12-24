const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '.'))); // Serve static files

const DB_FILE = path.join(__dirname, 'db', 'users.json');

// Ensure DB directory exists
if (!fs.existsSync(path.join(__dirname, 'db'))) {
    fs.mkdirSync(path.join(__dirname, 'db'));
}
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([]));
}

// --- Auth Routes ---

app.post('/api/signup', (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password required' });
    }

    const users = JSON.parse(fs.readFileSync(DB_FILE));
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ message: 'User already exists' });
    }

    users.push({ id: Date.now(), email, password, name }); // In prod, hash password!
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2));
    res.json({ message: 'Signup successful', success: true });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const users = JSON.parse(fs.readFileSync(DB_FILE));
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        res.json({ message: 'Login successful', success: true, user: { name: user.name, email: user.email } });
    } else {
        res.status(401).json({ message: 'Invalid credentials', success: false });
    }
});

// --- AI Chatbot Route (Mock) ---

const SERVICES = [
    "Salon for Women", "Salon for Men", "AC Service", "Cleaning", "Electrician", "Plumber", "Carpenter"
];

app.post('/api/chat', (req, res) => {
    const { message } = req.body;
    const lowerMsg = message.toLowerCase();

    let reply = "I can help you find services. Try asking for 'plumber' or 'salon'.";
    let suggestedServices = [];

    if (lowerMsg.includes("hello") || lowerMsg.includes("hi")) {
        reply = "Hello! How can I help you today?";
    } else {
        suggestedServices = SERVICES.filter(s => lowerMsg.includes(s.toLowerCase().split(' ')[0]));
        if (suggestedServices.length > 0) {
            reply = `I found some services for you: ${suggestedServices.join(', ')}`;
        } else {
            reply = "I'm not sure about that. We offer: " + SERVICES.join(', ');
        }
    }

    res.json({ reply });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
