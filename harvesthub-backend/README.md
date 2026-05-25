# Harvest Hub Backend

## Overview

The Harvest Hub Backend is the core API service for the Harvest Hub marketplace. It is built with Node.js, Express.js, and TypeScript, utilizing Prisma as an ORM for PostgreSQL. This service handles all business logic related to user management, product listings, order processing, payments, notifications, and deliveries across the Buyer, Farmer, Rider, and Admin roles.

## Technology Stack

*   **Language:** TypeScript
*   **Runtime:** Node.js
*   **Framework:** Express.js
*   **Database:** PostgreSQL
*   **ORM:** Prisma
*   **Authentication:** JSON Web Tokens (JWT)
*   **File Storage:** Cloudinary
*   **Payment Gateway:** Mobile Money (MoMo) integration
*   **Task Scheduling:** Node-cron
*   **Validation:** Zod

## Getting Started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

*   Node.js (LTS version recommended)
*   npm or Yarn
*   PostgreSQL installed and running
*   Docker (optional, for running PostgreSQL in a container)

### Installation

1.  **Clone the repository:**

    ```bash
    git clone <repository-url>
    cd harvesthub-backend
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    # or yarn install
    ```

3.  **Environment Variables:**

    Create a `.env` file in the root of the `harvesthub-backend` directory based on `.env.example` (if available, otherwise refer to the `config` directory for required variables). Key variables include:

    *   `DATABASE_URL`: PostgreSQL connection string (e.g., `postgresql://user:password@localhost:5432/harvesthub_db`)
    *   `JWT_SECRET`: Secret key for JWT signing.
    *   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Credentials for Cloudinary.
    *   `FRONTEND_URL`: URL of the mobile app (for CORS).
    *   `MOMO_API_KEY`, `MOMO_SECRET`, etc.: Mobile Money payment gateway credentials.

4.  **Database Setup:**

    *   **Generate Prisma client:**

        ```bash
        npm run prisma:generate
        ```

    *   **Run database migrations:**

        ```bash
        npm run prisma:migrate
        ```

    *   **Seed the database (optional):**

        ```bash
        npm run prisma:seed
        ```

### Running the Application

*   **Development Mode (with hot-reloading):**

    ```bash
    npm run dev
    ```

*   **Build for Production:**

    ```bash
    npm run build
    ```

*   **Start Production Server:**

    ```bash
    npm run start
    ```

The API server will typically run on `http://localhost:5000` (or the port specified in your `.env` file).

## API Endpoints

The API is organized by resource and user role. All endpoints are prefixed with `/api`.

### Authentication

*   `POST /api/auth/register` - Register a new user.
*   `POST /api/auth/login` - Authenticate user and get JWT.
*   `POST /api/auth/logout` - Invalidate user session.
*   `GET /api/auth/me` - Get current user's profile.
*   `POST /api/auth/forgot-password` - Initiate password reset.
*   `POST /api/auth/reset-password` - Complete password reset.

### Admin Routes (`/api/admin`)

*   Management of users (buyers, farmers, riders).
*   Product approval/rejection.
*   Order management.
*   Notification management.
*   Dashboard analytics.

### Buyer Routes (`/api/buyer`)

*   Profile management.
*   Address management.
*   Viewing orders.
*   Reviewing products and riders.

### Farmer Routes (`/api/farmer`)

*   Profile management and verification.
*   Product listing, updating, and deletion.
*   Order segment management.
*   Payout details.

### Rider Routes (`/api/rider`)

*   Profile management and verification.
*   Availability status.
*   Delivery assignment acceptance/rejection.
*   Updating delivery status.
*   Earnings tracking.

### Products (`/api/products`)

*   `GET /api/products` - Get all products.
*   `GET /api/products/:id` - Get a single product by ID.
*   `POST /api/products` - Create a new product (Farmer).
*   `PUT /api/products/:id` - Update a product (Farmer).
*   `DELETE /api/products/:id` - Delete a product (Farmer).

### Carts (`/api/cart`)

*   `GET /api/cart` - Get user's cart.
*   `POST /api/cart` - Add item to cart.
*   `PUT /api/cart/:productId` - Update item quantity in cart.
*   `DELETE /api/cart/:productId` - Remove item from cart.

### Orders (`/api/orders`)

*   `POST /api/orders` - Create a new order (Buyer).
*   `GET /api/orders` - Get user's orders.
*   `GET /api/orders/:id` - Get a single order by ID.

### Notifications (`/api/notifications`)

*   `GET /api/notifications` - Get user's notifications.
*   `PATCH /api/notifications/:id/read` - Mark notification as read.

### Messages (`/api/messages`)

*   `GET /api/messages/:userId` - Get messages with a specific user.
*   `POST /api/messages` - Send a message.

### Webhooks (`/api/webhooks`)

*   Endpoints for receiving payment gateway callbacks.

## Database Schema (Prisma)

The database schema is defined in `prisma/schema.prisma`. Key models include:

*   `Admin`: Platform administrators.
*   `User`: Base user model with authentication details and role.
*   `FarmerProfile`, `RiderProfile`, `BuyerProfile`: Extended user profiles with role-specific attributes.
*   `Product`: Product listings by farmers, including approval status.
*   `Cart`, `CartItem`: Shopping cart functionality.
*   `Order`, `OrderItem`: Order details and associated products.
*   `FarmerOrderSegment`: Division of an order by farmer, facilitating individual farmer fulfillment and rider assignment.
*   `Delivery`, `RiderAssignment`: Tracking deliveries and rider assignments.
*   `Notification`, `Message`: Communication features.
*   `ProductReview`, `RiderReview`: Rating and review system.
*   `OtpToken`: For password resets and phone verification.
*   Enums for roles, statuses, regions, etc.

## Middleware

The backend utilizes several custom middleware functions:

*   `auth.middleware.ts`: Handles JWT verification, user authentication, and checks for account suspension.
*   `adminAuth.ts`: Ensures only admin users can access specific routes.
*   `validate.middleware.ts`: For request body validation using Zod schemas.
*   `upload.middleware.ts`: For handling file uploads (e.g., images to Cloudinary).

## Third-Party Integrations

### Cloudinary

Used for secure and scalable image storage. Images are uploaded via the backend, and Cloudinary provides URLs for retrieval. Configuration is found in `config/cloudinary.ts`.

### Mobile Money (MoMo)

Integrated for processing payments. This includes functionality for both collecting payments from buyers and disbursing funds to farmers/riders. Relevant scripts and configurations will be found in the `scripts` and `config` directories, as well as payment-related controllers and services.

## Scheduled Jobs

The `jobs` directory contains cron jobs. Currently, `payment-verification.job.ts` is responsible for periodically checking and updating the status of pending payments.

## Contributing

(Details on contributing will be added here, including coding standards, testing, and pull request guidelines.)

## License

(License information will be added here.)