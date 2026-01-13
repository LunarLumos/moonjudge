let contestId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }

    // Redirect admins
    if (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER') {
        window.location.href = '/admin/';
        return;
    }

    const userName = user.full_name || user.email || 'User';
    document.getElementById('userName').textContent = userName;

    const params = new URLSearchParams(window.location.search);
    contestId = parseInt(params.get('id'));

    if (!contestId) {
        alert('Invalid contest');
        window.location.href = 'index.html';
        return;
    }

    await loadContest();
    await loadProblems();
});

async function loadContest() {
    const contest = await getContest(contestId);
    
    if (contest) {
        document.getElementById('contestTitle').textContent = contest.title || 'Untitled Contest';
        document.getElementById('contestDescription').textContent = contest.description || 'No description available';
    } else {
        alert('Contest not found');
        window.location.href = 'index.html';
    }
}

async function loadProblems() {
    const problems = await getProblems(contestId);
    const list = document.getElementById('problemsList');
    
    if (!problems || problems.length === 0) {
        list.innerHTML = '<p>No problems available yet.</p>';
        return;
    }

    list.innerHTML = problems.map(problem => `
        <div class="problem-item" onclick="goToProblem(${problem.id})">
            <div class="problem-info">
                <h3>${problem.title}</h3>
                <p>${problem.description ? problem.description.substring(0, 100) + '...' : 'No description'}</p>
            </div>
            <div style="text-align: right;">
                <div style="margin-bottom: 10px;">
                    <strong>${problem.points || 100}</strong> points
                </div>
                <button class="btn btn-primary btn-sm">Solve →</button>
            </div>
        </div>
    `).join('');
}

function goToProblem(problemId) {
    window.location.href = `problem.html?pid=${problemId}&cid=${contestId}`;
}

async function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}
