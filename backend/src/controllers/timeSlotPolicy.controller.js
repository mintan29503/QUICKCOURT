const timeSlotPolicyService = require("../services/timeSlotPolicy.service");

exports.getAllTimeSlotPolicies = async (req, res) => {
  try {
    const { ruleType, courtId } = req.query;
    const filters = {};

    if (ruleType) filters.ruleType = ruleType;
    if (courtId) filters.courtId = courtId;

    const policies = await timeSlotPolicyService.getAllTimeSlotPolicies(
      filters
    );
    res.json({
      success: true,
      data: policies,
      message: "Time slot policies retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getTimeSlotPolicyById = async (req, res) => {
  try {
    const policy = await timeSlotPolicyService.getTimeSlotPolicyById(
      req.params.id
    );
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: "Time slot policy not found",
      });
    }
    res.json({
      success: true,
      data: policy,
      message: "Time slot policy retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getTimeSlotPoliciesByCourtId = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { ruleType, dateFrom, dateTo } = req.query;

    const options = {};
    if (ruleType) options.ruleType = ruleType;
    if (dateFrom) options.dateFrom = dateFrom;
    if (dateTo) options.dateTo = dateTo;

    const policies = await timeSlotPolicyService.getTimeSlotPoliciesByCourtId(
      courtId,
      options
    );
    res.json({
      success: true,
      data: policies,
      message: "Time slot policies retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.createTimeSlotPolicy = async (req, res) => {
  try {
    const policy = await timeSlotPolicyService.createTimeSlotPolicy(req.body);
    res.status(201).json({
      success: true,
      data: policy,
      message: "Time slot policy created successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateTimeSlotPolicy = async (req, res) => {
  try {
    const policy = await timeSlotPolicyService.updateTimeSlotPolicy(
      req.params.id,
      req.body
    );
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: "Time slot policy not found",
      });
    }
    res.json({
      success: true,
      data: policy,
      message: "Time slot policy updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteTimeSlotPolicy = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedPolicy = await timeSlotPolicyService.deleteTimeSlotPolicy(id);

    if (!deletedPolicy) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chính sách",
      });
    }

    res.json({
      success: true,
      message: "Xóa chính sách thành công",
    });
  } catch (error) {
    console.error("Delete policy error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi xóa chính sách",
    });
  }
};

exports.bulkCreateTimeSlotPolicies = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { policies } = req.body;

    const createdPolicies =
      await timeSlotPolicyService.bulkCreateTimeSlotPolicies(courtId, policies);

    res.status(201).json({
      success: true,
      data: createdPolicies,
      message: "Time slot policies created successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// New endpoints for enhanced functionality
exports.getCourtAvailabilityAndPrice = async (req, res) => {
  try {
    const { courtId, date, time } = req.query;

    if (!courtId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "Court ID, date, and time are required",
      });
    }

    const result = await timeSlotPolicyService.getCourtAvailabilityAndPrice(
      courtId,
      date,
      time
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Court not found",
      });
    }

    res.json({
      success: true,
      data: result,
      message: "Court availability and pricing retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getDayPricing = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required",
      });
    }

    const result = await timeSlotPolicyService.getDayPricing(courtId, date);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Court not found",
      });
    }

    res.json({
      success: true,
      data: result,
      message: "Day pricing retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getPoliciesByDateRange = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Start date and end date are required",
      });
    }

    const policies = await timeSlotPolicyService.getPoliciesByDateRange(
      courtId,
      startDate,
      endDate
    );

    res.json({
      success: true,
      data: policies,
      message: "Policies retrieved successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.bulkDeleteTimeSlotPolicies = async (req, res) => {
  try {
    const { policyIds } = req.body;

    if (!policyIds || !Array.isArray(policyIds) || policyIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Danh sách ID chính sách không hợp lệ",
      });
    }

    const result = await timeSlotPolicyService.bulkDeleteTimeSlotPolicies(
      policyIds
    );

    res.json({
      success: true,
      message: `Đã xóa ${result.deletedCount} chính sách thành công`,
      data: result,
    });
  } catch (error) {
    console.error("Bulk delete policies error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi xóa chính sách",
    });
  }
};
