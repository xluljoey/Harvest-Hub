const REGION_LABELS: Record<string, string> = {
  GREATER_ACCRA: "Greater Accra",
  ASHANTI: "Ashanti",
  WESTERN: "Western",
  EASTERN: "Eastern",
  CENTRAL: "Central",
  VOLTA: "Volta",
  NORTHERN: "Northern",
  UPPER_EAST: "Upper East",
  UPPER_WEST: "Upper West",
  BRONG_AHAFO: "Brong Ahafo",
  WESTERN_NORTH: "Western North",
  AHAFO: "Ahafo",
  BONO_EAST: "Bono East",
  OTI: "Oti",
  NORTH_EAST: "North East",
  SAVANNAH: "Savannah",
};

export const formatRegion = (region: string): string => {
  return (
    REGION_LABELS[region] ||
    region.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
};
