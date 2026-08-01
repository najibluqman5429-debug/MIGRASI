
export const forceId = (id: any): string => {
  if (!id) return "";
  return String(id).trim().replace(/[^\w]/g, '').toUpperCase();
};

export const normalizeString = (str: any): string => {
  if (!str) return "";
  return String(str).trim().replace(/\s+/g, ' ').toUpperCase();
};
