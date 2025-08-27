const mongoose = require("mongoose");

const timeSlotPolicySchema = new mongoose.Schema(
  {
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
    },

    ruleType: {
      type: String,
      enum: [
        "FIXED_WEEKLY_PRICE",
        "SPECIAL_DATE_PRICE",
        "WEEKLY_BUSY_SLOT",
        "SPECIAL_DATE_BUSY",
      ],
      required: true,
    },

    dayOfWeek: [
      {
        type: Number,
        min: 0,
        max: 6,
      },
    ],

    date: {
      type: String,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^\d{4}-\d{2}-\d{2}$/.test(v);
        },
        message: "Date must be in YYYY-MM-DD format",
      },
    },

    startTime: {
      type: String,
      required: true,
      validate: {
        validator: function (v) {
          return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
        },
        message: "Start time must be in HH:mm format",
      },
    },

    endTime: {
      type: String,
      required: true,
      validate: {
        validator: function (v) {
          return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
        },
        message: "End time must be in HH:mm format",
      },
    },

    price: {
      type: Number,
      min: 0,
      validate: {
        validator: function (v) {
          const pricingRules = ["FIXED_WEEKLY_PRICE", "SPECIAL_DATE_PRICE"];
          if (pricingRules.includes(this.ruleType)) {
            return v != null && v >= 0;
          }
          return true;
        },
        message: "Price is required for pricing rules and must be >= 0",
      },
    },

    status: {
      type: String,
      enum: ["BUSY", "MAINTENANCE", "RESERVED", "UNAVAILABLE"],
      validate: {
        validator: function (v) {
          const busyRules = ["WEEKLY_BUSY_SLOT", "SPECIAL_DATE_BUSY"];
          if (busyRules.includes(this.ruleType)) {
            return v != null;
          }
          return true;
        },
        message: "Status is required for busy rules",
      },
    },

    reason: {
      type: String,
      maxlength: 500,
    },

    validFrom: {
      type: Date,
      default: Date.now,
    },

    validTo: {
      type: Date,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return v > this.validFrom;
        },
        message: "Valid to date must be after valid from date",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

timeSlotPolicySchema.index({ courtId: 1, ruleType: 1 });
timeSlotPolicySchema.index({ courtId: 1, date: 1, startTime: 1 });
timeSlotPolicySchema.index({ courtId: 1, dayOfWeek: 1, startTime: 1 });
timeSlotPolicySchema.index({ validFrom: 1, validTo: 1 });

timeSlotPolicySchema.pre("save", async function (next) {
  try {
    switch (this.ruleType) {
      case "FIXED_WEEKLY_PRICE":
      case "WEEKLY_BUSY_SLOT":
        if (!this.dayOfWeek || this.dayOfWeek.length === 0) {
          throw new Error(`${this.ruleType} requires dayOfWeek array`);
        }
        if (this.date) {
          throw new Error(`${this.ruleType} should not have specific date`);
        }
        break;

      case "SPECIAL_DATE_PRICE":
      case "SPECIAL_DATE_BUSY":
        if (!this.date) {
          throw new Error(`${this.ruleType} requires specific date`);
        }
        if (this.dayOfWeek && this.dayOfWeek.length > 0) {
          throw new Error(`${this.ruleType} should not have dayOfWeek`);
        }
        break;
    }

    if (this.startTime >= this.endTime) {
      throw new Error("Start time must be before end time");
    }

    await this.checkOverlapping();

    next();
  } catch (error) {
    next(error);
  }
});

timeSlotPolicySchema.methods.checkOverlapping = async function () {
  const query = {
    courtId: this.courtId,
    _id: { $ne: this._id },
    isActive: true,
    $and: [
      { startTime: { $lt: this.endTime } },
      { endTime: { $gt: this.startTime } },
    ],
  };

  const now = new Date();
  query.$and.push({
    $or: [
      { validTo: { $exists: false } },
      { validTo: null },
      { validTo: { $gte: now } },
    ],
  });
  query.$and.push({
    validFrom: { $lte: now },
  });

  if (this.date) {
    query.date = this.date;
  } else if (this.dayOfWeek && this.dayOfWeek.length > 0) {
    query.dayOfWeek = { $in: this.dayOfWeek };
  }

  const overlapping = await this.constructor.findOne(query);

  if (overlapping) {
    throw new Error(
      `Time slot conflicts with existing policy: ${overlapping.ruleType} from ${overlapping.startTime} to ${overlapping.endTime}`
    );
  }
};

timeSlotPolicySchema.statics.getApplicablePolicies = async function (
  courtId,
  date,
  dayOfWeek,
  time
) {
  const now = new Date();
  const targetDate = new Date(date);

  const query = {
    courtId,
    isActive: true,
    validFrom: { $lte: targetDate },
    $or: [
      { validTo: { $exists: false } },
      { validTo: null },
      { validTo: { $gte: targetDate } },
    ],
    $or: [
      {
        date: date,
        startTime: { $lte: time },
        endTime: { $gt: time },
      },
      {
        dayOfWeek: { $in: [dayOfWeek] },
        $or: [{ date: { $exists: false } }, { date: null }],
        startTime: { $lte: time },
        endTime: { $gt: time },
      },
    ],
  };

  return this.find(query).sort({
    date: -1,
    createdAt: -1,
  });
};

module.exports = mongoose.model("TimeSlotPolicy", timeSlotPolicySchema);
