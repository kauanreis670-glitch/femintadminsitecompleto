const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

router.get('/users', adminController.getAllUsers);
router.get('/users/:userId', adminController.getUserById);
router.put('/users/:userId', adminController.updateUser);
router.delete('/users/:userId', adminController.deleteUser);
router.post('/balance/add', adminController.addBalance);
router.post('/balance/remove', adminController.removeBalance);
router.get('/loans', adminController.getAllLoans);
router.get('/transactions', adminController.getAllTransactions);
router.put('/loans/:loanId/approve', adminController.approveLoan);
router.put('/loans/:loanId/reject', adminController.rejectLoan);

module.exports = router;
