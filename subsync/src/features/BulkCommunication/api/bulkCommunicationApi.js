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

export const listBulkCampaigns = async (limit = 50) => {
  const { data } = await axiosInstance.get(`/bulk-communication/campaigns?limit=${limit}`);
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
