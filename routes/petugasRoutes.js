const express = require('express');
const router = express.Router();
const petugasController = require('../controllers/petugasController');
const { requireRole } = require('../middleware/auth');

router.use(requireRole('petugas'));

router.get('/dashboard', petugasController.dashboard);
router.get('/dashboard/export-excel', petugasController.exportExcel);

router.get('/pengajuan', petugasController.daftar);
router.get('/pengajuan/:id', petugasController.detail);
router.post('/pengajuan/:id', petugasController.ubah);
router.get('/audit-log', petugasController.auditLog);

module.exports = router;