document.addEventListener('DOMContentLoaded', async () => {
    await loadDashboard();
});

async function loadDashboard() {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }
    
    console.log('User loaded:', user);
    console.log('User role:', user.role);
    document.getElementById('userInfo').innerHTML = `${user.full_name}<br><small>${user.role}</small>`;
    
    // Redirect admins to admin panel
    console.log('Checking role:', user.role);
    if (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER') {
        console.log('Redirecting to admin panel...');
        window.location.href = '/admin.html';
        return;
    }
    
    const contests = await getContests();
    if (contests) {
        document.getElementById('totalContests').textContent = contests.length;
        
        const recentContests = contests.slice(0, 3);
        const html = recentContests.map(c => `
            <div class="contest-card" onclick="window.location.href='contest.html?id=${c.id}'">
                <h3>${c.title}</h3>
                <p>${c.description.substring(0, 100)}...</p>
                <span class="contest-badge">${c.join_type}</span>
            </div>
        `).join('');
        
        document.getElementById('recentContests').innerHTML = html;
    }
}
