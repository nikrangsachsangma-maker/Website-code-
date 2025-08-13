document.addEventListener('DOMContentLoaded', () => {
    // Load data from localStorage
    let users = JSON.parse(localStorage.getItem('users')) || [];
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let bankAccounts = JSON.parse(localStorage.getItem('bankAccounts')) || [];
    let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

    // DOM elements
    const registerSection = document.getElementById('registerSection');
    const loginSection = document.getElementById('loginSection');
    const dashboardSection = document.getElementById('dashboardSection');
    const showLogin = document.getElementById('showLogin');
    const showRegister = document.getElementById('showRegister');
    const logout = document.getElementById('logout');
    const bankForm = document.getElementById('bankForm');
    const addBankBtn = document.getElementById('addBankBtn');
    const bankInfo = document.getElementById('bankInfo');

    // Check if user is logged in
    if (currentUser) {
        showDashboard();
    } else {
        showRegisterSection();
    }

    // Register form submission
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const mobile = document.getElementById('mobile').value;
        const password = document.getElementById('password').value;

        if (!/^\d{10}$/.test(mobile)) {
            alert('Please enter a valid 10-digit mobile number.');
            return;
        }
        if (users.find(user => user.mobile === mobile)) {
            alert('Mobile number already registered.');
            return;
        }

        users.push({ name, mobile, password });
        localStorage.setItem('users', JSON.stringify(users));
        alert('Registration successful! Please log in.');
        showLoginSection();
        document.getElementById('registerForm').reset();
    });

    // Login form submission
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const mobile = document.getElementById('loginMobile').value;
        const password = document.getElementById('loginPassword').value;

        const user = users.find(user => user.mobile === mobile && user.password === password);
        if (user) {
            currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showDashboard();
        } else {
            alert('Invalid mobile number or password.');
        }
    });

    // Bank account form submission
    document.getElementById('bankForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const bankName = document.getElementById('bankName').value;
        const accountNumber = document.getElementById('accountNumber').value;

        if (!/^\d+$/.test(accountNumber)) {
            alert('Please enter a valid account number (digits only).');
            return;
        }

        const existingAccount = bankAccounts.find(acc => acc.userMobile === currentUser.mobile);
        if (existingAccount) {
            existingAccount.bankName = bankName;
            existingAccount.accountNumber = accountNumber;
        } else {
            bankAccounts.push({
                userMobile: currentUser.mobile,
                bankName,
                accountNumber
            });
        }
        localStorage.setItem('bankAccounts', JSON.stringify(bankAccounts));
        bankForm.classList.add('hidden');
        addBankBtn.textContent = 'Update Bank Account';
        updateBankInfo();
        document.getElementById('bankForm').reset();
    });

    // Investment form submission
    document.getElementById('investmentForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('investmentAmount').value);
        if (amount > 0) {
            transactions.push({
                id: Date.now(),
                userMobile: currentUser.mobile,
                type: 'Investment',
                amount: amount,
                date: new Date().toLocaleDateString(),
                bankName: getUserBank()?.bankName || 'N/A'
            });
            localStorage.setItem('transactions', JSON.stringify(transactions));
            document.getElementById('investmentForm').reset();
            renderTransactions();
            updateSummary();
        } else {
            alert('Please enter a valid investment amount.');
        }
    });

    // Withdrawal form submission
    document.getElementById('withdrawalForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('withdrawalAmount').value);
        const availableBalance = calculateAvailableBalance();
        const bankAccount = bankAccounts.find(acc => acc.userMobile === currentUser.mobile);

        if (!bankAccount) {
            alert('Please add a bank account before withdrawing.');
            return;
        }
        if (amount > 0 && amount <= availableBalance) {
            transactions.push({
                id: Date.now(),
                userMobile: currentUser.mobile,
                type: 'Withdrawal',
                amount: -amount,
                date: new Date().toLocaleDateString(),
                bankName: bankAccount.bankName
            });
            localStorage.setItem('transactions', JSON.stringify(transactions));
            document.getElementById('withdrawalForm').reset();
            renderTransactions();
            updateSummary();
        } else {
            alert('Invalid amount or insufficient balance.');
        }
    });

    // Toggle bank form
    addBankBtn.addEventListener('click', () => {
        bankForm.classList.toggle('hidden');
    });

    // Navigation
    showLogin.addEventListener('click', showLoginSection);
    showRegister.addEventListener('click', showRegisterSection);
    logout.addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('currentUser');
        showRegisterSection();
    });

    // Show sections
    function showRegisterSection() {
        registerSection.classList.remove('hidden');
        loginSection.classList.add('hidden');
        dashboardSection.classList.add('hidden');
    }

    function showLoginSection() {
        registerSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
    }

    function showDashboard() {
        registerSection.classList.add('hidden');
        loginSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        document.getElementById('currentUser').textContent = currentUser.name;
        updateBankInfo();
        renderTransactions();
        updateSummary();
    }

    // Update bank info display
    function updateBankInfo() {
        const bankAccount = bankAccounts.find(acc => acc.userMobile === currentUser.mobile);
        if (bankAccount) {
            bankInfo.innerHTML = `<p>Bank: ${bankAccount.bankName}, Account: ${bankAccount.accountNumber}</p>`;
            addBankBtn.textContent = 'Update Bank Account';
        } else {
            bankInfo.innerHTML = `<p>No bank account added.</p>`;
            addBankBtn.textContent = 'Add Bank Account';
        }
    }

    // Get user bank
    function getUserBank() {
        return bankAccounts.find(acc => acc.userMobile === currentUser.mobile);
    }

    // Render transactions
    function renderTransactions() {
        const investmentList = document.getElementById('investmentList');
        investmentList.innerHTML = '';
        const userTransactions = transactions.filter(t => t.userMobile === currentUser.mobile);
        userTransactions.forEach(t => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${t.date}</td>
                <td>$${Math.abs(t.amount).toFixed(2)}</td>
                <td>${t.type}</td>
                <td>${t.bankName}</td>
            `;
            investmentList.appendChild(row);
        });
    }

    // Update summary
    function updateSummary() {
        const userTransactions = transactions.filter(t => t.userMobile === currentUser.mobile);
        const totalInvested = userTransactions
            .filter(t => t.type === 'Investment')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalWithdrawn = userTransactions
            .filter(t => t.type === 'Withdrawal')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
        const availableBalance = totalInvested - totalWithdrawn;
        const earnings = calculateEarnings(totalInvested);

        document.getElementById('totalInvested').textContent = totalInvested.toFixed(2);
        document.getElementById('totalEarnings').textContent = earnings.toFixed(2);
        document.getElementById('availableBalance').textContent = availableBalance.toFixed(2);
    }

    // Calculate available balance
    function calculateAvailableBalance() {
        const userTransactions = transactions.filter(t => t.userMobile === currentUser.mobile);
        const totalInvested = userTransactions
            .filter(t => t.type === 'Investment')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalWithdrawn = userTransactions
            .filter(t => t.type === 'Withdrawal')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
        return totalInvested - totalWithdrawn;
    }

    // Calculate earnings (simple interest: 5% annual rate, 1 year)
    function calculateEarnings(principal) {
        const rate = 0.05; // 5% annual rate
        const time = 1; // 1 year
        return principal * rate * time;
    }
});

