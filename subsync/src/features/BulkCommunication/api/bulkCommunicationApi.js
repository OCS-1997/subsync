import axiosInstance from "@/lib/axiosInstance";

export const getBulkFilterOptions = async () => {
  const { data } = await axiosInstance.get("/bulk-communication/filter-options");
  return data;
};

export const previewBulkAudience = async (filters) => {
  const { data } = await axiosInstance.post("/bulk-communication/preview", { filters });
  return data;
};

export const sendTestBulkEmail = async (payload) => {
  const { data } = await axiosInstance.post("/bulk-communication/test", payload);
  return data;
};

export const sendBulkCampaign = async (payload) => {
  const { data } = await axiosInstance.post("/bulk-communication/send", payload);
  return data;
};

export const listBulkCampaigns = async ({ page = 1, limit = 10, search = "" } = {}) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search && search.trim()) {
    params.set("search", search.trim());
  }
  const { data } = await axiosInstance.get(`/bulk-communication/campaigns?${params.toString()}`);
  return data;
};

export const getBulkCampaignDetails = async (campaignId) => {
  const { data } = await axiosInstance.get(`/bulk-communication/campaigns/${campaignId}`);
  return data;
};

export const resendFailedBulkCampaign = async (campaignId) => {
  const { data } = await axiosInstance.post(`/bulk-communication/campaigns/${campaignId}/resend-failed`);
  return data;
};
