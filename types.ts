export interface RecycledItem {
  id: string;
  itemName: string;
  material: string;
  weight: number; // in kg
  points: number;
  timestamp: string;
}

export interface User {
  name: string;
  email: string;
  totalPoints: number;
  totalWeight: number;
  balance: number; // currency equivalent
}

export interface Redemption {
  id: string;
  amount: number; // For cash redemptions
  itemName?: string; // For store items
  method: 'UPI' | 'Wallet' | 'Voucher' | 'Store';
  timestamp: string;
  status: 'completed' | 'pending';
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  description: string;
  category: 'Food' | 'Transport' | 'Shopping' | 'Entertainment';
}

export enum AppView {
  AUTH = 'AUTH',
  DASHBOARD = 'DASHBOARD',
  EARN = 'EARN',
  HISTORY = 'HISTORY',
  ACCOUNT = 'ACCOUNT'
}

export interface AnalysisResult {
  itemName: string;
  material: string;
  weight: number;
  points: number;
  confidence: number;
  reasoning: string;
}