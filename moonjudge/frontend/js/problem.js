let problemId = null;
let contestId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }
    
    const userName = user.full_name || user.email || 'User';
    const userRole = user.role || 'PARTICIPANT';
    document.getElementById('userInfo').innerHTML = `${userName}<br><small>${userRole}</small>`;
    
    const params = new URLSearchParams(window.location.search);
    problemId = parseInt(params.get('pid'));
    contestId = parseInt(params.get('cid'));
    
    if (!problemId || !contestId) {
        alert('Invalid problem or contest');
        window.location.href = '/dashboard.html';
        return;
    }
    
    await loadProblem();
});

async function loadProblem() {
    const problem = await getProblem(problemId);
    
    if (problem) {
        document.getElementById('problemTitle').textContent = problem.title || 'Problem';
        document.getElementById('problemDesc').textContent = problem.description || 'No description available';
        document.getElementById('timeLimit').textContent = problem.time_limit || 2;
        document.getElementById('memLimit').textContent = problem.memory_limit || 256;
        document.getElementById('pointsValue').textContent = problem.points || 100;
    }
}

async function runCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    
    if (!code.trim()) {
        alert('Please write some code');
        return;
    }
    
    console.log('Running code with:', { problemId, contestId, language, codeLength: code.length });
    
    const panel = document.getElementById('resultPanel');
    panel.style.display = 'block';
    const content = document.getElementById('resultContent');
    content.innerHTML = '<div>Running code...</div>';
    
    try {
        const result = await apiCall('POST', '/submissions/run', {
            problem_id: problemId,
            contest_id: contestId,
            code,
            language
        });
        
        console.log('Run result:', result);
        
        if (result) {
            let html = `<div><strong>Status:</strong> ${result.status}</div>`;
            if (result.message) {
                html += `<div><strong>Message:</strong> ${result.message}</div>`;
            }
            if (result.test_cases_passed !== undefined) {
                html += `<div><strong>Test Cases:</strong> ${result.test_cases_passed}/${result.test_cases_total} passed</div>`;
            }
            if (result.results && result.results.length > 0) {
                html += '<div><strong>Details:</strong><pre>' + result.results.map((r, i) => 
                    `Test ${i+1}: ${r.passed ? 'PASS' : 'FAIL'}\nExpected: ${r.expected}\nGot: ${r.actual}`
                ).join('\n\n') + '</pre></div>';
            }
            content.innerHTML = html;
        } else {
            content.innerHTML = '<div style="color: red;"><strong>Error:</strong> No response from server</div>';
        }
    } catch (error) {
        console.error('Run code error:', error);
        content.innerHTML = `<div style="color: red;"><strong>Error:</strong> ${error.message || 'Failed to run code'}</div>`;
    }
}

async function submitCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    
    if (!code.trim()) {
        alert('Please write some code');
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
            alert(`Submission #${result.id} received!\n\nStatus: ${result.status}\n\nYour solution will be judged and results will appear in your submissions list.`);
            
            // Show result in panel too
            const panel = document.getElementById('resultPanel');
            panel.style.display = 'block';
            const content = document.getElementById('resultContent');
            content.innerHTML = `<div><strong>Submission #${result.id}</strong></div><div><strong>Status:</strong> ${result.status}</div><div><strong>Submitted at:</strong> ${new Date().toLocaleString()}</div>`;
        }
    } catch (error) {
        alert(`Error submitting code: ${error.message}`);
    }
}
