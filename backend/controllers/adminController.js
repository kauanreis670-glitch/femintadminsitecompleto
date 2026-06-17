const { query } = require('../config/database');
const User = require('../models/User');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

exports.getAllUsers = async (req, res) => {
    try {
        const result = await query('SELECT id, nome_completo, cpf, email, telefone, created_at FROM usuarios ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (error) {
        console.error('Erro ao buscar usuários:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await User.findById(userId);
        const account = await Account.findByUserId(userId);
        
        if (!user || !account) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        
        res.json({ user, account });
    } catch (error) {
        console.error('Erro ao buscar usuário:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.addBalance = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;
        
        if (!userId || !amount || amount <= 0) {
            return res.status(400).json({ error: 'Dados inválidos' });
        }
        
        const account = await Account.findByUserId(userId);
        if (!account) {
            return res.status(404).json({ error: 'Conta não encontrada' });
        }
        
        await Account.updateSaldo(account.id, parseFloat(amount));
        await Transaction.create(account.id, 'deposito_admin', parseFloat(amount), description || 'Depósito administrador');
        
        const updatedAccount = await Account.findByUserId(userId);
        
        res.json({ message: 'Saldo adicionado com sucesso', account: updatedAccount });
    } catch (error) {
        console.error('Erro ao adicionar saldo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.removeBalance = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;
        
        if (!userId || !amount || amount <= 0) {
            return res.status(400).json({ error: 'Dados inválidos' });
        }
        
        const account = await Account.findByUserId(userId);
        if (!account) {
            return res.status(404).json({ error: 'Conta não encontrada' });
        }
        
        if (parseFloat(account.saldo) < parseFloat(amount)) {
            return res.status(400).json({ error: 'Saldo insuficiente' });
        }
        
        await Account.updateSaldo(account.id, -parseFloat(amount));
        await Transaction.create(account.id, 'retirada_admin', -parseFloat(amount), description || 'Retirada administrador');
        
        const updatedAccount = await Account.findByUserId(userId);
        
        res.json({ message: 'Saldo removido com sucesso', account: updatedAccount });
    } catch (error) {
        console.error('Erro ao remover saldo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.getAllLoans = async (req, res) => {
    try {
        const result = await query(`
            SELECT e.*, u.nome_completo, u.email
            FROM emprestimos e
            JOIN usuarios u ON e.usuario_id = u.id
            ORDER BY e.data_solicitacao DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Erro ao buscar empréstimos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.getAllTransactions = async (req, res) => {
    try {
        const result = await query(`
            SELECT t.*, u.nome_completo, u.email
            FROM transacoes t
            JOIN contas c ON t.conta_id = c.id
            JOIN usuarios u ON c.usuario_id = u.id
            ORDER BY t.data_transacao DESC
            LIMIT 100
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Erro ao buscar transações:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.approveLoan = async (req, res) => {
    try {
        const { loanId } = req.params;
        
        const result = await query('SELECT * FROM emprestimos WHERE id = $1', [loanId]);
        const loan = result.rows[0];
        
        if (!loan) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }
        
        const account = await Account.findByUserId(loan.usuario_id);
        await Account.updateSaldo(account.id, parseFloat(loan.valor));
        await Transaction.create(account.id, 'emprestimo', parseFloat(loan.valor), 'Empréstimo aprovado por admin');
        
        await query('UPDATE emprestimos SET status = $1 WHERE id = $2', ['ativo', loanId]);
        
        const updatedResult = await query('SELECT * FROM emprestimos WHERE id = $1', [loanId]);
        
        res.json({ message: 'Empréstimo aprovado com sucesso', loan: updatedResult.rows[0] });
    } catch (error) {
        console.error('Erro ao aprovar empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.rejectLoan = async (req, res) => {
    try {
        const { loanId } = req.params;
        
        await query('UPDATE emprestimos SET status = $1 WHERE id = $2', ['rejeitado', loanId]);
        
        const updatedResult = await query('SELECT * FROM emprestimos WHERE id = $1', [loanId]);
        
        if (!updatedResult.rows[0]) {
            return res.status(404).json({ error: 'Empréstimo não encontrado' });
        }
        
        res.json({ message: 'Empréstimo rejeitado com sucesso', loan: updatedResult.rows[0] });
    } catch (error) {
        console.error('Erro ao rejeitar empréstimo:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { nome_completo, email, telefone, endereco, cpf, data_nascimento } = req.body;
        
        const userExists = await User.findById(userId);
        if (!userExists) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        
        await User.update(userId, { nome_completo, email, telefone, endereco, cpf, data_nascimento });
        
        const updatedUser = await User.findById(userId);
        res.json({ message: 'Usuário atualizado com sucesso', user: updatedUser });
    } catch (error) {
        console.error('Erro ao atualizar usuário:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        
        const userExists = await User.findById(userId);
        if (!userExists) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        
        await query('DELETE FROM configuracoes WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM pix WHERE transacao_id IN (SELECT id FROM transacoes WHERE conta_id IN (SELECT id FROM contas WHERE usuario_id = $1))', [userId]);
        await query('DELETE FROM transferencias WHERE transacao_id IN (SELECT id FROM transacoes WHERE conta_id IN (SELECT id FROM contas WHERE usuario_id = $1))', [userId]);
        await query('DELETE FROM pagamentos WHERE transacao_id IN (SELECT id FROM transacoes WHERE conta_id IN (SELECT id FROM contas WHERE usuario_id = $1))', [userId]);
        await query('DELETE FROM transacoes WHERE conta_id IN (SELECT id FROM contas WHERE usuario_id = $1)', [userId]);
        await query('DELETE FROM cartoes WHERE conta_id IN (SELECT id FROM contas WHERE usuario_id = $1)', [userId]);
        await query('DELETE FROM contas WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM chaves_pix_historico WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM emprestimos WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM investimentos WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM logs_acesso WHERE usuario_id = $1', [userId]);
        await query('DELETE FROM usuarios WHERE id = $1', [userId]);
        
        res.json({ message: 'Usuário deletado com sucesso' });
    } catch (error) {
        console.error('Erro ao deletar usuário:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
};
