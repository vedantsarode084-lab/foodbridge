// FoodBridge ML API Service
// Dev:  http://127.0.0.1:5000  (Flask running locally)
// Prod: set VITE_ML_API_URL in Vercel environment variables
//       e.g. https://foodbridge-ml-api.onrender.com

const ML_API_URL =
  (import.meta as any).env?.VITE_ML_API_URL ?? "http://127.0.0.1:5000";

export interface MLPredictionRequest {
  item_name: string;
  category: string;
  quantity: number;
  shelf_life_days: number;
  days_since_received: number;
  daily_sale_rate: number;
  day_of_week: number;
  month: number;
}

export interface MLPredictionResponse {
  item_name: string;
  category: string;
  risk_label: "Low" | "Medium" | "High";
  risk_score: number;
  color: string;
  days_until_expiry: number;
  projected_days_to_sell: number;
  probabilities: {
    Low: number;
    Medium: number;
    High: number;
  };
  recommendation: string;
}

export async function predictFoodRisk(
  data: MLPredictionRequest
): Promise<MLPredictionResponse> {
  const response = await fetch(`${ML_API_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || "ML API request failed");
  }

  return response.json();
}
