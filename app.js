/**
 * NICMS Mock Backend & Application Logic
 * Handles authentication, data persistence (localStorage), and business logic.
 */

// --- Constants & Config ---
const ROLES = {
    CORE_TEAM: 'core_team',
    SUPERVISOR: 'supervisor',
    ASSESSOR: 'assessment_officer',
    INTERVENOR: 'intervention_officer',
    WELFARE: 'welfare_officer',
    FOLLOWUP: 'followup_officer'
};

const COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu"];

// Mock Users
const USERS = [
    { id: 1, username: 'admin', password: 'password', role: ROLES.CORE_TEAM, name: 'Dr. Admin', county: 'All' },
    { id: 2, username: 'supervisor', password: 'password', role: ROLES.SUPERVISOR, name: 'Sup. Jane', county: 'Nairobi' }, // Assigned Nairobi
    { id: 3, username: 'assessor', password: 'password', role: ROLES.ASSESSOR, name: 'Off. John', county: 'Nairobi' },
    { id: 4, username: 'intervenor', password: 'password', role: ROLES.INTERVENOR, name: 'Therapist Mary', county: 'Nairobi' },
    { id: 5, username: 'welfare', password: 'password', role: ROLES.WELFARE, name: 'Grace (Welfare)', county: 'Nairobi' },
    { id: 6, username: 'followup', password: 'password', role: ROLES.FOLLOWUP, name: 'Fred (Follow-up)', county: 'Nairobi' }
];

// --- State Management (LocalStorage Wrapper) ---
const DB = {
    init: () => {
        if (!localStorage.getItem('nicms_cases')) localStorage.setItem('nicms_cases', JSON.stringify([]));
        if (!localStorage.getItem('nicms_logs')) localStorage.setItem('nicms_logs', JSON.stringify([]));
    },
    getCases: () => JSON.parse(localStorage.getItem('nicms_cases')),
    saveCase: (newCase) => {
        const cases = DB.getCases();
        const existingIndex = cases.findIndex(c => c.id === newCase.id);
        if (existingIndex >= 0) {
            cases[existingIndex] = newCase;
        } else {
            cases.push(newCase);
        }
        localStorage.setItem('nicms_cases', JSON.stringify(cases));
    },
    getLogs: () => JSON.parse(localStorage.getItem('nicms_logs')),
    addLog: (action, details) => {
        const logs = DB.getLogs();
        const user = Auth.getUser();
        logs.unshift({
            timestamp: new Date().toISOString(),
            user: user ? user.username : 'system',
            role: user ? user.role : 'system',
            action,
            details
        });
        localStorage.setItem('nicms_logs', JSON.stringify(logs));
    }
};

// --- Authentication ---
const Auth = {
    login: (username, password) => {
        const user = USERS.find(u => u.username === username && u.password === password);
        if (user) {
            localStorage.setItem('nicms_user', JSON.stringify(user));
            return true;
        }
        return false;
    },
    logout: () => {
        localStorage.removeItem('nicms_user');
        window.location.href = 'index.html';
    },
    getUser: () => JSON.parse(localStorage.getItem('nicms_user')),
    checkAuth: () => {
        const user = Auth.getUser();
        if (!user) {
            window.location.href = 'index.html';
            return null;
        }
        return user;
    },
    
    // Strict Access Control
    enforceRole: (allowedRoles) => {
        const user = Auth.checkAuth();
        if (!user) return;

        if (!allowedRoles.includes(user.role)) {
            alert("Access Denied: You do not have permission to view this page.");
            Auth.redirectBasedOnRole(); // Send them back to their safe zone
        }
    },

    redirectBasedOnRole: () => {
        const user = Auth.getUser();
        if (!user) return;

        if (user.role === ROLES.ASSESSOR) {
            window.location.href = 'assessment.html';
        } else if (user.role === ROLES.INTERVENOR) {
            window.location.href = 'intervention.html';
        } else if (user.role === ROLES.WELFARE) {
            window.location.href = 'welfare.html';
        } else if (user.role === ROLES.FOLLOWUP) {
            window.location.href = 'followup.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    },

    canAccessCounty: (caseCounty) => {
        const user = Auth.getUser();
        if (user.role === ROLES.CORE_TEAM) return true;
        // Supervisors/Staff only access their assigned county
        return user.county === caseCounty;
    }
};

// --- Business Logic ---
const Logic = {
    generateId: () => 'NICMS-' + Math.floor(Math.random() * 10000).toString().padStart(4, '0'),
    
    calculateSeverity: (scores) => {
        // Simple logic: Sum of scores. 
        // 0-5: Mild, 6-10: Moderate, 11+: Severe
        const total = Object.values(scores).reduce((a, b) => a + b, 0);
        if (total >= 11) return 'Severe';
        if (total >= 6) return 'Moderate';
        return 'Mild';
    },

    getRecommendations: (severity) => {
        if (severity === 'Severe') return ["Recommend medical evaluation", "Specialist Referral", "Immediate Intervention"];
        if (severity === 'Moderate') return ["Structured Intervention", "Regular Therapy Sessions"];
        return ["Community-based support", "Parental guidance", "Monitoring"];
    }
};

// --- UI Helpers ---
const UI = {
    renderNav: () => {
        const user = Auth.getUser();
        if (!user) return;
        
        // Determine "Dashboard" link based on role
        let dashLink = '<li><a href="dashboard.html" id="nav-dash">Dashboard</a></li>';
        if (user.role === ROLES.ASSESSOR || user.role === ROLES.INTERVENOR || user.role === ROLES.WELFARE || user.role === ROLES.FOLLOWUP) {
            dashLink = ''; // No general dashboard for them
        }

        const navHTML = `
            <div class="brand">NICMS</div>
            <div class="user-info" style="margin-bottom: 20px; text-align:center;">
                <small>${user.name}</small><br>
                <span class="badge badge-new">${user.role.replace('_', ' ')}</span>
            </div>
            <ul class="nav-links">
                ${dashLink}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR].includes(user.role) ? '<li><a href="onboarding.html" id="nav-onboard">Client Onboarding</a></li>' : ''}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR, ROLES.ASSESSOR].includes(user.role) ? '<li><a href="assessment.html" id="nav-assess">Assessments</a></li>' : ''}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR, ROLES.INTERVENOR].includes(user.role) ? '<li><a href="intervention.html" id="nav-intervene">Interventions</a></li>' : ''}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR, ROLES.WELFARE].includes(user.role) ? '<li><a href="welfare.html" id="nav-welfare">Welfare Support</a></li>' : ''}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR, ROLES.FOLLOWUP].includes(user.role) ? '<li><a href="followup.html" id="nav-followup">Follow-up Tracking</a></li>' : ''}
                ${[ROLES.CORE_TEAM, ROLES.SUPERVISOR].includes(user.role) ? '<li><a href="reports.html" id="nav-reports">Reports & Analytics</a></li>' : ''}
                <li><a href="training.html" id="nav-train">Staff Training</a></li>
                ${(user.role === ROLES.ASSESSOR || user.role === ROLES.INTERVENOR || user.role === ROLES.WELFARE || user.role === ROLES.FOLLOWUP) ? '<li><small style="color:#aaa;">My Dashboard is my module.</small></li>' : ''}
            </ul>
            <div class="user-info">
                Logged in as: <b>${user.username}</b>
                <button class="logout-btn" onclick="Auth.logout()">Logout</button>
            </div>
        `;
        document.getElementById('sidebar').innerHTML = navHTML;
        
        // Highlight active page
        const path = window.location.pathname;
        const page = path.split("/").pop();
        if(page.includes("dashboard")) document.getElementById('nav-dash')?.classList.add('active');
        if(page.includes("onboarding")) document.getElementById('nav-onboard')?.classList.add('active');
        if(page.includes("assessment")) document.getElementById('nav-assess')?.classList.add('active');
        if(page.includes("intervention")) document.getElementById('nav-intervene')?.classList.add('active');
        if(page.includes("welfare")) document.getElementById('nav-welfare')?.classList.add('active');
        if(page.includes("followup")) document.getElementById('nav-followup')?.classList.add('active');
        if(page.includes("reports")) document.getElementById('nav-reports')?.classList.add('active');
        if(page.includes("training")) document.getElementById('nav-train')?.classList.add('active');
    },

    showAlert: (message, type = 'success') => {
        const alertBox = document.getElementById('alert-box');
        if (alertBox) {
            alertBox.textContent = message;
            alertBox.className = `alert alert-${type}`; // Simplified for demo
            alertBox.style.display = 'block';
            alertBox.style.backgroundColor = type === 'success' ? '#d4edda' : '#f8d7da';
            alertBox.style.color = type === 'success' ? '#155724' : '#721c24';
            setTimeout(() => { alertBox.style.display = 'none'; }, 3000);
        } else {
            alert(message);
        }
    }
};

// Initialize DB on load
DB.init();
