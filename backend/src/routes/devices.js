const express = require("express");
const router = express.Router();

const devicesController = require("../controllers/devicesController");
const { requireAdmin } = require("../adminAuth");

// CRUD básico de dispositivos
router.get("/", devicesController.getAllDevices);
router.get("/:id", devicesController.getDeviceById);
router.post("/", requireAdmin, devicesController.createDevice);
router.put("/:id", requireAdmin, devicesController.updateDevice);
router.patch("/:id/estado", requireAdmin, devicesController.updateDeviceStatus);
router.delete("/:id", requireAdmin, devicesController.deleteDevice);

module.exports = router;

