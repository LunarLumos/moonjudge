document.addEventListener('DOMContentLoaded', async () => {
    await loadAdminDashboard();
});

async function loadAdminDashboard() {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }

    // Check if user is admin
    if (user.role !== 'SUPER_ADMIN' && user.role !== 'CONTEST_MANAGER') {
        window.location.href = '/user/';
        return;
    }

    document.getElementById('userName').textContent = user.full_name || user.email || 'Admin';
    document.getElementById('userRole').textContent = user.role || 'ADMIN';

    // Load initial data
    await loadDashboardStats();
    await loadUsers();
    await loadContests();
    await loadLogs();
    await loadContestSelectOptions();
}

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    
    // Add active class to clicked nav link
    event.target.classList.add('active');
}

async function loadDashboardStats() {
    const users = await getUsers();
    const contests = await getContests();
    const logs = await getLogs();
    
    if (users) {
        document.getElementById('totalUsers').textContent = users.length;
    }
    
    if (contests) {
        document.getElementById('activeContests').textContent = contests.length;
    }
    
    // Calculate total problems and submissions
    let totalProblems = 0;
    let totalSubmissions = 0;
    
    if (contests) {
        for (const contest of contests) {
            const problems = await getContestProblems(contest.id);
            if (problems) totalProblems += problems.length;
        }
    }
    
    document.getElementById('totalProblems').textContent = totalProblems;
    document.getElementById('totalSubmissions').textContent = logs ? logs.length : 0;
}

async function loadUsers() {
    const users = await getUsers();
    const table = document.getElementById('usersTable');
    
    if (!users || users.length === 0) {
        table.innerHTML = '<tr><td colspan="6" class="text-center">No users found</td></tr>';
        return;
    }
    
    table.innerHTML = users.map(user => `
        <tr>
            <td>${user.id || 'N/A'}</td>
            <td>${user.full_name || 'No Name'}</td>
            <td>${user.email || 'N/A'}</td>
            <td><span class="badge badge-primary">${user.role || 'PARTICIPANT'}</span></td>
            <td>${user.is_banned ? '<span class="badge badge-danger">Banned</span>' : '<span class="badge badge-success">Active</span>'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary" onclick="editUser(${user.id})">Edit</button>
                    <button class="btn ${user.is_banned ? 'btn-success' : 'btn-danger'}" onclick="toggleBanUser(${user.id}, ${user.is_banned})">
                        ${user.is_banned ? 'Unban' : 'Ban'}
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function loadContests() {
    const contests = await getContests();
    const table = document.getElementById('contestsTable');
    
    if (!contests) {
        table.innerHTML = '<tr><td colspan="6" class="text-center">Failed to load contests</td></tr>';
        return;
    }
    
    let html = '';
    for (const contest of contests) {
        const problems = await getContestProblems(contest.id);
        html += `
            <tr>
                <td>${contest.id}</td>
                <td>${contest.title}</td>
                <td><span class="badge badge-primary">${contest.is_published ? 'Published' : 'Draft'}</span></td>
                <td>${problems ? problems.length : 0}</td>
                <td>${contest.join_type}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="editContest(${contest.id})">Edit</button>
                        ${!contest.is_published ? `<button class="btn btn-success" onclick="publishContestAction(${contest.id})">Publish</button>` : ''}
                        <button class="btn btn-primary" onclick="manageProblems(${contest.id})">Problems</button>
                    </div>
                </td>
            </tr>
        `;
    }
    table.innerHTML = html;
}

async function loadLogs() {
    const logs = await getLogs();
    const table = document.getElementById('logsTable');
    
    if (!logs) {
        table.innerHTML = '<tr><td colspan="4" class="text-center">Failed to load logs</td></tr>';
        return;
    }
    
    table.innerHTML = logs.slice(0, 20).map(log => `
        <tr>
            <td>${new Date(log.created_at).toLocaleString()}</td>
            <td>${log.user_id || 'System'}</td>
            <td>${log.action}</td>
            <td>${log.resource}</td>
        </tr>
    `).join('');
}

async function loadContestSelectOptions() {
    const contests = await getContests();
    const select = document.getElementById('contestSelect');
    
    if (contests) {
        select.innerHTML = '<option value="">Select a contest...</option>' + 
            contests.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
    }
}

async function createNewContest(event) {
    event.preventDefault();
    
    const title = document.getElementById('contestTitle').value;
    const description = document.getElementById('contestDescription').value;
    const joinType = document.getElementById('contestJoinType').value;
    
    const result = await createContest(title, description, joinType);
    
    if (result) {
        alert('Contest created successfully!');
        document.getElementById('contestForm').reset();
        await loadContests();
        await loadContestSelectOptions();
    } else {
        alert('Failed to create contest');
    }
}

async function createNewProblem(event) {
    event.preventDefault();
    
    const contestId = document.getElementById('contestSelect').value;
    if (!contestId) {
        alert('Please select a contest first');
        return;
    }
    
    const title = document.getElementById('problemTitle').value;
    const description = document.getElementById('problemDescription').value;
    const difficulty = document.getElementById('problemDifficulty').value;
    const timeLimit = document.getElementById('problemTime').value;
    const memoryLimit = document.getElementById('problemMemory').value;
    
    const result = await createProblem(contestId, title, description, difficulty, timeLimit, memoryLimit);
    
    if (result) {
        alert('Problem created successfully!');
        document.getElementById('problemForm').reset();
        await loadProblemsList();
    } else {
        alert('Failed to create problem');
    }
}

async function loadProblemsList() {
    const contestId = document.getElementById('contestSelect').value;
    
    if (!contestId) {
        document.getElementById('problemsCard').style.display = 'none';
        document.getElementById('problemsListCard').style.display = 'none';
        return;
    }
    
    document.getElementById('problemsCard').style.display = 'block';
    document.getElementById('problemsListCard').style.display = 'block';
    
    const problems = await getContestProblems(contestId);
    const problemsList = document.getElementById('problemsList');
    
    if (!problems || problems.length === 0) {
        problemsList.innerHTML = '<p>No problems yet</p>';
        return;
    }
    
    problemsList.innerHTML = problems.map(p => `
        <div class="test-case-item">
            <h4>${p.title}</h4>
            <p><strong>Points:</strong> ${p.points}</p>
            <p><strong>Time Limit:</strong> ${p.time_limit}s</p>
            <p><strong>Memory Limit:</strong> ${p.memory_limit}MB</p>
            <p>${p.description}</p>
            <button class="btn btn-secondary" onclick="editProblem(${p.id})">Edit</button>
            <button class="btn btn-primary" onclick="addTestCase(${p.id})">Add Test Case</button>
        </div>
    `).join('');
}

async function toggleBanUser(userId, isBanned) {
    if (confirm(`Are you sure you want to ${isBanned ? 'unban' : 'ban'} this user?`)) {
        const result = await banUser(userId, !isBanned);
        if (result) {
            await loadUsers();
        } else {
            alert('Failed to update user status');
        }
    }
}

async function publishContestAction(contestId) {
    if (confirm('Are you sure you want to publish this contest?')) {
        const result = await publishContest(contestId);
        if (result) {
            await loadContests();
        } else {
            alert('Failed to publish contest');
        }
    }
}

function editUser(userId) {
    alert('Edit user functionality coming soon!');
}

function editContest(contestId) {
    alert('Edit contest functionality coming soon!');
}

function editProblem(problemId) {
    alert('Edit problem functionality coming soon!');
}

function manageProblems(contestId) {
    document.getElementById('contestSelect').value = contestId;
    switchTab('problems');
    loadProblemsList();
}

function addTestCase(problemId) {
    const input = prompt('Enter test case input:');
    if (!input) return;
    
    const expectedOutput = prompt('Enter expected output:');
    if (!expectedOutput) return;
    
    // TODO: Call API to add test case
    alert('Test case functionality coming soon!');
}

async function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}
