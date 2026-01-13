let problemId = null;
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
    problemId = parseInt(params.get('pid'));
    contestId = parseInt(params.get('cid'));

    if (!problemId || !contestId) {
        alert('Invalid problem or contest');
        window.location.href = 'index.html';
        return;
    }

    await loadProblem();
});

async function loadProblem() {
    const problem = await getProblem(problemId);
    
    if (problem) {
        document.getElementById('problemTitle').textContent = problem.title || 'Problem';
        document.getElementById('problemDescription').textContent = problem.description || 'No description available';
        document.getElementById('timeLimit').textContent = problem.time_limit || 2;
        document.getElementById('memoryLimit').textContent = problem.memory_limit || 256;
        document.getElementById('points').textContent = problem.points || 100;
    } else {
        alert('Problem not found');
        window.location.href = `contest.html?id=${contestId}`;
    }
}

async function runCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    
    if (!code.trim()) {
        alert('Please write some code first!');
        return;
    }

    const panel = document.getElementById('resultPanel');
    panel.style.display = 'block';
    const content = document.getElementById('resultContent');
    content.innerHTML = '<div class="result-item running">Running code...</div>';

    try {
        const result = await apiCall('POST', '/submissions/run', {
            problem_id: problemId,
            contest_id: contestId,
            code,
            language
        });

        if (result) {
            let statusClass = 'passed';
            if (result.status === 'COMPILATION_ERROR' || result.status === 'RUNTIME_ERROR') {
                statusClass = 'failed';
            }

            let html = `<div class="result-item ${statusClass}">
                <strong>Status:</strong> ${result.status}
            </div>`;
            
            if (result.message) {
                html += `<div class="result-item"><strong>Message:</strong><br>${result.message}</div>`;
            }
            
            if (result.test_cases_passed !== undefined) {
                const passedAll = result.test_cases_passed === result.test_cases_total;
                html += `<div class="result-item ${passedAll ? 'passed' : 'failed'}">
                    <strong>Test Cases:</strong> ${result.test_cases_passed}/${result.test_cases_total} passed
                </div>`;
            }
            
            if (result.results && result.results.length > 0) {
                html += '<div class="result-output"><strong>Details:</strong><br>';
                result.results.forEach((r, i) => {
                    html += `Test ${i + 1}: ${r.passed ? '✅ PASS' : '❌ FAIL'}<br>`;
                    if (!r.passed) {
                        html += `Expected: ${r.expected}<br>Got: ${r.actual}<br>`;
                    }
                });
                html += '</div>';
            }
            
            content.innerHTML = html;
        } else {
            content.innerHTML = '<div class="result-item failed">No response from server</div>';
        }
    } catch (error) {
        console.error('Run code error:', error);
        content.innerHTML = `<div class="result-item failed"><strong>Error:</strong> ${error.message || 'Failed to run code'}</div>`;
    }
}

async function submitCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    
    if (!code.trim()) {
        alert('Please write some code first!');
        return;
    }

    if (!confirm('Are you sure you want to submit this solution?')) {
        return;
    }

    try {
        const result = await apiCall('POST', '/submissions/', {
            problem_id: problemId,
            contest_id: contestId,
            code,
            language
        });

        if (result) {
            alert(`✅ Submission #${result.id} received!\n\nStatus: ${result.status}\n\nYour solution has been queued for judging.`);
            
            const panel = document.getElementById('resultPanel');
            panel.style.display = 'block';
            const content = document.getElementById('resultContent');
            content.innerHTML = `
                <div class="result-item passed">
                    <strong>Submission #${result.id}</strong><br>
                    Status: ${result.status}<br>
                    Submitted at: ${new Date().toLocaleString()}
                </div>`;
        }
    } catch (error) {
        alert(`Error submitting code: ${error.message || 'Unknown error'}`);
    }
}

async function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
}
