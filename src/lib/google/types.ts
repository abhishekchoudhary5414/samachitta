export type DateRange = {
  startDate: string;
  endDate: string;
};

export type IntegrationStatus = {
  status: "Not Configured" | "Configured" | "Connected" | "Authentication Failed" | "Permission Denied" | "API Disabled" | "Quota Exceeded" | "Property Not Found" | "Container Not Found" | "No Data Available" | "Error";
  configured: boolean;
  authenticated: boolean;
  checkedAt: string | null;
  message: string;
  portalUrl: string;
};
