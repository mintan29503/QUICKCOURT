const express = require("express");
const router = express.Router();
const addressController = require("../controllers/address.controller");

router.get("/provinces", addressController.getAllProvinces);
router.get("/provinces/:code", addressController.getProvinceByCode);

router.get("/wards", addressController.getAllWards);
router.get(
  "/wards/province/:provinceCode",
  addressController.getWardsByProvinceCode
);
router.get("/wards/:code", addressController.getWardByCode);

router.get("/search", addressController.searchAddress);

module.exports = router;
