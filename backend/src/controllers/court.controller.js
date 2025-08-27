const courtService = require("../services/court.service");

exports.createCourt = async (req, res) => {
  try {
    const court = await courtService.createCourt(req.body);
    res.status(201).json(court);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getAllCourts = async (req, res) => {
  try {
    const courts = await courtService.getAllCourts();
    res.json(courts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourtById = async (req, res) => {
  try {
    const court = await courtService.getCourtById(req.params.id);
    if (!court) return res.status(404).json({ message: "Court not found" });
    res.json(court);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourtsBySportCenter = async (req, res) => {
  try {
    const courts = await courtService.getCourtsBySportCenterId(
      req.params.sportCenterId
    );
    res.json(courts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourtsBycourtType = async (req, res) => {
  try {
    const courts = await courtService.getCourtsBycourtTypeId(
      req.params.courtTypeId
    );
    res.json(courts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCourt = async (req, res) => {
  try {
    const court = await courtService.updateCourt(req.params.id, req.body);
    if (!court) return res.status(404).json({ message: "Court not found" });
    res.json(court);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.deleteCourt = async (req, res) => {
  try {
    const court = await courtService.deleteCourt(req.params.id);
    if (!court) return res.status(404).json({ message: "Court not found" });
    res.json({ message: "Court deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.searchCourts = async (req, res) => {
  try {
    const courts = await courtService.searchCourts(req.query);
    res.json(courts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourtOverview = async (req, res) => {
  try {
    const { sportCenterId } = req.params;
    const { date } = req.query;

    if (!sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "SportCenter ID là bắt buộc",
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date là bắt buộc",
      });
    }

    const overview = await courtService.getCourtOverview(sportCenterId, date);

    res.json({
      success: true,
      data: overview,
    });
  } catch (error) {
    console.error("Get court overview error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy tổng quan sân",
    });
  }
};
