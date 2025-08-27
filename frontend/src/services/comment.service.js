import axiosInstance from "@/utils/AxiosInstance";
import Cookies from "js-cookie";

const commentService = {
  getCommentsBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/comments/sportcenter/${sportCenterId}`
    );
    return response.data;
  },

  getCommentStats: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/comments/sportcenter/${sportCenterId}/stats`
    );
    return response.data;
  },

  getBookingsCanComment: async () => {
    const response = await axiosInstance.get("/comments/bookings/can-comment");
    return response.data;
  },

  getMyComments: async () => {
    const response = await axiosInstance.get("/comments/my/comments");
    return response.data;
  },

  createComment: async (data) => {
    console.log("Creating comment with axios instance:", !!axiosInstance);
    console.log(
      "Authorization header:",
      axiosInstance.defaults.headers.common["Authorization"]
    );

    const customerToken = Cookies.get("customerToken");
    const headers = customerToken
      ? {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${customerToken}`,
        }
      : { "Content-Type": "multipart/form-data" };

    const formData = new FormData();

    formData.append("bookingId", data.bookingId);
    formData.append("content", data.content);
    formData.append("rating", data.rating);

    if (data.images && data.images.length > 0) {
      data.images.forEach((image) => {
        formData.append("images", image);
      });
    }

    const response = await axiosInstance.post("/comments", formData, {
      headers: headers,
    });
    return response.data;
  },

  updateComment: async (id, data) => {
    const formData = new FormData();

    if (data.content) formData.append("content", data.content);
    if (data.rating) formData.append("rating", data.rating);
    if (data.keepExistingImages !== undefined) {
      formData.append("keepExistingImages", data.keepExistingImages);
    }

    if (data.images && data.images.length > 0) {
      data.images.forEach((image) => {
        formData.append("commentImages", image);
      });
    }

    const response = await axiosInstance.put(`/comments/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  deleteCommentImage: async (commentId, imageIndex) => {
    const response = await axiosInstance.delete(
      `/comments/${commentId}/images/${imageIndex}`
    );
    return response.data;
  },

  hideComment: async (commentId) => {
    const response = await axiosInstance.put(`/comments/${commentId}/hide`);
    return response.data;
  },

  activeComment: async (commentId) => {
    const response = await axiosInstance.put(`/comments/${commentId}/active`);
    return response.data;
  },

  getAllComments: async () => {
    const response = await axiosInstance.get("/comments/admin/all");
    return response.data;
  },

  deleteComment: async (commentId) => {
    const response = await axiosInstance.delete(`/comments/${commentId}`);
    return response.data;
  },
};

export default commentService;
