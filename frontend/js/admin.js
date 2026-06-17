const API_BASE = '/api/admin';

// Admin credentials
const ADMIN_USERNAME = 'poi74qwe';
const ADMIN_PASSWORD = '74';

let usersData = [];
let currentUser = null;
let currentAction = null;

function showToast(message, type = 'info') {
    console.log('SHOWING TOAST:', message, type);
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 20px 25px;
        border-radius: 10px;
        color: white;
        font-size: 16px;
        font-weight: 600;
        z-index: 999999;
        max-width: 350px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.3);
        animation: slideInToast 0.3s ease;
    `;

    if (type === 'success') {
        toast.style.background = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
    } else if (type === 'danger') {
        toast.style.background = 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)';
    } else if (type === 'warning') {
        toast.style.background = 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
    } else {
        toast.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }

    toast.textContent = message;

    const styleEl = document.createElement('style');
    styleEl.textContent = `
        @keyframes slideInToast {
            from { transform: translateX(400px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOutToast {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(400px); opacity: 0; }
        }
    `;
    document.head.appendChild(styleEl);

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOutToast 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function formatCurrency(val) {
    return parseFloat(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getStatusBadge(status) {
    const statusLower = status.toLowerCase();
    let className = 'status-pendente';
    if (statusLower === 'ativo') className = 'status-ativo';
    if (statusLower === 'quitado') className = 'status-quitado';
    if (statusLower === 'rejeitado') className = 'status-rejeitado';
    return `<span class="status-badge ${className}">${status}</span>`;
}

// Check if admin is logged in
function checkAdminAuth() {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    return isLoggedIn;
}

// Show login or panel
function toggleAdminUI() {
    const loginContainer = document.getElementById('admin-login-container');
    const panelContainer = document.getElementById('admin-panel-container');
    
    if (checkAdminAuth()) {
        loginContainer.style.display = 'none';
        panelContainer.style.display = 'block';
        loadUsers(); // Load users on panel load
    } else {
        loginContainer.style.display = 'flex';
        panelContainer.style.display = 'none';
    }
}

// Handle admin login
function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById('admin-username').value;
    const password = document.getElementById('admin-password').value;

    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        localStorage.setItem('adminLoggedIn', 'true');
        showToast('Login realizado com sucesso!', 'success');
        toggleAdminUI();
    } else {
        showToast('Usuário ou senha incorretos!', 'danger');
    }
}

// Handle admin logout
function handleAdminLogout() {
    localStorage.removeItem('adminLoggedIn');
    showToast('Logout realizado com sucesso!', 'success');
    toggleAdminUI();
}

function openBalanceModal(userId, action) {
    console.log('OPENING MODAL:', userId, action);
    currentUser = userId;
    currentAction = action;

    const modal = document.getElementById('balance-modal');
    const modalTitle = document.getElementById('modal-title');

    if (!modal) {
        console.error('Modal element not found!');
        showToast('Modal não encontrado!', 'danger');
        return;
    }

    modalTitle.textContent = action === 'add' ? 'Adicionar Saldo' : 'Remover Saldo';
    document.getElementById('balance-form').reset();

    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';

    showToast(action === 'add' ? 'Abrindo formulário para adicionar saldo...' : 'Abrindo formulário para remover saldo...', 'info');
    console.log('Modal should now be visible!');
}

function closeModal() {
    console.log('CLOSING MODAL');
    const modal = document.getElementById('balance-modal');
    if (modal) {
        modal.style.display = 'none';
    }
    currentUser = null;
    currentAction = null;
    showToast('Modal fechado', 'info');
}

async function loadUsers() {
    console.log('LOADING USERS');
    try {
        const res = await fetch(`${API_BASE}/users`);
        usersData = await res.json();
        console.log('Users loaded:', usersData);

        const tableBody = document.getElementById('users-table-body');
        tableBody.innerHTML = '';

        for (let i = 0; i < usersData.length; i++) {
            const user = usersData[i];
            const userRes = await fetch(`${API_BASE}/users/${user.id}`);
            const { account } = await userRes.json();

            const tr = document.createElement('tr');

            const idTd = document.createElement('td');
            idTd.textContent = user.id;

            const nameTd = document.createElement('td');
            nameTd.textContent = user.nome_completo;

            const cpfTd = document.createElement('td');
            cpfTd.textContent = user.cpf;

            const emailTd = document.createElement('td');
            emailTd.textContent = user.email;

            const saldoTd = document.createElement('td');
            saldoTd.textContent = account ? formatCurrency(account.saldo) : 'R$ 0,00';

            const actionsTd = document.createElement('td');

            const addBtn = document.createElement('button');
            addBtn.className = 'btn btn-success';
            addBtn.textContent = 'Adicionar Saldo';
            addBtn.addEventListener('click', () => {
                console.log('ADD BUTTON CLICKED for user', user.id);
                openBalanceModal(user.id, 'add');
            });

            const removeBtn = document.createElement('button');
            removeBtn.className = 'btn btn-warning';
            removeBtn.textContent = 'Remover Saldo';
            removeBtn.addEventListener('click', () => {
                console.log('REMOVE BUTTON CLICKED for user', user.id);
                openBalanceModal(user.id, 'remove');
            });

            actionsTd.appendChild(addBtn);
            actionsTd.appendChild(removeBtn);

            tr.appendChild(idTd);
            tr.appendChild(nameTd);
            tr.appendChild(cpfTd);
            tr.appendChild(emailTd);
            tr.appendChild(saldoTd);
            tr.appendChild(actionsTd);

            tableBody.appendChild(tr);
        }

        showToast('Usuários carregados com sucesso!', 'success');
    } catch (err) {
        console.error('ERROR LOADING USERS:', err);
        showToast('Erro ao carregar usuários: ' + err.message, 'danger');
    }
}

async function loadLoans() {
    console.log('LOADING LOANS');
    try {
        const res = await fetch(`${API_BASE}/loans`);
        const loans = await res.json();
        console.log('Loans loaded:', loans);

        const tableBody = document.getElementById('loans-table-body');
        tableBody.innerHTML = '';

        loans.forEach(loan => {
            const tr = document.createElement('tr');

            const idTd = document.createElement('td');
            idTd.textContent = loan.id;

            const userTd = document.createElement('td');
            userTd.textContent = `${loan.nome_completo} (${loan.email})`;

            const valorTd = document.createElement('td');
            valorTd.textContent = formatCurrency(loan.valor);

            const parcelasTd = document.createElement('td');
            parcelasTd.textContent = `${loan.parcela_atual}/${loan.parcelas}`;

            const statusTd = document.createElement('td');
            statusTd.innerHTML = getStatusBadge(loan.status);

            const actionsTd = document.createElement('td');

            if (loan.status.toLowerCase() === 'ativo' || loan.status.toLowerCase() === 'pendente') {
                const approveBtn = document.createElement('button');
                approveBtn.className = 'btn btn-success';
                approveBtn.textContent = 'Aprovar';
                approveBtn.addEventListener('click', async () => {
                    if (!confirm('Tem certeza que deseja aprovar este empréstimo?')) return;
                    try {
                        const res = await fetch(`${API_BASE}/loans/${loan.id}/approve`, { method: 'PUT' });
                        if (!res.ok) {
                            const data = await res.json();
                            throw new Error(data.error);
                        }
                        showToast('Empréstimo aprovado com sucesso!', 'success');
                        loadLoans();
                        loadUsers();
                    } catch (err) {
                        console.error(err);
                        showToast(err.message, 'danger');
                    }
                });

                const rejectBtn = document.createElement('button');
                rejectBtn.className = 'btn btn-danger';
                rejectBtn.textContent = 'Rejeitar';
                rejectBtn.addEventListener('click', async () => {
                    if (!confirm('Tem certeza que deseja rejeitar este empréstimo?')) return;
                    try {
                        const res = await fetch(`${API_BASE}/loans/${loan.id}/reject`, { method: 'PUT' });
                        if (!res.ok) {
                            const data = await res.json();
                            throw new Error(data.error);
                        }
                        showToast('Empréstimo rejeitado com sucesso!', 'success');
                        loadLoans();
                    } catch (err) {
                        console.error(err);
                        showToast(err.message, 'danger');
                    }
                });

                actionsTd.appendChild(approveBtn);
                actionsTd.appendChild(rejectBtn);
            }

            tr.appendChild(idTd);
            tr.appendChild(userTd);
            tr.appendChild(valorTd);
            tr.appendChild(parcelasTd);
            tr.appendChild(statusTd);
            tr.appendChild(actionsTd);

            tableBody.appendChild(tr);
        });

        showToast('Empréstimos carregados com sucesso!', 'success');
    } catch (err) {
        console.error('ERROR LOADING LOANS:', err);
        showToast('Erro ao carregar empréstimos', 'danger');
    }
}

async function loadTransactions() {
    console.log('LOADING TRANSACTIONS');
    try {
        const res = await fetch(`${API_BASE}/transactions`);
        const transactions = await res.json();
        console.log('Transactions loaded:', transactions);

        const tableBody = document.getElementById('transactions-table-body');
        tableBody.innerHTML = '';

        transactions.forEach(tx => {
            const tr = document.createElement('tr');

            const idTd = document.createElement('td');
            idTd.textContent = tx.id;

            const userTd = document.createElement('td');
            userTd.textContent = `${tx.nome_completo} (${tx.email})`;

            const tipoTd = document.createElement('td');
            tipoTd.textContent = tx.tipo;

            const valorTd = document.createElement('td');
            valorTd.textContent = formatCurrency(tx.valor);
            valorTd.className = tx.valor < 0 ? 'text-danger' : 'text-success';

            const descTd = document.createElement('td');
            descTd.textContent = tx.descricao || '-';

            const dataTd = document.createElement('td');
            dataTd.textContent = formatDate(tx.data_transacao);

            tr.appendChild(idTd);
            tr.appendChild(userTd);
            tr.appendChild(tipoTd);
            tr.appendChild(valorTd);
            tr.appendChild(descTd);
            tr.appendChild(dataTd);

            tableBody.appendChild(tr);
        });

        showToast('Transações carregadas com sucesso!', 'success');
    } catch (err) {
        console.error('ERROR LOADING TRANSACTIONS:', err);
        showToast('Erro ao carregar transações', 'danger');
    }
}

async function handleBalanceSubmit(e) {
    console.log('HANDLE BALANCE SUBMIT');
    e.preventDefault();

    const amount = parseFloat(document.getElementById('amount-input').value);
    const description = document.getElementById('description-input').value;

    console.log('Submitting:', currentUser, amount, description, currentAction);

    try {
        const endpoint = currentAction === 'add' ? '/balance/add' : '/balance/remove';
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser,
                amount,
                description
            })
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Erro na operação');
        }

        showToast('Operação realizada com sucesso!', 'success');
        closeModal();
        loadUsers();
    } catch (err) {
        console.error(err);
        showToast(err.message || 'Erro na operação', 'danger');
    }
}

function switchTab(tabName) {
    console.log('SWITCHING TAB:', tabName);

    // Hide all contents
    document.querySelectorAll('.tab-content').forEach(el => {
        el.classList.remove('active');
    });

    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(el => {
        el.classList.remove('active');
    });

    // Show selected tab
    const activeTab = document.getElementById(tabName);
    const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);

    if (activeTab && activeBtn) {
        activeTab.classList.add('active');
        activeBtn.classList.add('active');
    }

    // Show toast
    let tabText = '';
    if (tabName === 'usuarios') {
        tabText = 'Usuários';
        loadUsers();
    }
    if (tabName === 'emprestimos') {
        tabText = 'Empréstimos';
        loadLoans();
    }
    if (tabName === 'transacoes') {
        tabText = 'Transações';
        loadTransactions();
    }
    showToast(`Abrindo aba: ${tabText}`, 'info');
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('=== DOM FULLY LOADED ===');

    // Admin login form
    document.getElementById('admin-login-form').addEventListener('submit', handleAdminLogin);

    // Admin logout button
    document.getElementById('admin-logout-btn').addEventListener('click', handleAdminLogout);

    // Tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            console.log('TAB BUTTON CLICKED:', btn.dataset.tab);
            switchTab(btn.dataset.tab);
        });
    });

    // Modal close buttons
    const closeBtn = document.querySelector('.close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            console.log('CLOSE BUTTON CLICKED');
            closeModal();
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target.id === 'balance-modal') {
            console.log('CLICKED OUTSIDE MODAL, closing');
            closeModal();
        }
    });

    // Balance form
    const balanceForm = document.getElementById('balance-form');
    if (balanceForm) {
        balanceForm.addEventListener('submit', handleBalanceSubmit);
    }

    // Show login or panel
    toggleAdminUI();
});

console.log('=== ADMIN.JS LOADED SUCCESSFULLY ===');