document.addEventListener('DOMContentLoaded', async () => {
    await loadUserDashboard();
});

async function loadUserDashboard() {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }

    // Check if user is admin - redirect to admin panel
    if (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER') {
        window.location.href = '/admin/';
        return;
    }

    const userName = user.full_name || user.email || 'User';
    document.getElementById('userName').textContent = userName;

    // Load contests
    await loadContests();
}

async function loadContests() {
    const contests = await getContests();
    const grid = document.getElementById('contestsGrid');
    
    if (!contests || contests.length === 0) {
        grid.innerHTML = '<p>No contests available at the moment.</p>';
        return;
    }

    document.getElementById('totalContests').textContent = contests.length;

    const html = contests.map(contest => `
        <div class="contest-card" onclick="goToContest(${contest.id})">
            <div class="contest-header">
                <h3>${contest.title || 'Untitled Contest'}</h3>
                <span class="status">${contest.is_published ? 'Active' : 'Coming Soon'}</span>
            </div>
            <div class="contest-body">
                <p>${(contest.description || 'No description available').substring(0, 150)}...</p>
            </div>
            <div class="contest-footer">
                <span class="contest-badge">${contest.join_type || 'OPEN'}</span>
                <button class="btn btn-primary btn-sm" style="padding: 6px 12px; font-size: 12px;">View Details →</button>
            </div>
        </div>
    `).join('');

    grid.innerHTML = html;
}

function goToContest(contestId) {
    window.location.href = `contest.html?id=${contestId}`;
}

async function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}
