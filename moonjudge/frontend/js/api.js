let API_URL = window.location.origin.replace(':3000', ':8765');

async function apiCall(method, endpoint, data = null) {
    const token = localStorage.getItem('token');  // Get fresh token each time
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        
        if (!response.ok && response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login.html';
            return null;
        }
        
        const text = await response.text();
        if (!text) return null;
        return JSON.parse(text);
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

async function getCurrentUser() {
    return await apiCall('GET', '/users/me');
}

async function register(fullName, email, password) {
    return await apiCall('POST', '/auth/register', {
        full_name: fullName,
        email,
        password
    });
}

async function login(email, password) {
    return await apiCall('POST', '/auth/login', {
        email,
        password
    });
}

async function getContests() {
    return await apiCall('GET', '/contests/');
}

async function getContest(contestId) {
    return await apiCall('GET', `/contests/${contestId}`);
}

async function createContest(title, description, joinType, password = null) {
    return await apiCall('POST', '/contests/', {
        title,
        description,
        join_type: joinType,
        password
    });
}

async function joinContest(contestId, password = null) {
    const body = {};
    if (password) body.password = password;
    return await apiCall('POST', `/contests/${contestId}/join`, body);
}

async function publishContest(contestId) {
    return await apiCall('POST', `/contests/${contestId}/publish`, {});
}

async function getProblems(contestId) {
    return await apiCall('GET', `/contests/${contestId}/problems`);
}

async function getContestProblems(contestId) {
    return await apiCall('GET', `/contests/${contestId}/problems`);
}

async function getProblem(problemId) {
    return await apiCall('GET', `/problems/${problemId}`);
}

async function addProblem(contestId, title, description, points, timeLimit, memoryLimit) {
    return await apiCall('POST', `/contests/${contestId}/problems`, {
        title,
        description,
        points,
        time_limit: timeLimit,
        memory_limit: memoryLimit
    });
}

async function createProblem(contestId, title, description, difficulty, timeLimit, memoryLimit) {
    // Backend doesn't support difficulty field, using points based on difficulty
    const pointsMap = { 'easy': 100, 'medium': 200, 'hard': 300 };
    const points = pointsMap[difficulty] || 100;
    
    return await apiCall('POST', `/contests/${contestId}/problems`, {
        title,
        description,
        points,
        time_limit: timeLimit,
        memory_limit: memoryLimit
    });
}

async function submitCode(problemId, contestId, code, language = 'cpp') {
    return await apiCall('POST', '/submissions/', {
        problem_id: problemId,
        contest_id: contestId,
        code,
        language
    });
}

async function runCode(problemId, contestId, code, language = 'cpp') {
    return await apiCall('POST', '/submissions/run', {
        problem_id: problemId,
        contest_id: contestId,
        code,
        language
    });
}

async function getSubmission(submissionId) {
    return await apiCall('GET', `/submissions/${submissionId}`);
}

async function getUsers() {
    return await apiCall('GET', '/users/');
}

async function banUser(userId, ban) {
    return await apiCall('PUT', `/users/${userId}`, { is_banned: ban });
}

async function updateUser(userId, updates) {
    return await apiCall('PUT', `/users/${userId}`, updates);
}

async function getLeaderboard(contestId) {
    return await apiCall('GET', `/contests/${contestId}/leaderboard`);
}

async function getLogs() {
    return await apiCall('GET', '/logs/');
}
