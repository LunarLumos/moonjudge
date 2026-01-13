let currentContestId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }
    
    document.getElementById('userInfo').innerHTML = `${user.full_name}<br><small>${user.role}</small>`;
    
    if (user.role === 'SUPER_ADMIN' || user.role === 'CONTEST_MANAGER') {
        document.getElementById('adminToggle').style.display = 'block';
        document.getElementById('createBtn').style.display = 'block';
    }
    
    document.getElementById('createBtn').addEventListener('click', () => {
        openCreateContestModal();
    });
    
    document.getElementById('searchInput').addEventListener('input', (e) => {
        filterContests(e.target.value);
    });
    
    await loadContests();
    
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

async function loadContests() {
    const contests = await getContests();
    if (contests) {
        displayContests(contests);
    }
}

function displayContests(contests) {
    const html = contests.map(c => `
        <div class="contest-card" data-contest="${c.id}">
            <h3>${c.title}</h3>
            <p>${c.description.substring(0, 100)}...</p>
            <div style="display:flex; gap:10px; margin-bottom:15px;">
                <span class="contest-badge">${c.join_type}</span>
                <span class="contest-badge">${c.is_published ? '✓ Published' : '○ Draft'}</span>
            </div>
            <button class="btn btn-primary" onclick="openJoinModal(${c.id})">Join Contest</button>
            <button class="btn btn-secondary" onclick="viewContest(${c.id})" style="margin-left:10px;">View</button>
        </div>
    `).join('');
    
    document.getElementById('contestsList').innerHTML = html;
}

function filterContests(query) {
    document.querySelectorAll('[data-contest]').forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        card.style.display = title.includes(query.toLowerCase()) ? 'block' : 'none';
    });
}

function openJoinModal(contestId) {
    currentContestId = contestId;
    const modal = document.getElementById('joinModal');
    const contest = getContestData(contestId);
    
    let form = `
        <form onsubmit="submitJoinContest(event)">
    `;
    
    if (contest && contest.join_type === 'PASSWORD_PROTECTED') {
        form += `
            <div class="form-group">
                <label>Contest Password</label>
                <input type="password" id="joinPassword" required>
            </div>
        `;
    }
    
    form += `
        <button type="submit" class="btn btn-primary">Join</button>
    </form>
    `;
    
    document.getElementById('joinFormContainer').innerHTML = form;
    modal.style.display = 'block';
}

async function submitJoinContest(e) {
    e.preventDefault();
    
    let password = null;
    const pwInput = document.getElementById('joinPassword');
    if (pwInput) {
        password = pwInput.value;
    }
    
    const result = await joinContest(currentContestId, password);
    if (result) {
        document.getElementById('joinModal').style.display = 'none';
        alert('Successfully joined contest!');
        await loadContests();
    } else {
        alert('Failed to join contest');
    }
}

async function viewContest(contestId) {
    window.location.href = `contest.html?id=${contestId}`;
}

function openCreateContestModal() {
    alert('Contest creation coming soon');
}

function getContestData(contestId) {
    const card = document.querySelector(`[data-contest="${contestId}"]`);
    if (!card) return null;
    
    return {
        title: card.querySelector('h3').textContent,
        description: card.querySelector('p').textContent
    };
}
