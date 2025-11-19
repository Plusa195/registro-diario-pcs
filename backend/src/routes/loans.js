const express = require("express");
const router = express.Router();

const loansController = require("../controllers/loansController");

// Listar préstamos (con filtros opcionales por query string)
router.get("/", loansController.getAllLoans);
router.get("/:id", loansController.getLoanById);
router.post("/", loansController.createLoan);
router.patch("/:id/return", loansController.markAsReturned);
router.delete("/:id", loansController.deleteLoan);

module.exports = router;

