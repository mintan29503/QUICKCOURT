const Customer = require("../models/customer.model");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

exports.createCustomer = async (data) => {
  try {
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
    }

    const customer = new Customer(data);
    await customer.save();

    const savedCustomer = await Customer.findById(customer._id).select(
      "-password"
    );
    return savedCustomer;
  } catch (error) {
    throw error;
  }
};

exports.getAllCustomers = async () => {
  try {
    const customers = await Customer.find()
      .select("-password")
      .sort({ createdAt: -1 });
    return customers;
  } catch (error) {
    throw error;
  }
};

exports.getCustomerById = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const customer = await Customer.findById(id).select("-password").lean();

    if (!customer) {
      throw new Error("Không tìm thấy khách hàng");
    }

    const bookings = await mongoose
      .model("Booking")
      .find({ customerId: id })
      .populate({
        path: "courtId",
        select: "name sportCenterId price courtTypeId methodPayment",
        populate: [
          {
            path: "sportCenterId",
            select:
              "name address description avatarImage latitude longitude amenities",
          },
          {
            path: "courtTypeId",
            select: "name imageIcon description",
          },
        ],
      })
      .sort({ bookingDate: -1, startTime: 1 })
      .lean();

    return {
      ...customer,
      bookings: bookings,
    };
  } catch (error) {
    throw error;
  }
};

exports.getCustomerByEmail = async (email) => {
  try {
    const customer = await Customer.findOne({ email });
    return customer;
  } catch (error) {
    throw error;
  }
};

exports.updateCustomer = async (id, data) => {
  try {
    console.log("getCustomerById called with id:", id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).select("-password");

    return updatedCustomer;
  } catch (error) {
    throw error;
  }
};

exports.updateCustomerStatus = async (id, status) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select("-password");

    return updatedCustomer;
  } catch (error) {
    throw error;
  }
};

exports.deleteCustomer = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const customer = await Customer.findByIdAndDelete(id);
    return customer;
  } catch (error) {
    throw error;
  }
};

exports.updateCustomerPassword = async (id, newPassword) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(
      id,
      { password: newPassword },
      { new: true }
    ).select("-password");

    return updatedCustomer;
  } catch (error) {
    throw error;
  }
};

exports.getOrCreateWalkInCustomer = async () => {
  const WALK_IN_CUSTOMER_ID = "684694a0f7a3889835811fa1";

  try {
    let walkInCustomer = await Customer.findById(WALK_IN_CUSTOMER_ID);

    if (!walkInCustomer) {
      const bcrypt = require("bcrypt");
      walkInCustomer = await Customer.create({
        _id: WALK_IN_CUSTOMER_ID,
        name: "Khách vãn lai",
        email: "walkin@system.local",
        phone: "0000000000",
        password: await bcrypt.hash("system123", 10),
        trustPoint: 100,
        status: "active",
      });
    }

    return walkInCustomer;
  } catch (error) {
    throw error;
  }
};

exports.getCustomerWithPasswordById = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID khách hàng không hợp lệ");
    }

    const customer = await Customer.findById(id).lean();

    if (!customer) {
      throw new Error("Không tìm thấy khách hàng");
    }

    return customer;
  } catch (error) {
    throw error;
  }
};
