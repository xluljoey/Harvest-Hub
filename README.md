# Harvest Hub: A Farm-to-Table Marketplace Ecosystem

## Overview

Harvest Hub is a comprehensive farm-to-table marketplace ecosystem designed to connect farmers directly with buyers, facilitate deliveries via riders, and provide an administrative interface for platform management. The system is comprised of three main applications:

1.  **Harvest Hub Backend:** The central API that handles all business logic, data storage, and third-party integrations.
2.  **Harvest Hub Mobile App:** An Expo React Native application serving as the primary interface for Buyers, Farmers, and Riders.
3.  **Harvest Hub Admin Dashboard:** A Next.js web application for administrative oversight and management of the marketplace.

## System Architecture

The Harvest Hub ecosystem follows a microservices-like architecture, where each application is a distinct service with specific responsibilities, communicating primarily through RESTful APIs.

```mermaid
graph TD
    A[Harvest Hub Mobile App] -->|REST API| B(Harvest Hub Backend)
    C[Harvest Hub Admin Dashboard] -->|REST API| B
    B -->|Database Interactions| D(PostgreSQL Database)
    B -->|Image Storage| E(Cloudinary)
    B -->|Payment Gateway| F(MoMo - Mobile Money)
    B -->|Scheduled Jobs| G(Node-cron)
```

### Components in Detail:

*   **Harvest Hub Backend:**
    *   **Technology Stack:** Node.js, Express.js, Prisma ORM, PostgreSQL.
    *   **Key Responsibilities:**
        *   User authentication (JWT) and authorization (role-based: Admin, Buyer, Farmer, Rider).
        *   Product management (listings, approval workflows).
        *   Order processing, segmentation for farmers, and delivery assignment for riders.
        *   Payment handling and integration with Mobile Money (MoMo) services.
        *   Notification system and real-time messaging.
        *   Data persistence and integrity.
    *   **API Endpoints:** Structured by user roles and resource (e.g., `/api/admin`, `/api/farmer`, `/api/products`, `/api/orders`).

*   **Harvest Hub Mobile App:**
    *   **Technology Stack:** Expo, React Native, TypeScript, Zustand (state management), Expo Router (navigation), Axios (API client).
    *   **Target Audience:** End-users (Buyers, Farmers, Riders).
    *   **Features:**
        *   **Buyers:** Product browsing, search, cart management, order placement, delivery/pickup options, payment.
        *   **Farmers:** Product listing and management, order fulfillment, payment tracking.
        *   **Riders:** Delivery assignment, status updates, earnings tracking.
        *   User authentication and profile management.
        *   Notifications and in-app messaging.

*   **Harvest Hub Admin Dashboard:**
    *   **Technology Stack:** Next.js, React, TypeScript, Tailwind CSS, Zustand (state management), Axios (API client).
    *   **Target Audience:** Platform administrators.
    *   **Features:**
        *   Comprehensive dashboard for system overview.
        *   User management (approve farmers/riders, suspend accounts).
        *   Product approval and moderation.
        *   Order tracking and management.
        *   Notification and review management.
        *   Transaction monitoring.

*   **PostgreSQL Database:**
    *   **ORM:** Prisma.
    *   **Schema:** Defined in `harvesthub-backend/prisma/schema.prisma`. It models users, profiles (FarmerProfile, RiderProfile, BuyerProfile), products, carts, orders, deliveries, notifications, messages, and reviews.

*   **Cloudinary:**
    *   **Purpose:** External cloud service for efficient storage and delivery of images (e.g., product images, user avatars, farm images, vehicle images, ID documents).
    *   **Integration:** Managed by the Harvest Hub Backend.

*   **MoMo (Mobile Money):**
    *   **Purpose:** Payment gateway integration for handling transactions, particularly common in regions like Ghana (indicated by `GhanaRegion` enum in Prisma schema and MoMo-related files).
    *   **Integration:** Handled by the Harvest Hub Backend for both collections and disbursements.

*   **Node-cron:**
    *   **Purpose:** Used in the backend for scheduling recurring tasks, such as payment verification jobs.

## Development Setup

Each application has its own `README.md` (or will have one) with specific setup instructions.

*   **[Harvest Hub Backend Setup Guide](harvesthub-backend/README.md)** (Will be created)
*   **[Harvest Hub Mobile App Setup Guide](harvestHub/README.md)**
*   **[Harvest Hub Admin Dashboard Setup Guide](harvesthub_admin/README.md)**

---
