import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { DashboardService } from "../services/dashboard.service";

export class DashboardController {
  static async getDashboard(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = await DashboardService.getDashboard();
      ApiResponse.success(res, data, "Dashboard data retrieved");
    } catch (error) {
      console.error("Get dashboard error:", error);
      ApiResponse.error(res, "Failed to retrieve dashboard data", 500);
    }
  }

  static async getStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = await DashboardService.getStats();
      ApiResponse.success(res, data, "Stats retrieved");
    } catch (error) {
      console.error("Get stats error:", error);
      ApiResponse.error(res, "Failed to retrieve stats", 500);
    }
  }

  static async getRevenueChart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { period } = req.query;
      const data = await DashboardService.getRevenueChart(period as string);
      ApiResponse.success(res, data, "Revenue chart data retrieved");
    } catch (error) {
      console.error("Get revenue chart error:", error);
      ApiResponse.error(res, "Failed to retrieve revenue chart data", 500);
    }
  }

  static async getOrdersChart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = await DashboardService.getOrdersChart();
      ApiResponse.success(res, data, "Orders chart data retrieved");
    } catch (error) {
      console.error("Get orders chart error:", error);
      ApiResponse.error(res, "Failed to retrieve orders chart data", 500);
    }
  }

  static async getRecentOrders(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { limit } = req.query;
      const data = await DashboardService.getRecentOrders(
        limit ? parseInt(limit as string, 10) : undefined,
      );
      ApiResponse.success(res, data, "Recent orders retrieved");
    } catch (error) {
      console.error("Get recent orders error:", error);
      ApiResponse.error(res, "Failed to retrieve recent orders", 500);
    }
  }

  static async getTopProducts(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { limit } = req.query;
      const data = await DashboardService.getTopProducts(
        limit ? parseInt(limit as string, 10) : undefined,
      );
      ApiResponse.success(res, data, "Top products retrieved");
    } catch (error) {
      console.error("Get top products error:", error);
      ApiResponse.error(res, "Failed to retrieve top products", 500);
    }
  }

  static async getActivityFeed(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { limit } = req.query;
      const data = await DashboardService.getActivityFeed(
        limit ? parseInt(limit as string, 10) : undefined,
      );
      ApiResponse.success(res, data, "Activity feed retrieved");
    } catch (error) {
      console.error("Get activity feed error:", error);
      ApiResponse.error(res, "Failed to retrieve activity feed", 500);
    }
  }
}
