document.addEventListener('DOMContentLoaded', async () => {
    const form = document.querySelector('form');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const messageDiv = document.getElementById('message');
        
        if (document.getElementById('fullName')) {
            const fullName = document.getElementById('fullName').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirm = document.getElementById('confirm').value;
            
            if (password !== confirm) {
                showMessage('Passwords do not match', 'error', messageDiv);
                return;
            }
            
            const result = await register(fullName, email, password);
            if (result && result.access_token) {
                localStorage.setItem('token', result.access_token);
                showMessage('Registration successful!', 'success', messageDiv);
                setTimeout(() => redirectToDashboard(), 1500);
            } else {
                showMessage('Registration failed', 'error', messageDiv);
            }
        } else {
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            const result = await login(email, password);
            if (result && result.access_token) {
                localStorage.setItem('token', result.access_token);
                showMessage('Login successful!', 'success', messageDiv);
                setTimeout(() => redirectToDashboard(), 1500);
            } else {
                showMessage('Invalid email or password', 'error', messageDiv);
            }
        }
    });
});

async function redirectToDashboard() {
    const user = await getCurrentUser();
    if (user) {
        if (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER') {
            window.location.href = '/admin/';
        } else {
            window.location.href = '/user/';
        }
    } else {
        window.location.href = '/login.html';
    }
}

function showMessage(msg, type, element) {
    element.className = `message ${type}`;
    element.textContent = msg;
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}

async function toggleAdminPanel() {
    const user = await getCurrentUser();
    if (user && (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER')) {
        window.location.href = '/admin.html';
    } else {
        alert('Access denied');
    }
}
