import { Share, Platform } from "react-native";

export const formatCurrency = (amount: string | number, symbol: string = "₹"): string => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return `${symbol}0.00`;
  
  // Format as Indian currency style if symbol is ₹
  if (symbol === "₹") {
    return `${symbol}${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  
  return `${symbol}${num.toFixed(2)}`;
};

export const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatTime = (dateStr?: string | null): string => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const shareProduct = async (name: string, productId: string) => {
  try {
    const url = Platform.select({
      web: `http://localhost:19000/product/${productId}`,
      default: `aura://product/${productId}`,
    });
    
    await Share.share({
      title: name,
      message: `Check out this amazing product: ${name}! View it here: ${url}`,
      url,
    });
  } catch (error: any) {
    console.error("Failed to share product:", error.message);
  }
};

export const getDiscountPercentage = (basePrice: string | number, salePrice?: string | number | null): number => {
  if (!salePrice) return 0;
  const base = typeof basePrice === "string" ? parseFloat(basePrice) : basePrice;
  const sale = typeof salePrice === "string" ? parseFloat(salePrice) : salePrice;
  
  if (isNaN(base) || isNaN(sale) || base <= 0) return 0;
  
  const diff = base - sale;
  return Math.round((diff / base) * 100);
};
