import { supabase } from './supabase.js';


const transactionForm = document.getElementById('transaction-form');
const txTypeInput = document.getElementById('tx-type');
const txCategoryInput = document.getElementById('tx-category');
const txAmountInput = document.getElementById('tx-amount');
const txDateInput = document.getElementById('tx-date');
const txDescInput = document.getElementById('tx-desc');

const transactionList = document.getElementById('transaction-list');
const btnLogout = document.getElementById('btn-logout');


const budgetForm = document.getElementById('budget-form');
const budgetCategoryInput = document.getElementById('budget-category');
const budgetAmountInput = document.getElementById('budget-amount');
const budgetMonthInput = document.getElementById('budget-month');
const budgetList = document.getElementById('budget-list') || document.getElementById('current-budgets-list');


document.addEventListener('DOMContentLoaded', async () => {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        window.location.href = 'index.html';
        return;
    }

    const userEmailEl = document.getElementById('user-email');
    if (userEmailEl) {
        userEmailEl.textContent = user.email;
    }

    await fetchTransactions();
    await fetchBudgets();
});

transactionForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const type = txTypeInput.value;
    const category = txCategoryInput.value;
    const amount = parseFloat(txAmountInput.value);
    const date = txDateInput.value;
    const description = txDescInput.value;

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        alert("Сешн дууссан байна. Дахин нэвтэрнэ үү!");
        window.location.href = 'index.html';
        return;
    }

    
    if (type === 'expense' || type === 'Зарлага') {
       
        const txMonth = date ? date.substring(0, 7) : '';

        if (txMonth) {
            
            const { data: budgetData, error: budgetError } = await supabase
                .from('budgets')
                .select('limit_amount')
                .eq('user_id', user.id)
                .eq('category', category)
                .or(`month_year.eq.${txMonth},month.eq.${txMonth}`);

            if (budgetError) {
                console.error("Төсөв шалгахад алдаа гарлаа:", budgetError);
            }

            if (budgetData && budgetData.length > 0) {
                const limitAmount = Number(budgetData[0].limit_amount || 0);

             
                const { data: existingTx, error: txError } = await supabase
                    .from('transactions')
                    .select('amount')
                    .eq('user_id', user.id)
                    .eq('category', category)
                    .or('type.eq.expense,type.eq.Зарлага')
                    .gte('date', `${txMonth}-01`)
                    .lte('date', `${txMonth}-31`);

                if (txError) {
                    console.error("Хуучин гүйлгээ шалгахад алдаа гарлаа:", txError);
                }

                let currentSpent = 0;
                (existingTx || []).forEach(item => {
                    currentSpent += Number(item.amount || 0);
                });

               
                const projectedTotal = currentSpent + amount;

                if (projectedTotal > limitAmount) {
                    const isConfirmed = confirm(
                        `АНХААРУУЛГА!\n\n` +
                        `Таны ${txMonth} сарын "${category}" ангиллын төсөв: ${limitAmount.toLocaleString()} ₮\n` +
                        `Одоогийн зарцуулалт: ${currentSpent.toLocaleString()} ₮\n` +
                        `Шинэ гүйлгээтэй нийт: ${projectedTotal.toLocaleString()} ₮ болох гэж байна.\n\n` +
                        `Төсөв хэтрүүлэн гүйлгээг үргэлжлүүлэх үү?`
                    );

                   
                    if (!isConfirmed) {
                        return;
                    }
                }
            }
        }
    }
   
    const { error } = await supabase
        .from('transactions') 
        .insert([{
            user_id: user.id,          
            type: type,                
            category: category,         
            amount: amount,            
            description: description,    
            date: date                  
        }]);

    if (error) {
        alert("Гүйлгээг хадгалахад алдаа гарлаа: " + error.message);
        console.error("Алдааны дэлгэрэнгүй:", error);
    } else {
        alert("Гүйлгээ амжилттай бүртгэгдлээ!");
        transactionForm.reset();
        fetchTransactions(); 
    }
});


async function fetchTransactions() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*') 
        .eq('user_id', user.id) 
        .order('date', { ascending: false }); 

    if (error) {
        console.error("Гүйлгээ уншихад алдаа гарлаа:", error.message);
        return;
    }

    let totalIncome = 0;
    let totalExpense = 0;

    (transactions || []).forEach(tx => {
        if (tx.type === 'income' || tx.type === 'Орлого') {
            totalIncome += Number(tx.amount || 0);
        } else if (tx.type === 'expense' || tx.type === 'Зарлага') {
            totalExpense += Number(tx.amount || 0);
        }
    });

    const totalBalance = totalIncome - totalExpense;

    document.getElementById('total-balance').textContent = `${totalBalance.toLocaleString()} ₮`;
    document.getElementById('total-income').textContent = `${totalIncome.toLocaleString()} ₮`;
    document.getElementById('total-expense').textContent = `${totalExpense.toLocaleString()} ₮`;

    renderTransactions(transactions);
}


function renderTransactions(transactions) {
    if (!transactionList) return;
    transactionList.innerHTML = '';

    if (!transactions || transactions.length === 0) {
        transactionList.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    Одоогоор ямар нэгэн гүйлгээ бүртгэгдээгүй байна.
                </td>
            </tr>
        `;
        return;
    }

    transactions.forEach(tx => {
        const isIncome = tx.type === 'income' || tx.type === 'Орлого';
        const amountClass = isIncome ? 'text-success' : 'text-danger';
        const amountSign = isIncome ? '+' : '-';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${tx.date || '-'}</td>
            <td><span class="badge bg-light text-dark border">${tx.category || '-'}</span></td>
            <td>${tx.description || '-'}</td>
            <td>
                <span class="badge ${isIncome ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}">
                    ${isIncome ? 'Орлого' : 'Зарлага'}
                </span>
            </td>
            <td class="text-end fw-bold ${amountClass}">
                ${amountSign}${Number(tx.amount || 0).toLocaleString()} ₮
            </td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-danger" onclick="window.deleteTransaction('${tx.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        transactionList.appendChild(row);
    });
}


window.deleteTransaction = async function(id) {
    const confirmDelete = confirm("Та энэ гүйлгээг устгахдаа итгэлтэй байна уу?");
    if (!confirmDelete) return;

    try {
        const { error } = await supabase.from('transactions').delete().eq('id', id);
        if (error) throw error;

        alert("Гүйлгээ амжилттай устгагдлаа.");
        fetchTransactions();
    } catch (error) {
        alert("Гүйлгээ устгахад алдаа гарлаа: " + error.message);
    }
};


budgetForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const category = budgetCategoryInput.value;
    const amount = parseFloat(budgetAmountInput.value);
    
    let month = budgetMonthInput ? budgetMonthInput.value : '';
    if (!month) {
        const now = new Date();
        const year = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        month = `${year}-${m}`;
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        alert("Сешн дууссан байна. Дахин нэвтэрнэ үү!");
        window.location.href = 'index.html';
        return;
    }

    const { error } = await supabase
        .from('budgets')
        .insert([{
            user_id: user.id,
            category: category,
            limit_amount: amount,
            month_year: month,
            month: month
        }]);

    if (error) {
        alert("Төсөв хадгалахад алдаа гарлаа: " + error.message);
        console.error("Алдаа:", error);
    } else {
        alert("Төсөв амжилттай баталгаажлаа!");
        budgetForm.reset();
        await fetchBudgets();
    }
});


async function fetchBudgets() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !budgetList) return;

    const { data: budgets, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Төсөв татахад алдаа гарлаа:", error.message);
        return;
    }

    budgetList.innerHTML = '';

    if (!budgets || budgets.length === 0) {
        budgetList.innerHTML = `
            <div class="text-center text-muted small py-3">
                Одоогоор төсөв тогтоогүй байна.
            </div>
        `;
        return;
    }

    budgets.forEach(b => {
        const item = document.createElement('div');
        item.className = 'd-flex justify-content-between align-items-center p-2 border-bottom';
        item.innerHTML = `
            <div>
                <span class="fw-bold">${b.category}</span>
                <span class="text-muted small ms-2">• ${b.month_year || b.month || ''}</span>
            </div>
            <div class="d-flex align-items-center gap-2">
                <span class="fw-bold text-primary">
                    ${Number(b.limit_amount || 0).toLocaleString()} ₮
                </span>
                <button class="btn btn-sm btn-link text-danger p-0 ms-1" onclick="window.deleteBudget('${b.id}')">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `;
        budgetList.appendChild(item);
    });
}


window.deleteBudget = async function(id) {
    if (!confirm("Энэ төсвийг устгах уу?")) return;

    try {
        const { error } = await supabase.from('budgets').delete().eq('id', id);
        if (error) throw error;
        await fetchBudgets();
    } catch (error) {
        alert("Төсөв устгахад алдаа гарлаа: " + error.message);
    }
};


btnLogout?.addEventListener('click', async () => {
    if (!confirm("Та системээс гарахадаа итгэлтэй байна уу?")) return;

    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        window.location.href = 'index.html';
    } catch (error) {
        alert("Гарахад алдаа гарлаа: " + error.message);
    }
});