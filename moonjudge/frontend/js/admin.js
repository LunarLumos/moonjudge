document.addEventListener('DOMContentLoaded', async () => {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'CONTEST_MANAGER')) {
        window.location.href = '/dashboard.html';
        return;
    }
    
    document.getElementById('userInfo').innerHTML = `${user.full_name}<br><small>${user.role}</small>`;
    
    await loadAdminDashboard();
    
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
});

async function loadAdminDashboard() {
    await loadUsers();
    await loadAdminContests();
    await loadLogs();
}

async function loadUsers() {
    const users = await getUsers();
    if (users) {
        const html = users.map(u => `
            <tr>
                <td>${u.email}</td>
                <td>${u.full_name}</td>
                <td>${u.role}</td>
                <td><span class="contest-badge">${u.is_banned ? 'Banned' : 'Active'}</span></td>
                <td>
                    <button class="btn btn-secondary" onclick="editUser(${u.id})">Edit</button>
                </td>
            </tr>
        `).join('');
        
        document.getElementById('usersTableBody').innerHTML = html;
    }
}

async function loadAdminContests() {
    const contests = await getContests();
    if (contests) {
        const html = contests.map(c => `
            <div class="contest-card">
                <h3>${c.title}</h3>
                <p>${c.description.substring(0, 100)}...</p>
                <span class="contest-badge">${c.join_type}</span>
                <button class="btn btn-secondary" onclick="manageContest(${c.id})">Manage</button>
            </div>
        `).join('');
        
        document.getElementById('adminContestsList').innerHTML = html;
    }
}

async function loadLogs() {
    const logs = await getLogs();
    if (logs) {
        const html = logs.slice(0, 50).map(l => `
            <tr>
                <td>${l.user_id || 'System'}</td>
                <td>${l.action}</td>
                <td>${l.resource}</td>
                <td>${l.ip_address || '-'}</td>
                <td>${new Date(l.created_at).toLocaleString()}</td>
            </tr>
        `).join('');
        
        document.getElementById('logsTableBody').innerHTML = html;
    }
}

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(`${tab}Tab`).classList.add('active');
}

function openUserModal() {
    document.getElementById('userModal').style.display = 'block';
}

function editUser(userId) {
    openUserModal();
}

function openContestModal() {
    document.getElementById('contestModal').style.display = 'block';
}

function manageContest(contestId) {
    alert(`Managing contest ${contestId}`);
}
